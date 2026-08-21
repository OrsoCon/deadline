/**
 * Buckets incomplete tasks into "due today" / "due tomorrow" for reminders.
 * A task can appear in both buckets over time (once as "tomorrow", then
 * again as "today" the next day) but never twice for the same bucket.
 */
export function getReminderCandidates(tasks, referenceDate = new Date()) {
  const startOfToday = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
  const startOfTomorrow = new Date(startOfToday);
  startOfTomorrow.setDate(startOfTomorrow.getDate() + 1);
  const startOfDayAfter = new Date(startOfTomorrow);
  startOfDayAfter.setDate(startOfDayAfter.getDate() + 1);

  const candidates = [];
  for (const task of tasks) {
    if (task.completed) continue;
    const due = task.due;
    if (due >= startOfToday && due < startOfTomorrow) {
      candidates.push({ task, bucket: "today" });
    } else if (due >= startOfTomorrow && due < startOfDayAfter) {
      candidates.push({ task, bucket: "tomorrow" });
    }
  }
  return candidates;
}
