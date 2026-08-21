import { useEffect, useRef } from "react";
import { getReminderCandidates } from "../lib/reminders.js";

const NOTIFIED_KEY = "uni-notes-calendar:notified";
const CHECK_INTERVAL_MS = 30 * 60 * 1000;

function loadNotified() {
  try {
    return new Set(JSON.parse(localStorage.getItem(NOTIFIED_KEY) ?? "[]"));
  } catch {
    return new Set();
  }
}

function saveNotified(set) {
  localStorage.setItem(NOTIFIED_KEY, JSON.stringify([...set]));
}

/**
 * Fires a native notification the first time a task enters "due tomorrow"
 * and again the first time it enters "due today". Only runs while the app
 * is open: checks once on mount, then every 30 minutes.
 */
export function useReminders(tasks) {
  const tasksRef = useRef(tasks);
  tasksRef.current = tasks;

  useEffect(() => {
    if (typeof Notification === "undefined") return;

    const check = async () => {
      if (Notification.permission === "default") {
        await Notification.requestPermission();
      }
      if (Notification.permission !== "granted") return;

      const candidates = getReminderCandidates(tasksRef.current);
      const notified = loadNotified();
      const validKeys = new Set();
      let changed = false;

      for (const { task, bucket } of candidates) {
        const key = `${task.id}:${bucket}`;
        validKeys.add(key);
        if (notified.has(key)) continue;

        const title = bucket === "today" ? "Due today" : "Due tomorrow";
        const body = task.tag ? `[${task.tag}] ${task.name}` : task.name;
        const notification = new Notification(title, { body });
        notification.onclick = () => window.focus();

        notified.add(key);
        changed = true;
      }

      for (const key of notified) {
        if (!validKeys.has(key)) {
          notified.delete(key);
          changed = true;
        }
      }

      if (changed) saveNotified(notified);
    };

    check();
    const interval = setInterval(check, CHECK_INTERVAL_MS);
    return () => clearInterval(interval);
  }, []);
}
