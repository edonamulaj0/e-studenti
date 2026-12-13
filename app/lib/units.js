// Units (faculties or study fields) of a university, built on the URL rules in
// shared/units.mjs.

import { compareText, getUniversity, levelRank, programmesOf } from "./directory";
import { unitOf, programmeSlug } from "../../shared/units.mjs";

export {
  hasFaculties,
  unitOf,
  programmeSlug,
  universityHref,
  unitHref,
  programmeHref,
} from "../../shared/units.mjs";

const byLevelThenName = (a, b) => levelRank(a.level) - levelRank(b.level) || compareText(a.name, b.name);

/** Every unit of a university, alphabetical ("Të tjera" last), each with its programmes. */
export function unitsOf(uni) {
  const units = new Map();
  for (const p of programmesOf(uni)) {
    const unit = unitOf(p);
    if (!units.has(unit.slug)) units.set(unit.slug, { ...unit, uni, programmes: [] });
    units.get(unit.slug).programmes.push(p);
  }
  for (const unit of units.values()) unit.programmes.sort(byLevelThenName);
  return [...units.values()].sort(
    (a, b) => Number(a.code === "TJT") - Number(b.code === "TJT") || compareText(a.name, b.name)
  );
}

export function getUnit(uni, unitSlug) {
  return unitsOf(uni).find((u) => u.slug === unitSlug) || null;
}

export function getProgrammeBySlug(uni, slug) {
  return programmesOf(uni).find((p) => programmeSlug(p) === slug) || null;
}

/** Display name without the quotes the source puts around patrons' names. */
export const plainName = (university) => (university?.name || "").replace(/"/g, "");

export { getUniversity };
