// Erasmus+ sources and country names. The rules live in shared/ so the sync,
// the Worker and the website agree on them.
export { ERASMUS_COUNTRY_LABELS, ERASMUS_SOURCES, MUNDUS_CATALOGUE_URL } from "../../shared/erasmus.mjs";

/** "2026-11-17" → "17.11.2026": a fixed format, so the static build and the browser agree. */
export function formatDay(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
  return m ? `${m[3]}.${m[2]}.${m[1]}` : "";
}

/** Today in the browser's time zone, as YYYY-MM-DD. */
export function todayIso() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

/** open: deadline ahead (or today); closed: passed; unknown: the call gave none. */
export function deadlineState(deadline, today = todayIso()) {
  if (!deadline) return "unknown";
  return deadline >= today ? "open" : "closed";
}
