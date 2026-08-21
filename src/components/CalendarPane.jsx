import React, { useEffect, useMemo, useState } from "react";
import { dateKey, tagColor } from "../lib/parseTasks.js";

const BASE_WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_FORMAT = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" });
const DAY_FORMAT = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" });
const WEEK_START_KEY = "uni-notes-calendar:weekStart";

function buildMonthGrid(viewDate, weekStart) {
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const startOffset = (firstOfMonth.getDay() - weekStart + 7) % 7;
  const gridStart = new Date(year, month, 1 - startOffset);

  const days = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
    days.push(d);
  }
  return days;
}

function TagBadge({ tag }) {
  if (!tag) return null;
  return (
    <span className="tag-badge" style={{ background: tagColor(tag) }}>
      {tag}
    </span>
  );
}

export default function CalendarPane({ tasks, onToggleTask }) {
  const [viewDate, setViewDate] = useState(() => new Date());
  const [selectedKey, setSelectedKey] = useState(() => dateKey(new Date()));
  const [weekStart, setWeekStart] = useState(() => Number(localStorage.getItem(WEEK_START_KEY) ?? 0));

  useEffect(() => {
    localStorage.setItem(WEEK_START_KEY, String(weekStart));
  }, [weekStart]);

  const weekdayLabels = useMemo(
    () => [...BASE_WEEKDAYS.slice(weekStart), ...BASE_WEEKDAYS.slice(0, weekStart)],
    [weekStart]
  );

  const tasksByDay = useMemo(() => {
    const map = new Map();
    for (const task of tasks) {
      const key = dateKey(task.due);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(task);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.due - b.due);
    }
    return map;
  }, [tasks]);

  const days = useMemo(() => buildMonthGrid(viewDate, weekStart), [viewDate, weekStart]);
  const todayKey = dateKey(new Date());
  const currentMonth = viewDate.getMonth();

  const selectedTasks = tasksByDay.get(selectedKey) ?? [];
  const selectedDate = useMemo(() => {
    const [y, m, d] = selectedKey.split("-").map(Number);
    return new Date(y, m - 1, d);
  }, [selectedKey]);

  const goToMonth = (delta) => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  };

  const goToToday = () => {
    const now = new Date();
    setViewDate(now);
    setSelectedKey(dateKey(now));
  };

  const selectDay = (key) => setSelectedKey(key);

  return (
    <div className="calendar-pane">
      <div className="pane-header calendar-header">
        <div className="calendar-title">
          <h2>Calendar</h2>
          <p className="hint">Notifies you when a task becomes due tomorrow, and again the day it's due.</p>
        </div>
        <div className="calendar-nav">
          <button onClick={() => goToMonth(-1)} aria-label="Previous month">
            ‹
          </button>
          <span className="month-label">{MONTH_FORMAT.format(viewDate)}</span>
          <button onClick={() => goToMonth(1)} aria-label="Next month">
            ›
          </button>
          <button className="today-btn" onClick={goToToday}>
            Today
          </button>
          <label className="week-start-control">
            Week starts
            <select value={weekStart} onChange={(e) => setWeekStart(Number(e.target.value))}>
              <option value={0}>Sun</option>
              <option value={1}>Mon</option>
            </select>
          </label>
        </div>
      </div>

      <div className="calendar-grid weekday-row">
        {weekdayLabels.map((wd) => (
          <div key={wd} className="weekday-cell">
            {wd}
          </div>
        ))}
      </div>

      <div className="calendar-grid days-grid">
        {days.map((day) => {
          const key = dateKey(day);
          const dayTasks = tasksByDay.get(key) ?? [];
          const isOtherMonth = day.getMonth() !== currentMonth;
          const isToday = key === todayKey;
          const isSelected = key === selectedKey;

          return (
            <div
              key={key}
              role="button"
              tabIndex={0}
              className={[
                "day-cell",
                isOtherMonth ? "other-month" : "",
                isToday ? "is-today" : "",
                isSelected ? "is-selected" : "",
                dayTasks.length ? "has-tasks" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              onClick={() => selectDay(key)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  selectDay(key);
                }
              }}
            >
              <span className="day-number">{day.getDate()}</span>
              <div className="day-tasks">
                {dayTasks.slice(0, 2).map((task) => (
                  <button
                    key={task.id}
                    className={["task-chip", task.completed ? "is-completed" : ""].filter(Boolean).join(" ")}
                    title={task.name}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleTask(task);
                    }}
                  >
                    <span className="chip-check">{task.completed ? "✓" : ""}</span>
                    {task.tag && <span className="chip-tag-dot" style={{ background: tagColor(task.tag) }} />}
                    <span className="chip-name">{task.name}</span>
                  </button>
                ))}
                {dayTasks.length > 2 && <span className="task-more">+{dayTasks.length - 2} more</span>}
              </div>
            </div>
          );
        })}
      </div>

      <div className="day-detail">
        <h3>{DAY_FORMAT.format(selectedDate)}</h3>
        {selectedTasks.length === 0 ? (
          <p className="hint">No tasks due this day.</p>
        ) : (
          <ul className="day-detail-list">
            {selectedTasks.map((task) => (
              <li key={task.id} className={task.completed ? "is-completed" : ""}>
                <button className="detail-checkbox" onClick={() => onToggleTask(task)} aria-label="Toggle done">
                  {task.completed ? "✓" : ""}
                </button>
                <TagBadge tag={task.tag} />
                <span className="detail-name">{task.name}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
