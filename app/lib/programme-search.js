// Programme search for /universitetet: "infermieri" lists every university that
// teaches it. It forgives what people actually type: no diacritics ("shkence"),
// half-typed words ("inferm"), typos ("infermjeri", "kompjueterike"), words in
// any order, English names ("nursing"), and a few everyday words for a field
// ("IT", "drejtësi"). Pure functions over the programme list, so they are tested
// against the real data.

/** Lowercase, without diacritics or punctuation, single-spaced. */
export function foldWords(text) {
  return String(text ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// Words that say nothing about the programme, in Albanian and English.
const STOP_WORDS = new Set([
  "dhe", "e", "i", "te", "ne", "per", "me", "se", "nga", "ose", "program", "programi", "programet",
  "drejtimi", "studime", "studimet", "and", "of", "in", "for", "the", "a", "an", "with",
]);

// Everyday words for a field that the programme names do not use.
const ALIASES = {
  it: ["informatike", "informacionit", "informative", "kompjuterike", "softuerike"],
  ict: ["informacionit", "komunikimit"],
  ti: ["informacionit", "informatike"],
  ai: ["inteligjence", "artificiale"],
  programim: ["kompjuterike", "softuerike", "programim"],
  programues: ["kompjuterike", "softuerike"],
  softuer: ["softuerike", "softuerit"],
  kompjutera: ["kompjuterike"],
  drejtesi: ["juridik", "juridike"],
  ligj: ["juridik", "juridike"],
  avokat: ["juridik"],
  mjek: ["mjekesi", "mjekesia"],
  doktor: ["mjekesi"],
  dentist: ["stomatologji"],
  dhembe: ["stomatologji"],
  mesues: ["edukim", "mesimdhenie", "fillor", "parashkollor"],
  mesuese: ["edukim", "mesimdhenie", "fillor", "parashkollor"],
  biznes: ["biznes", "menaxhment", "ekonomik"],
  ekonomi: ["ekonomik", "ekonomike", "ekonomi"],
  kontabilitet: ["kontabilitet", "financa"],
};

/** Edits to turn `a` into `b`, counting a swap of two neighbouring letters as one. */
export function editDistance(a, b) {
  if (a === b) return 0;
  const rows = a.length + 1;
  const cols = b.length + 1;
  const d = Array.from({ length: rows }, (_, i) => [i, ...new Array(cols - 1).fill(0)]);
  for (let j = 1; j < cols; j += 1) d[0][j] = j;
  for (let i = 1; i < rows; i += 1) {
    for (let j = 1; j < cols; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
}

/** Typos allowed in a word of this length: none in short words, where one would match anything. */
const allowedEdits = (length) => (length <= 3 ? 0 : length <= 6 ? 1 : 2);

/** A word without its final vowels: "arkitekturë", "arkitektura" and "psikologjia" end the same way as their base. */
const stem = (word) => (word.length > 4 ? word.replace(/[aeiouy]+$/, "") : word);

/** How well one typed word fits one word of a name: 0 for not at all, up to 3 for the same word. */
function wordScore(typed, word) {
  if (word === typed) return 3;
  if (typed.length > 4 && stem(word) === stem(typed)) return 2.9;
  if (typed.length >= 2 && word.startsWith(typed)) return 2.5;
  if (typed.length >= 4 && word.includes(typed)) return 2;
  const allowed = allowedEdits(typed.length);
  if (!allowed) return 0;
  // Against the whole word (with and without its ending), and against its start,
  // for a word still being typed ("infermj").
  let best = Math.min(editDistance(typed, word), editDistance(stem(typed), stem(word)));
  for (let n = typed.length - 1; n <= typed.length + 1; n += 1) {
    if (n >= 3 && n < word.length) best = Math.min(best, editDistance(typed, word.slice(0, n)));
  }
  return best <= allowed ? 2 - best * 0.5 : 0;
}

/** The words of a search, without stop words or single letters. */
export function queryWords(query) {
  return foldWords(query)
    .split(" ")
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
}

const ownWords = new WeakMap();
/** The words of a programme's Albanian and English names. */
const wordsOf = (programme) => {
  if (!ownWords.has(programme)) {
    ownWords.set(programme, [...new Set(foldWords(`${programme.name} ${programme.nameEn || ""}`).split(" ").filter(Boolean))]);
  }
  return ownWords.get(programme);
};

/** How well one typed word fits a programme's name, aliases included; 0 when it does not. */
function nameScore(typed, programme) {
  let best = 0;
  for (const candidate of [typed, ...(ALIASES[typed] || [])]) {
    const factor = candidate === typed ? 1 : 0.9;
    for (const word of wordsOf(programme)) best = Math.max(best, wordScore(candidate, word) * factor);
  }
  return best;
}

/** How well a programme's name fits the search words; 0 when one of them is not in it. */
export function programmeScore(words, programme, folded = foldWords(programme.name)) {
  let total = 0;
  for (const typed of words) {
    const best = nameScore(typed, programme);
    if (!best) return 0;
    total += best;
  }
  if (!words.length) return 1;
  // The search typed as it stands in the name ranks first, then names that start with it.
  const phrase = words.join(" ");
  if (words.length > 1 && folded.includes(phrase)) total += 2;
  if (folded.startsWith(words[0])) total += 0.5;
  return total;
}

// Words in university names that do not tell one apart.
const GENERIC_UNIVERSITY_WORDS = new Set([
  "universiteti", "universitet", "kolegji", "kolegj", "akademia", "fakulteti", "kosoves", "kosovo",
  "shkencave", "aplikuara", "per", "siguri", "publike",
]);

/** Places (campus city) and university names a search word can mean, e.g. "prizren", "ubt", "peja". */
function placeWordsOf(programme, university) {
  const text = [programme.campus, university?.short, university?.name].filter(Boolean).join(" ");
  return foldWords(text)
    .split(" ")
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w) && !GENERIC_UNIVERSITY_WORDS.has(w));
}

/** "peja" for "Pejë", "prishtina" for "Prishtinë", "mitrovic" for "Mitrovicë", "ubt" for "UBT". */
function placeFits(typed, place) {
  const bare = (w) => w.replace(/[aeiouy]+$/, "");
  if (typed === place || (bare(typed).length >= 3 && bare(typed) === bare(place))) return true;
  if (typed.length >= 4 && place.startsWith(typed)) return true;
  return typed.length >= 6 && editDistance(typed, place) <= 1;
}

const RELATIVE_CUT = 0.65;

/**
 * The search split into words about the programme and words about where it is
 * taught: a word is about the place when some city or university has it and no
 * programme name has it as it is typed (a programme word that is only a typo
 * away, "pesha" for "peja", does not count).
 */
export function readQuery(query, programmes, universities = []) {
  const universityBySlug = new Map(universities.map((u) => [u.slug, u]));
  const places = new Map(programmes.map((p) => [p, placeWordsOf(p, universityBySlug.get(p.uni))]));
  const nameWords = [];
  const placeWords = [];
  for (const typed of queryWords(query)) {
    const namesIt = programmes.some((p) => nameScore(typed, p) >= 2.5);
    const placesIt = !namesIt && programmes.some((p) => places.get(p).some((w) => placeFits(typed, w)));
    (placesIt ? placeWords : nameWords).push(typed);
  }
  return { nameWords, placeWords, places };
}

/**
 * Programmes that fit the search, grouped by name (the same programme at
 * several universities is one group), best fit first. A word that names no
 * programme but a city or a university ("infermieri prizren", "juridik ubt")
 * keeps only the programmes taught there.
 * @param {string} query
 * @param {object[]} programmes
 * @param {object[]} [universities] to know university names for place words
 * @returns {{ key: string, name: string, score: number, programmes: object[] }[]}
 */
export function searchProgrammes(query, programmes, universities = []) {
  const { nameWords, placeWords, places } = readQuery(query, programmes, universities);
  if (!nameWords.length && !placeWords.length) return [];

  const groups = new Map();
  for (const programme of programmes) {
    if (!placeWords.every((typed) => places.get(programme).some((w) => placeFits(typed, w)))) continue;
    const folded = foldWords(programme.name);
    const score = programmeScore(nameWords, programme, folded);
    if (!score) continue;
    if (!groups.has(folded)) groups.set(folded, { key: folded, name: programme.name, score: 0, programmes: [] });
    const group = groups.get(folded);
    group.score = Math.max(group.score, score);
    group.programmes.push(programme);
  }
  // A near miss ("Interierit" for "infermieri") only counts when nothing fits much better.
  const best = Math.max(0, ...[...groups.values()].map((g) => g.score));
  const universitiesIn = (g) => new Set(g.programmes.map((p) => p.uni)).size;
  return [...groups.values()]
    .filter((g) => g.score >= best * RELATIVE_CUT)
    .sort(
      (a, b) =>
        b.score - a.score || universitiesIn(b) - universitiesIn(a) || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0)
    );
}

/**
 * When nothing fits: up to `limit` programme names close to the search, to
 * offer as "Mos keni parasysh…". A word may have a few more typos than the
 * search allows, and a name fits when at least one word of the search does
 * ("infermieri prizren" still offers "Infermieri").
 */
export function suggestProgrammes(query, programmes, limit = 3) {
  const words = queryWords(query).filter((w) => w.length >= 4);
  if (!words.length) return [];
  const seen = new Map();
  for (const programme of programmes) {
    const folded = foldWords(programme.name);
    if (seen.has(folded)) continue;
    const own = wordsOf(programme);
    let fitting = 0;
    let distance = 0;
    for (const typed of words) {
      const closest = Math.min(
        ...own.map((w) => Math.min(editDistance(typed, w), editDistance(typed, w.slice(0, typed.length))))
      );
      if (closest <= Math.max(2, Math.floor(typed.length / 4))) {
        fitting += 1;
        distance += closest;
      }
    }
    if (fitting) seen.set(folded, { name: programme.name, fitting, distance });
  }
  return [...seen.values()]
    .sort((a, b) => b.fitting - a.fitting || a.distance - b.distance || (a.name < b.name ? -1 : 1))
    .slice(0, limit)
    .map((s) => s.name);
}
