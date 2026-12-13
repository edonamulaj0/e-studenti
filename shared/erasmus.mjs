/**
 * Erasmus+ calls from Kosovo universities' own websites, and the EU's Erasmus
 * Mundus catalogue.
 *
 * Each university publishes its calls in its own way (an RSS feed, a WordPress
 * API, a news page, one long page of calls), so each source has a small reader
 * here. Everything a reader finds is only a draft: a moderator publishes it or
 * dismisses it. Titles are matched loosely on purpose; a news item that slips
 * through costs a moderator one click, a missed call costs a student a chance.
 *
 * Nothing here fetches: `collectSource` takes the fetch function, so the readers
 * are tested against saved copies of the real pages.
 */

// ── Sources ──────────────────────────────────────────────────────────────────

/**
 * @typedef {{
 *   id: string,
 *   university: string,
 *   kind: "rss" | "universum" | "aab" | "wp-json" | "rit",
 *   url: string,
 *   page: string,
 *   details?: boolean,
 * }} ErasmusSource
 */

/** @type {ErasmusSource[]} */
export const ERASMUS_SOURCES = [
  {
    id: "umib",
    university: "universiteti-isa-boletini-mitrovice",
    kind: "rss",
    url: "https://umib.net/category/erasmus/feed/",
    page: "https://umib.net/erasmus-lajme/",
  },
  {
    id: "ushaf",
    university: "universiteti-i-shkencave-te-aplikuara-ferizaj",
    kind: "rss",
    url: "https://ushaf.net/feed/",
    page: "https://ushaf.net/",
  },
  {
    id: "universum",
    university: "kolegji-universum",
    kind: "universum",
    url: "https://universum-ks.org/en/news",
    page: "https://universum-ks.org/en/news",
    details: true,
  },
  {
    id: "aab",
    university: "kolegji-aab",
    kind: "aab",
    url: "https://aab-edu.net/?p=83256",
    page: "https://aab-edu.net/?p=83256",
  },
  {
    id: "prizren",
    university: "universiteti-ukshin-hoti-prizren",
    kind: "wp-json",
    url: "https://uni-prizren.com/wp-json/wp/v2/lajmengjarje?per_page=30&_fields=date,link,title",
    page: "https://uni-prizren.com/lajme-ngjarje/",
    details: true,
  },
  {
    id: "rit",
    university: "kolegji-rit-kosovo-a-u-k",
    kind: "rit",
    url: "https://www.rit.edu/kosovo/outgoing-erasmus-students",
    page: "https://www.rit.edu/kosovo/outgoing-erasmus-students",
  },
];

export const ERASMUS_SOURCE_IDS = ERASMUS_SOURCES.map((s) => s.id);

export const MUNDUS_CATALOGUE_URL = "https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en";

/** Identifies the sync to the sites it reads, with a page explaining what it is. */
export const SYNC_USER_AGENT = "e-studenti-sync/1.0 (+https://e-studenti.com/erasmus)";

// ── Text ─────────────────────────────────────────────────────────────────────

const NAMED_ENTITIES = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…", ndash: "–", mdash: "—",
  rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", laquo: "«", raquo: "»", bull: "•", middot: "·",
  euml: "ë", Euml: "Ë", ccedil: "ç", Ccedil: "Ç", uuml: "ü", Uuml: "Ü", ouml: "ö", Ouml: "Ö",
  auml: "ä", Auml: "Ä", eacute: "é", Eacute: "É", egrave: "è", aacute: "á", iacute: "í", oacute: "ó",
  uacute: "ú", ntilde: "ñ", szlig: "ß", euro: "€",
};

export function decodeHtml(text) {
  return String(text ?? "").replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code) => {
    if (code[0] === "#") {
      const n = code[1] === "x" || code[1] === "X" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : match;
    }
    return Object.hasOwn(NAMED_ENTITIES, code) ? NAMED_ENTITIES[code] : match;
  });
}

/** @param {string} text */
const collapse = (text) => text.replace(/\s+/g, " ").trim();

/** Visible text of an HTML fragment, on one line. */
export function htmlToText(html) {
  const withoutCode = String(html ?? "").replace(/<(script|style|noscript|svg|template)\b[^>]*>[\s\S]*?<\/\1>/gi, " ");
  return collapse(decodeHtml(withoutCode.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/<[^>]+>/g, " ")));
}

