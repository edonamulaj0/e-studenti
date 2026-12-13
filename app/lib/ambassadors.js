// The site's ambassadors. Add a person only with their consent, as
// { university: "<directory slug>", faculty: "MED", name: "Emri Mbiemri", year: "Viti 3",
//   linkedin: "https://www.linkedin.com/in/..." }. With `linkedin`, their card on
// /ambasadoret opens that profile.
// `faculty` is a code from FACULTIES (shared/material-options.mjs); leave it out
// for someone who covers a whole university. UP faculties without one show as
// open on /ambasadoret.

import { DEFAULT_UNIVERSITY } from "./material-options";

/** @type {{ university: string, faculty?: string, name: string, year?: string, linkedin?: string }[]} */
export const AMBASSADORS = [
  {
    university: DEFAULT_UNIVERSITY,
    faculty: "FIEK",
    name: "Diellart Mulolli",
    linkedin: "https://www.linkedin.com/in/diellart-mulolli-201824264/",
  },
  {
    university: "kolegji-ubt",
    name: "Erti Hoxha",
    linkedin: "https://www.linkedin.com/in/erti-hoxha-0b8726281/",
  },
];

/** Ambassadors for a university, or for one of its faculties when a code is given. */
export function ambassadorsFor(university, faculty) {
  return AMBASSADORS.filter(
    (a) => a.university === university && (faculty ? a.faculty === faculty : true)
  );
}
