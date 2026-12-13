// Which study programmes lead to a profession, matched by name. Used at build
// time by the profession pages, so the whole directory never reaches the browser.
import { programmes, getUniversity, compareText, levelLabel } from "./directory";

const FIRST_DEGREES = new Set(["bachelor", "integrated", "professional"]);
const fold = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/**
 * First-degree programmes whose name contains one of the profession's keywords.
 * `level` is the level's label, ready to show.
 * @returns {{ id: string, name: string, level: string, ects: number, uni: string, uniName: string, campus: string }[]}
 */
export function programmesFor(profession) {
  return programmes
    .filter((p) => {
      if (!FIRST_DEGREES.has(p.level)) return false;
      const name = fold(p.name);
      return profession.keywords.some((k) => name.includes(k)) && !(profession.exclude || []).some((k) => name.includes(k));
    })
    .map((p) => ({
      id: p.id,
      name: p.name,
      level: levelLabel(p.level),
      ects: p.ects,
      uni: p.uni,
      uniName: getUniversity(p.uni)?.name || p.uni,
      campus: p.campus || "",
    }))
    .sort((a, b) => compareText(a.uniName, b.uniName) || compareText(a.name, b.name));
}