/** The text of a page's article, without its menus, header and footer. */
export function mainText(html) {
  let page = String(html ?? "").replace(/<(script|style|noscript|svg|template)\b[^>]*>[\s\S]*?<\/\1>/gi, " ");
  page = page.replace(/<(nav|header|footer|aside)\b[^>]*>[\s\S]*?<\/\1>/gi, " ");
  const part =
    /<article\b[^>]*>([\s\S]*?)<\/article>/i.exec(page) ||
    /<main\b[^>]*>([\s\S]*)<\/main>/i.exec(page) ||
    /<body\b[^>]*>([\s\S]*)<\/body>/i.exec(page);
  return htmlToText(part ? part[1] : page);
}

/** Lowercase, without accents (ë→e, ç→c, ş→s, ı→i), for matching words. */
export function fold(text) {
  return String(text ?? "")
    .toLowerCase()
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

/** An address without the tracking parameters feeds add (utm_*, fbclid), so the same page is the same call. */
export function cleanUrl(url) {
  try {
    const parsed = new URL(String(url ?? "").trim());
    // Filter the raw query rather than searchParams, which would re-encode what
    // is left (",", "+"), and the same page would read as two different calls.
    const kept = parsed.search
      .slice(1)
      .split("&")
      .filter((part) => part && !/^(?:utm_[^=]*|fbclid|gclid)(?:=|$)/i.test(part));
    parsed.search = kept.length ? `?${kept.join("&")}` : "";
    return parsed.toString();
  } catch {
    return "";
  }
}

const slug = (text) =>
  fold(text)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

// ── Dates ────────────────────────────────────────────────────────────────────

/** First three letters of a month name, Albanian or English, folded. */
const MONTHS = {
  jan: 1, shk: 2, feb: 2, mar: 3, pri: 4, apr: 4, maj: 5, may: 5, qer: 6, jun: 6, kor: 7, jul: 7,
  gus: 8, aug: 8, sht: 9, sep: 9, tet: 10, oct: 10, nen: 11, nov: 11, dhj: 12, dec: 12,
};
const MONTH_WORD = "([A-Za-zÇçËëŞşĞğİıÖöÜü]{3,10})";

function monthNumber(word) {
  const folded = fold(word);
  return folded.length <= 10 ? MONTHS[folded.slice(0, 3)] || 0 : 0;
}

function isoDate(year, month, day) {
  const y = Number(year);
  const m = Number(month);
  const d = Number(day);
  if (!(y >= 2000 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31)) return null;
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCMonth() !== m - 1) return null;
  return date.toISOString().slice(0, 10);
}

const DATE_PATTERNS = [
  // 2026-12-04
  { re: /(\d{4})-(\d{2})-(\d{2})/, read: (m) => [m[1], m[2], m[3]] },
  // 26/10/2026, 12.03.2026
  { re: /\b(\d{1,2})[./](\d{1,2})[./](\d{4})\b/, read: (m) => [m[3], m[2], m[1]] },
  // 17 nëntor 2026, 18 Nën 2026, 4 Dec, Tue, 17 Nov 2026
  { re: new RegExp(`\\b(\\d{1,2})\\.?\\s+${MONTH_WORD}\\.?,?(?:\\s+(\\d{4}))?`, "u"), read: (m) => [m[3], m[2], m[1]] },
  // September 20, 2026; Nov 23, 2026
  { re: new RegExp(`${MONTH_WORD}\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b,?(?:\\s+(\\d{4}))?`, "u"), read: (m) => [m[3], m[1], m[2]] },
];

/**
 * The first date written in `text`, as YYYY-MM-DD. A date without a year takes
 * `year`; `null` when there is none or it is not a real date.
 *
 * @param {string} text
 * @param {{ year?: number }} [options]
 * @returns {{ date: string, index: number, hasYear: boolean } | null}
 */
export function findDate(text, { year } = {}) {
  let best = null;
  for (const { re, read } of DATE_PATTERNS) {
    const flags = re.flags.includes("g") ? re.flags : `${re.flags}g`;
    for (const match of String(text ?? "").matchAll(new RegExp(re.source, flags))) {
      const [y, rawMonth, d] = read(match);
      const month = /^\d+$/.test(rawMonth) ? Number(rawMonth) : monthNumber(rawMonth);
      if (!month) continue;
      const date = isoDate(y || year, month, d);
      if (!date) continue;
      if (!best || match.index < best.index) best = { date, index: match.index, hasYear: Boolean(y) };
      break;
    }
  }
  return best;
}

