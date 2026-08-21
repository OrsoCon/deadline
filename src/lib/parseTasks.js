import * as chrono from "chrono-node";

const TASK_LINE = /^\s*-\s+(.*\S)\s*$/;
const TASK_PREFIX = /^(\s*-\s+)(\[([ xX])\]\s+)?(?:\[([^\]\[]+)\]\s+)?(.*)$/;
const TRAILING_CONNECTOR = /[\s,-]*\b(due|by|on|at)\s*$/i;

// Matches a bare "3 July"-style match text: chrono reads a lone leading
// number + month name as a day-month date, which collides with task names
// that end in a number ("Problem set 3 July 9" -> misparsed as "3 July").
const LEADING_NUMBER_DATE = /^(\d{1,2})(\s+)([A-Za-z]+)$/;
const TRAILING_DAY_NUMBER = /^(\s+)(\d{1,2})\b/;

const TAG_PALETTE = ["#6c8dff", "#ff8a65", "#4dd0e1", "#ba68c8", "#81c784", "#f06292", "#ffd54f"];

export function tagColor(tag) {
  let hash = 0;
  for (let i = 0; i < tag.length; i++) hash = (hash * 31 + tag.charCodeAt(i)) >>> 0;
  return TAG_PALETTE[hash % TAG_PALETTE.length];
}

/**
 * Scans notes text for lines like "- [ ] [CS101] Essay draft July 15" and
 * returns one task per line that contains a recognizable date. Supports an
 * optional "- [ ]"/"- [x]" completion checkbox and an optional "[TAG]" label,
 * both of which are plain-text conventions the user types in the notes.
 * The line number is kept so the calendar can link back to the note.
 */
export function parseTasks(notesText, referenceDate = new Date()) {
  const lines = notesText.split("\n");
  const tasks = [];

  lines.forEach((rawLine, index) => {
    if (!TASK_LINE.test(rawLine)) return;

    const prefixMatch = rawLine.match(TASK_PREFIX);
    const checkboxMark = prefixMatch[3];
    const tag = prefixMatch[4] ?? null;
    const body = prefixMatch[5];

    const dateMatches = chrono.parse(body, referenceDate);
    if (dateMatches.length === 0) return;

    const dateMatch = dateMatches[dateMatches.length - 1];
    let due = dateMatch.start.date();
    let removalStart = dateMatch.index;
    let removalEnd = dateMatch.index + dateMatch.text.length;

    const leadingNumber = dateMatch.text.match(LEADING_NUMBER_DATE);
    if (leadingNumber) {
      const trailingDay = body.slice(removalEnd).match(TRAILING_DAY_NUMBER);
      if (trailingDay) {
        const monthName = leadingNumber[3];
        const reinterpreted = chrono.parseDate(`${monthName} ${trailingDay[2]}`, referenceDate);
        if (reinterpreted) {
          due = reinterpreted;
          // Keep the leading number attached to the task name (it's very
          // likely "Problem set 3", not "the 3rd") and consume the real day.
          removalStart = dateMatch.index + leadingNumber[1].length + leadingNumber[2].length;
          removalEnd += trailingDay[0].length;
        }
      }
    }

    const name = (body.slice(0, removalStart) + body.slice(removalEnd))
      .replace(TRAILING_CONNECTOR, "")
      .replace(/\s{2,}/g, " ")
      .trim()
      .replace(/[-,]$/, "")
      .trim();

    if (!name) return;

    tasks.push({
      id: `${index}-${name}-${due.toISOString()}`,
      line: index,
      name,
      due,
      tag,
      completed: checkboxMark?.toLowerCase() === "x",
      raw: rawLine,
    });
  });

  return tasks;
}

/**
 * Flips a task line's "- [ ]"/"- [x]" checkbox, adding one if the line
 * doesn't have it yet, and returns the updated notes text.
 */
export function toggleTaskLine(notesText, lineIndex) {
  const lines = notesText.split("\n");
  const line = lines[lineIndex];
  if (line === undefined) return notesText;

  const match = line.match(TASK_PREFIX);
  if (!match) return notesText;

  const [, prefix, checkboxGroup, mark, tag] = match;
  const body = match[5];
  const tagPart = tag ? `[${tag}] ` : "";
  const nextMark = checkboxGroup && mark.toLowerCase() === "x" ? " " : "x";

  lines[lineIndex] = `${prefix}[${nextMark}] ${tagPart}${body}`;
  return lines.join("\n");
}

export function dateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate()
  ).padStart(2, "0")}`;
}
