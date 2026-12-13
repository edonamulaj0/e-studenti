// The site's ambassadors. Add a person only with their consent, as
// { university: "<directory slug>", faculty: "MED", name: "Emri Mbiemri", year: "Viti 3" }.
// `faculty` is a code from FACULTIES (shared/material-options.mjs); leave it out
// for someone who covers a whole university. UP faculties without one show as
// open on /ambasadoret.

import { DEFAULT_UNIVERSITY } from "./material-options";

/** @type {{ university: string, faculty?: string, name: string, year?: string }[]} */
export const AMBASSADORS = [
  { university: DEFAULT_UNIVERSITY, faculty: "FIEK", name: "Diellart Mulolli" },
  { university: "kolegji-ubt", name: "Erti Hoxha" },
];

/** Ambassadors for a university, or for one of its faculties when a code is given. */
export function ambassadorsFor(university, faculty) {
  return AMBASSADORS.filter(
    (a) => a.university === university && (faculty ? a.faculty === faculty : true)
  );
}