/** A page's own date (a feed's pubDate, "Nov 23, 2026", "18 Nën 2026"), as YYYY-MM-DD. */
export function parsePublishedDate(text) {
  return findDate(text)?.date || null;
}

const DEADLINE_WORDS =
  /(?:afat\p{L}*(?:\s+(?:i|p[eë]r)\s+(?:aplikimit|aplikim|nominimit|dor[eë]zimit))?|deadline|deri\s+m[eë]|until|no later than|before)\s*[:\-–]?/giu;

/**
 * The application deadline written in a call, as YYYY-MM-DD: the first date
 * within a few words after "Afati", "deadline", "deri më" and the like. A date
 * without a year takes the year the call was published, or the next one if
 * that would put it before publication.
 */
export function findDeadline(text, publishedOn = null) {
  const source = String(text ?? "");
  const published = publishedOn ? Number(publishedOn.slice(0, 4)) : new Date().getUTCFullYear();
  for (const match of source.matchAll(DEADLINE_WORDS)) {
    const after = source.slice(match.index + match[0].length, match.index + match[0].length + 60);
    const found = findDate(after, { year: published });
    if (!found || found.index > 25) continue;
    let date = found.date;
    if (!found.hasYear && publishedOn && date < publishedOn) {
      date = `${Number(date.slice(0, 4)) + 1}${date.slice(4)}`;
    }
    return date;
  }
  return null;
}

// ── What a call is about ─────────────────────────────────────────────────────

/** Countries students go to, with the words that name them in Albanian, English and their own language. */
export const ERASMUS_COUNTRIES = /** @type {[string, string[]][]} */ ([
  ["Gjermani", ["gjermani", "germany", "deutschland"]],
  ["Austri", ["austri", "austria", "osterreich"]],
  ["Itali", ["itali", "italy", "italia"]],
  ["Spanjë", ["spanj", "spain", "espana"]],
  ["Francë", ["franc", "france"]],
  ["Portugali", ["portugal"]],
  ["Belgjikë", ["belgjik", "belgium", "belgique"]],
  ["Holandë", ["holand", "netherlands", "nederland"]],
  ["Luksemburg", ["luksemburg", "luxembourg"]],
  ["Irlandë", ["irland", "ireland"]],
  ["Danimarkë", ["danimark", "denmark"]],
  ["Suedi", ["suedi", "sweden", "sverige"]],
  ["Norvegji", ["norvegji", "norway", "norge"]],
  ["Finlandë", ["finland", "suomi"]],
  ["Islandë", ["island", "iceland"]],
  ["Estoni", ["estoni", "estonia"]],
  ["Letoni", ["letoni", "latvia"]],
  ["Lituani", ["lituani", "lithuania"]],
  ["Poloni", ["poloni", "poland", "polska"]],
  ["Çeki", ["ceki", "czech"]],
  ["Sllovaki", ["sllovaki", "slovakia"]],
  ["Slloveni", ["slloveni", "slovenia"]],
  ["Hungari", ["hungari", "hungary", "magyar"]],
  ["Kroaci", ["kroaci", "croatia", "hrvatska"]],
  ["Rumani", ["rumani", "romania"]],
  ["Bullgari", ["bullgari", "bulgaria"]],
  ["Greqi", ["greqi", "greece"]],
  ["Qipro", ["qipro", "cyprus"]],
  ["Maltë", ["malt"]],
  ["Turqi", ["turqi", "turkey", "turkiye"]],
  ["Serbi", ["serbi"]],
  ["Mal i Zi", ["mal i zi", "montenegro"]],
  ["Maqedoni e Veriut", ["maqedoni", "macedonia"]],
  ["Shqipëri", ["shqiperi", "albania"]],
  ["Bosnjë e Hercegovinë", ["bosnj", "bosnia"]],
  ["Zvicër", ["zvicer", "switzerland"]],
  ["Mbretëri e Bashkuar", ["mbreteri e bashkuar", "united kingdom", "england", "scotland"]],
  ["Japoni", ["japoni", "japan"]],
]).map(([label, terms]) => ({ label, terms }));

