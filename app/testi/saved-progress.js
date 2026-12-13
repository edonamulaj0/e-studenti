"use client";

// The interest test's progress, kept in this browser's localStorage so that
// leaving the page (to read about a profession, or by accident) loses nothing.
// It never leaves the device. Where storage is blocked it lives in memory, so
// the test still works for the length of the visit.

import { useSyncExternalStore } from "react";
import { ANSWERS, QUESTIONS } from "../lib/careers";

const KEY = "estudenti-testi";
const PER_PAGE = 6;
export const PAGES = Math.ceil(QUESTIONS.length / PER_PAGE);
export { PER_PAGE };

/** -1 is the introduction, 0…PAGES-1 a page of questions, PAGES the results. */
const EMPTY = Object.freeze({ page: -1, answers: Object.freeze({}) });

const QUESTION_IDS = new Set(QUESTIONS.map((q) => q.id));
const ANSWER_VALUES = new Set(ANSWERS.map((a) => a.value));

/** Keeps only what this version of the test understands; anything else starts over. */
function clean(raw) {
  if (!raw || typeof raw !== "object") return EMPTY;
  const answers = {};
  for (const [id, value] of Object.entries(raw.answers || {})) {
    if (QUESTION_IDS.has(id) && ANSWER_VALUES.has(value)) answers[id] = value;
  }
  let page = Number.isInteger(raw.page) ? Math.min(Math.max(raw.page, -1), PAGES) : -1;
  // Results need every answer; with some missing, go back to the first unanswered page.
  if (page === PAGES && Object.keys(answers).length < QUESTIONS.length) {
    const first = QUESTIONS.findIndex((q) => answers[q.id] === undefined);
    page = Math.floor(first / PER_PAGE);
  }
  return { page, answers };
}

let state = null;
const listeners = new Set();

function load() {
  if (state) return state;
  try {
    const raw = window.localStorage.getItem(KEY);
    state = raw ? clean(JSON.parse(raw)) : EMPTY;
  } catch {
    state = EMPTY;
  }
  return state;
}

function save(next) {
  state = next;
  try {
    if (next.page === -1 && Object.keys(next.answers).length === 0) window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage blocked or full: keep it in memory */
  }
  for (const listener of listeners) listener();
}

function subscribe(listener) {
  listeners.add(listener);
  // Another tab took the test further: follow it.
  const onStorage = (event) => {
    if (event.key !== KEY) return;
    state = null;
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/**
 * The saved page and answers, and functions that change them. The static page
 * renders the introduction; saved progress appears once the browser takes over.
 */
export function useTestProgress() {
  const progress = useSyncExternalStore(subscribe, load, () => EMPTY);
  return {
    ...progress,
    setPage: (page) => save({ ...load(), page }),
    answer: (id, value) => {
      const current = load();
      save({ ...current, answers: { ...current.answers, [id]: value } });
    },
    reset: (page = -1) => save({ page, answers: {} }),
  };
}
