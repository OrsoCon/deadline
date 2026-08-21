import React, { useCallback, useEffect, useMemo, useState } from "react";
import NotesPane from "./components/NotesPane.jsx";
import CalendarPane from "./components/CalendarPane.jsx";
import { parseTasks, toggleTaskLine } from "./lib/parseTasks.js";
import { useReminders } from "./hooks/useReminders.js";

const STORAGE_KEY = "uni-notes-calendar:notes";
const DEFAULT_NOTES = `Welcome! Write your notes here.

Add a task by starting a line with "- " and including a due date:
- Finish essay July 15
- Lab report due next Friday
- Group project 2026-08-01

Check a task off with "- [x]", or label it with a course tag:
- [ ] [CS101] Read the assigned chapter July 8
- [x] Submit registration form July 3
`;

export default function App() {
  const [notesText, setNotesText] = useState(() => {
    return localStorage.getItem(STORAGE_KEY) ?? DEFAULT_NOTES;
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, notesText);
  }, [notesText]);

  const tasks = useMemo(() => parseTasks(notesText), [notesText]);
  const taskLineInfo = useMemo(() => {
    const map = new Map();
    for (const task of tasks) {
      map.set(task.line, { completed: task.completed });
    }
    return map;
  }, [tasks]);

  const toggleTask = useCallback((task) => {
    setNotesText((current) => toggleTaskLine(current, task.line));
  }, []);

  useReminders(tasks);

  return (
    <div className="app-shell">
      <NotesPane notesText={notesText} onChange={setNotesText} taskLineInfo={taskLineInfo} />
      <CalendarPane tasks={tasks} onToggleTask={toggleTask} />
    </div>
  );
}