export const ERASMUS_COUNTRY_LABELS = ERASMUS_COUNTRIES.map((c) => c.label);

/** The country named first in `text`, by its Albanian name. */
export function findCountry(text) {
  const folded = fold(text);
  let best = null;
  for (const { label, terms } of ERASMUS_COUNTRIES) {
    for (const term of terms) {
      const at = folded.search(new RegExp(`(?:^|[^a-z])${term.replace(/ /g, "\\s+")}`));
      if (at >= 0 && (!best || at < best.at)) best = { label, at };
    }
  }
  return best?.label || null;
}

const HOST_LABEL =
  /(?:(?:universiteti|institucioni|njesia)\s+prit[eë]s|host\s+(?:university|institution)|(?:universitetin|institucionin)\s+partner|partner\s+(?:university|institution))\s*[:\-–]?\s*([^,.;:()\n]{3,90}?)(?=\s*(?:[,.;:()\n]|\s+p[eë]r\s|\s+gjat[eë]\s|\s+is\s|\s+n[eë]\s|$))/iu;
const PARTICLE = "(?:de|di|da|del|la|von|van|der|du|of|for|and|&)";
const CAP = "[\\p{Lu}][\\p{L}'’.&-]*";
const UNI_WORD = "(?:University|Universität|Universidad|Università|Université|Universiteit|Üniversitesi|Hochschule|College|Polytechnic|Politecnico)";
const HOST_NAME = [
  new RegExp(`(?:${CAP}\\s+(?:${PARTICLE}\\s+)?){1,6}${UNI_WORD}(?:\\s+(?:of|for)(?:\\s+${CAP}){1,4})?`, "u"),
  new RegExp(`${UNI_WORD}\\s+(?:of|for|de|di|du|der)(?:\\s+(?:${CAP}|of|and|&)){1,5}`, "u"),
];
/** Names of the students' own institutions, which calls mention as well. */
const HOME = /universum|\baab\b|rit kosovo|rochester|arizona state|isa boletini|ukshin hoti|prishtin|pristina|mitrovic|prizren|ferizaj|kosov/i;

/**
 * The partner university a call is for, when the call names it.
 * @param {string} title
 * @param {string} [text]
 * @returns {string | null}
 */
export function findHost(title, text = "") {
  const labelled = HOST_LABEL.exec(`${text} ${title}`);
  // A name starts with a capital: "institucionin partner dhe të përfitojnë…" names nothing.
  if (labelled && /^\p{Lu}/u.test(labelled[1]) && !HOME.test(labelled[1])) return collapse(labelled[1]);
  for (const part of [title, text]) {
    const found = HOST_NAME.map((re) => re.exec(String(part ?? ""))).filter((m) => m && !HOME.test(m[0]));
    found.sort((a, b) => a.index - b.index);
    if (found[0]) return collapse(found[0][0]).replace(/\s+(?:of|for|and|&)$/i, "");
  }
  return null;
}

const CALL_WORDS =
  /thirrj|\bcalls?\b|aplik|apply|application|scholarship|burs[aeë]|mobilitet studentor|student mobility|student exchange|exchange program/i;
const TOPIC = /erasmus|ka1\d\d|mobilitet|mobility|exchange|shk[eë]mbim/i;
const NOT_FOR_STUDENTS =
  /staf|staff|personel|teaching mobility|m[eë]simdh[eë]nie|rezultat|results|selected|p[eë]rzgjedh|lista e/i;

/** Whether a title reads like a call students apply to (not news, results or staff calls). */
export function looksLikeStudentCall(title) {
  return CALL_WORDS.test(title) && !NOT_FOR_STUDENTS.test(title);
}

/** Whether a call is about exchanges abroad (Erasmus+ or mobility), from its title or text. */
export function isAboutMobility(title, text = "") {
  return TOPIC.test(title) || TOPIC.test(String(text).slice(0, 3000));
}

// ── Readers, one per kind of source ──────────────────────────────────────────

/**
 * @typedef {{ title: string, url: string, publishedOn: string | null, text: string, note?: string | null, deadline?: string | null }} SourceItem
 */

