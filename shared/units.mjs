// The level between a university and its programmes, and the URLs of all three.
// At the University of Prishtina that level is a faculty; the accreditation list
// names no faculties for anyone else, so their programmes are grouped by study
// field instead. Both use the codes materials are filed under. Shared with the
// sitemap script so page addresses are worked out in one place.

import { DEFAULT_UNIVERSITY, FACULTIES, FIELDS } from "./material-options.mjs";

const FACULTY_NAME = Object.fromEntries(FACULTIES.map((f) => [f.code, f.name]));
const FIELD_NAME = Object.fromEntries(FIELDS.map((f) => [f.code, f.name]));

const fold = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const slugify = (t) => fold(t).replace(/&/g, " ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Faculties at the University of Prishtina, study fields everywhere else. */
export const hasFaculties = (uni) => uni === DEFAULT_UNIVERSITY;

/** The unit a programme belongs to: its code, name, URL slug and kind. */
export function unitOf(programme) {
  if (hasFaculties(programme.uni) && programme.unitCode) {
    const code = programme.unitCode;
    return { code, name: FACULTY_NAME[code] || programme.unit, slug: code.toLowerCase(), kind: "faculty" };
  }
  const code = programme.fieldCode || "TJT";
  const name = FIELD_NAME[code] || programme.field || "Të tjera";
  return { code, name, slug: slugify(name), kind: "field" };
}

/**
 * The last part of a programme's id, unique within its university. University of
 * Prishtina ids end in the faculty's name, cut at 80 characters; the URL already
 * names the faculty, so that tail is dropped.
 */
export function programmeSlug(programme) {
  const tail = programme.id.slice(programme.id.indexOf("/") + 1);
  if (!hasFaculties(programme.uni)) return tail;
  return tail
    .replace(/-fakulteti-.*$/, "")
    .replace(/-f(a(k(u(l(t(e(t(i)?)?)?)?)?)?)?)?$/, "")
    .replace(/-+$/, "");
}

export const universityHref = (uni) => `/universitetet/${uni}`;
export const unitHref = (uni, unitSlug) => `/universitetet/${uni}/${unitSlug}`;
export const programmeHref = (programme) =>
  `${unitHref(programme.uni, unitOf(programme).slug)}/${programmeSlug(programme)}`;
