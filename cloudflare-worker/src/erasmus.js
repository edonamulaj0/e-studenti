import { cleanUrl } from "../../shared/erasmus.mjs";
import { isKnownUniversity } from "../../shared/placement.mjs";
import { validateResourceUrlInput } from "./resource-links.js";

export const ERASMUS_STATUSES = ["draft", "published", "dismissed"];

const DATE = /^\d{4}-\d{2}-\d{2}$/;

function optionalText(value, label, maxLen) {
  const text = String(value ?? "").replace(/\s+/g, " ").trim();
  if (text.length > maxLen) return { error: `${label} mund të ketë deri në ${maxLen} karaktere.` };
  return { value: text || null };
}

function optionalDate(value, label) {
  const text = String(value ?? "").trim();
  if (!text) return { value: null };
  const parsed = DATE.test(text) ? new Date(`${text}T00:00:00Z`) : null;
  if (!parsed || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== text) {
    return { error: `${label} nuk është datë e vlefshme.` };
  }
  return { value: text };
}

/**
 * A call as the moderator wrote or corrected it: every field checked, the
 * address reduced to a public http(s) page without tracking parameters.
 *
 * @returns {{ ok: true, call: { university: string, title: string, url: string, host: string | null,
 *   country: string | null, published_on: string | null, deadline: string | null, note: string | null } }
 *   | { ok: false, error: string }}
 */
export function validateErasmusCall(body) {
  const university = String(body?.university ?? "").trim();
  if (!isKnownUniversity(university)) return { ok: false, error: "Zgjidhni universitetin." };

  const title = String(body?.title ?? "").replace(/\s+/g, " ").trim();
  if (title.length < 5 || title.length > 300) return { ok: false, error: "Titulli duhet të jetë 5–300 karaktere." };

  const checkedUrl = validateResourceUrlInput(body?.url);
  if (!checkedUrl.ok) return { ok: false, error: checkedUrl.error };
  const url = cleanUrl(checkedUrl.url);
  if (!url) return { ok: false, error: "URL-ja nuk është e vlefshme." };

  const fields = {
    host: optionalText(body?.host, "Universiteti pritës", 150),
    country: optionalText(body?.country, "Vendi", 60),
    note: optionalText(body?.note, "Shënimi", 200),
    published_on: optionalDate(body?.published_on, "Data e publikimit"),
    deadline: optionalDate(body?.deadline, "Afati"),
  };
  for (const field of Object.values(fields)) {
    if (field.error) return { ok: false, error: field.error };
  }

  return {
    ok: true,
    call: {
      university,
      title,
      url,
      host: fields.host.value,
      country: fields.country.value,
      published_on: fields.published_on.value,
      deadline: fields.deadline.value,
      note: fields.note.value,
    },
  };
}