/** @returns {SourceItem[]} */
export function parseRss(xml) {
  return [...String(xml ?? "").matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)].map(([, item]) => {
    const field = (name) => {
      const m = new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)<\\/${name}>`, "i").exec(item);
      return m ? m[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1") : "";
    };
    return {
      title: htmlToText(field("title")),
      url: decodeHtml(field("link")).trim(),
      publishedOn: parsePublishedDate(field("pubDate")),
      text: htmlToText(field("content:encoded") || field("description")),
    };
  });
}

/** Universum's news page: one card per story, with its date and a short excerpt. @returns {SourceItem[]} */
export function parseUniversumNews(html, baseUrl) {
  return [...String(html ?? "").matchAll(/<a\b[^>]*class="news-card-link"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)].map(
    ([, href, card]) => ({
      title: htmlToText(/<h3\b[^>]*>([\s\S]*?)<\/h3>/i.exec(card)?.[1] || ""),
      url: new URL(decodeHtml(href), baseUrl).toString(),
      publishedOn: parsePublishedDate(htmlToText(/class="news-card-date"[^>]*>([\s\S]*?)</i.exec(card)?.[1] || "")),
      text: htmlToText(/class="news-card-excerpt"[^>]*>([\s\S]*?)<\/p>/i.exec(card)?.[1] || ""),
    })
  );
}

/**
 * AAB's "Open calls for students" page: one accordion entry per call, titled
 * "Call for … - 12.03.2026". Calls have no page of their own, so each gets the
 * page's address with its own anchor.
 *
 * @returns {SourceItem[]}
 */
export function parseAabCalls(html, pageUrl) {
  const page = String(html ?? "");
  const titles = [...page.matchAll(/<div\b[^>]*class="accordion__title"[^>]*>([\s\S]*?)<\/div>/gi)];
  return titles.map((match, i) => {
    const end = titles[i + 1]?.index ?? page.length;
    const body = page.slice(match.index + match[0].length, end);
    const heading = htmlToText(match[1]);
    // "… - 12.03.2026" on newer entries, "… - January 16, 2025" on older ones.
    const tail = /^(.*\S)\s+[-–]\s+([^-–]+)$/.exec(heading);
    const dated = tail ? findDate(tail[2]) : null;
    const title = dated?.hasYear ? tail[1] : heading;
    return {
      title,
      url: `${pageUrl}#${slug(heading)}`,
      publishedOn: dated?.hasYear ? dated.date : null,
      text: htmlToText(body),
    };
  });
}

/** A WordPress REST API list (`/wp-json/wp/v2/<type>`): titles, dates and links only. @returns {SourceItem[]} */
export function parseWpPosts(json) {
  const posts = typeof json === "string" ? JSON.parse(json) : json;
  if (!Array.isArray(posts)) return [];
  return posts
    .filter((post) => post && typeof post.link === "string")
    .map((post) => ({
      title: htmlToText(post.title?.rendered || ""),
      url: post.link,
      publishedOn: parsePublishedDate(String(post.date || "")),
      text: "",
    }));
}

/** RIT Kosovo's "Erasmus+ Calls": one card per partner university, each linking to its own page. */
export function parseRitListing(html, baseUrl) {
  const page = String(html ?? "");
  const start = page.search(/Erasmus\+\s*Calls/i);
  if (start < 0) return [];
  // The section runs to the next sub-heading; past it are the footer's links.
  const next = page.slice(start + 40).search(/class="h3"|<h[1-4]\b/i);
  const section = page.slice(start, next < 0 ? start + 6000 : start + 40 + next);
  const links = new Map();
  for (const [, href] of section.matchAll(/<a\b[^>]*href="([^"]+)"/gi)) {
    const url = new URL(decodeHtml(href), baseUrl);
    if (/\/kosovo\/node\/\d+$/.test(url.pathname) || /\/kosovo\/[a-z0-9-]+$/.test(url.pathname)) {
      links.set(url.toString(), true);
    }
  }
  return [...links.keys()];
}

/** One of RIT Kosovo's partner pages: the university, its seats and the deadline. @returns {SourceItem} */
export function parseRitHost(html, url) {
  const name = htmlToText(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(String(html ?? ""))?.[1] || "");
  const text = mainText(html);
  const seats = /Available seats:\s*([^.]*?\))/i.exec(text)?.[1] || /Available seats:\s*(\d+[^.]{0,40})/i.exec(text)?.[1];
  const period = /For the (\w+ semester of the Academic Year [\d/]+)/i.exec(text)?.[1];
  return {
    title: `Erasmus+: ${name}${period ? ` (${period})` : ""}`,
    url,
    publishedOn: null,
    text,
    note: seats ? `Vende: ${seats}` : null,
  };
}

/**
 * One page of the Erasmus Mundus catalogue: each master's programme with its
 * website, short name and EU project number, and how many pages there are.
 */
export function parseMundusPage(html) {
  const page = String(html ?? "");
  const programmes = [];
  for (const [card] of page.matchAll(/<article\b[^>]*class="ecl-card"[^>]*>[\s\S]*?<\/article>/gi)) {
    const link = /<a\b[^>]*href="([^"]+)"[^>]*data-ecl-title-link[^>]*>\s*<span[^>]*class="ecl-link__label"[^>]*>([\s\S]*?)<\/span>/i.exec(card);
    const project = /\/projects\/search\/details\/(\d+)/.exec(card);
    if (!link || !project) continue;
    const acronym = htmlToText(/<p\b[^>]*>([\s\S]*?)<br/i.exec(card)?.[1] || "").replace(/\s*-\s*project overview$/i, "");
    programmes.push({
      projectId: project[1],
      name: htmlToText(link[2]),
      acronym: acronym || null,
      siteUrl: decodeHtml(link[1]),
    });
  }
  const pages = [...page.matchAll(/[?&]page=(\d+)/g)].map((m) => Number(m[1]));
  return { programmes, lastPage: pages.length ? Math.max(...pages) : 0 };
}

// ── Putting it together ──────────────────────────────────────────────────────

/**
 * @typedef {{
 *   source: string, university: string, title: string, url: string, fingerprint: string,
 *   host: string | null, country: string | null, publishedOn: string | null,
 *   deadline: string | null, note: string | null,
 * }} FoundCall
 */

/** Same call, same row: a page that reopens with a new deadline is a new call. */
export const callFingerprint = (url, deadline) => (deadline ? `${url}|${deadline}` : url);

const addDays = (iso, days) => new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86400_000).toISOString().slice(0, 10);

/**
 * Reads one source and returns the calls in it that look new and still open.
 *
 * @param {ErasmusSource} source
 * @param {(url: string) => Promise<string>} fetchText resolves to the page's body, rejects on any failure
 * @param {{ today?: string, known?: Set<string>, maxAgeDays?: number, maxDetails?: number }} [options]
 *   known: fingerprints already stored, whose pages need not be opened again.
 * @returns {Promise<{ read: number, calls: FoundCall[] }>} read: items in the listing, so
 *   a listing that suddenly reads none (the site changed) is told apart from a quiet day.
 */
export async function collectSource(source, fetchText, options = {}) {
  const today = options.today || new Date().toISOString().slice(0, 10);
  const known = options.known || new Set();
  const oldest = addDays(today, -(options.maxAgeDays ?? 120));
  let detailsLeft = options.maxDetails ?? 8;

  /** @type {SourceItem[]} */
  let items;
  const body = await fetchText(source.url);
  if (source.kind === "rss") items = parseRss(body);
  else if (source.kind === "universum") items = parseUniversumNews(body, source.url);
  else if (source.kind === "aab") items = parseAabCalls(body, source.url);
  else if (source.kind === "wp-json") items = parseWpPosts(body);
  else if (source.kind === "rit") {
    items = [];
    for (const url of parseRitListing(body, source.url).slice(0, 12)) {
      items.push(parseRitHost(await fetchText(url), url));
    }
  } else throw new Error(`Unknown source kind: ${source.kind}`);

  /** @type {FoundCall[]} */
  const calls = [];
  for (const raw of items) {
    const item = { ...raw, url: cleanUrl(raw.url) };
    if (!item.title || !/^https?:\/\//.test(item.url)) continue;
    if (source.kind !== "rit" && !looksLikeStudentCall(item.title)) continue;
    if (item.publishedOn && item.publishedOn < oldest) continue;

    let text = item.text;
    if (source.details && !known.has(item.url) && detailsLeft > 0) {
      detailsLeft -= 1;
      try {
        text = `${text} ${mainText(await fetchText(item.url))}`;
      } catch {
        // The listing is enough to make a draft; the moderator opens the page.
      }
    }
    if (source.kind !== "rit" && !isAboutMobility(item.title, text)) continue;

    const deadline = findDeadline(`${item.title} ${text}`, item.publishedOn);
    if (deadline && deadline < today) continue;
    calls.push({
      source: source.id,
      university: source.university,
      title: item.title.slice(0, 300),
      url: item.url,
      fingerprint: callFingerprint(item.url, source.kind === "rit" ? deadline : null),
      host: findHost(item.title, text),
      country: findCountry(`${item.title} ${text.slice(0, 1500)}`),
      publishedOn: item.publishedOn,
      deadline,
      note: item.note || null,
    });
  }
  return { read: items.length, calls };
}

// ── Writing a sync's results ─────────────────────────────────────────────────

/** A SQL string literal. Text comes from other people's websites, so nothing is trusted. */
export function sqlText(value) {
  if (value === null || value === undefined || value === "") return "NULL";
  return `'${String(value).replace(/\u0000/g, "").replace(/'/g, "''")}'`;
}

/** Fewer than this many Mundus programmes means a broken read, not a smaller catalogue. */
export const MUNDUS_MIN_PROGRAMMES = 100;

/**
 * The statements that store one sync run: new calls as drafts (a call already
 * stored, in any status, is left alone), each source's outcome, and the Mundus
 * catalogue when it was read in full.
 *
 * @param {{
 *   runAt: string,
 *   results: { source: string, read?: number, calls?: FoundCall[], error?: string | null }[],
 *   mundus?: { programmes?: { projectId: string, name: string, acronym: string | null, siteUrl: string }[], error?: string | null } | null,
 * }} run runAt is "YYYY-MM-DD HH:MM:SS" UTC, as SQLite's datetime() writes it.
 * @returns {string[]}
 */
export function syncStatements({ runAt, results, mundus = null }) {
  const at = sqlText(runAt);
  const statements = [];
  const status = (source, found, error) =>
    `INSERT INTO erasmus_sync (source, last_run_at, last_ok_at, found, last_error) VALUES (${sqlText(source)}, ${at}, ${
      error ? "NULL" : at
    }, ${Number(found) || 0}, ${sqlText(error ? String(error).slice(0, 300) : null)})
     ON CONFLICT(source) DO UPDATE SET last_run_at = excluded.last_run_at,
       last_ok_at = COALESCE(excluded.last_ok_at, erasmus_sync.last_ok_at),
       found = CASE WHEN excluded.last_error IS NULL THEN excluded.found ELSE erasmus_sync.found END,
       last_error = excluded.last_error;`;

  for (const result of results) {
    for (const call of result.calls || []) {
      statements.push(
        `INSERT OR IGNORE INTO erasmus_calls (fingerprint, source, university, title, url, host, country, published_on, deadline, note)
         VALUES (${[
           call.fingerprint,
           call.source,
           call.university,
           call.title,
           call.url,
           call.host,
           call.country,
           call.publishedOn,
           call.deadline,
           call.note,
         ]
           .map(sqlText)
           .join(", ")});`
      );
    }
    const error = result.error || (result.read === 0 ? "Faqja nuk kishte asnjë njoftim: mund të ketë ndryshuar." : null);
    statements.push(status(result.source, result.read, error));
  }

  if (mundus) {
    const programmes = mundus.programmes || [];
    const error =
      mundus.error ||
      (programmes.length < MUNDUS_MIN_PROGRAMMES ? `U lexuan vetëm ${programmes.length} programe.` : null);
    if (!error) {
      for (const p of programmes) {
        statements.push(
          `INSERT INTO erasmus_programmes (project_id, name, acronym, site_url, seen_at)
           VALUES (${[p.projectId, p.name, p.acronym, p.siteUrl].map(sqlText).join(", ")}, ${at})
           ON CONFLICT(project_id) DO UPDATE SET name = excluded.name, acronym = excluded.acronym,
             site_url = excluded.site_url, seen_at = excluded.seen_at;`
        );
      }
      // Programmes the catalogue no longer lists have ended.
      statements.push(`DELETE FROM erasmus_programmes WHERE seen_at < ${at};`);
    }
    statements.push(status("mundus", programmes.length, error));
  }
  return statements;
}
