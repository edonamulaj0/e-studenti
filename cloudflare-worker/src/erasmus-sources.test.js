// The Erasmus readers, run against trimmed copies of the real pages (saved
// December 2026) so a change in how a reader works shows up here, not as an
// empty list in production.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ERASMUS_SOURCES,
  collectSource,
  findCountry,
  findDate,
  findDeadline,
  findHost,
  isAboutMobility,
  looksLikeStudentCall,
  mainText,
  parseAabCalls,
  parseMundusPage,
  parseRitHost,
  parseRitListing,
} from "../../shared/erasmus.mjs";
import { UNIVERSITY_SLUGS } from "../../shared/universities.mjs";

const fixture = (name) => readFileSync(new URL(`./fixtures/erasmus/${name}`, import.meta.url), "utf8");
const source = (id) => ERASMUS_SOURCES.find((s) => s.id === id);

/** Serves the saved pages; any other address fails like an unreachable page. */
function savedPages(extra = {}) {
  const pages = {
    [source("umib").url]: "umib-feed.xml",
    [source("ushaf").url]: "ushaf-feed.xml",
    [source("universum").url]: "universum-news.html",
    [source("aab").url]: "aab-calls.html",
    [source("prizren").url]: "prizren-posts.json",
    [source("rit").url]: "rit-outgoing.html",
    "https://universum-ks.org/en/news/thirrje-per-aplikim-erasmus-university-of-vechta-gjermani-pranvere-2027":
      "universum-post.html",
    "https://uni-prizren.com/lajmengjarje/call-for-application-at-the-dunarea-de-jos-university-of-galati-romania/":
      "prizren-post.html",
    ...extra,
  };
  const requested = [];
  const fetchText = async (url) => {
    requested.push(url);
    if (pages[url]) return fixture(pages[url]);
    if (/rit\.edu\/kosovo\/node\/\d+$/.test(url)) return fixture("rit-host.html");
    throw new Error(`offline: ${url}`);
  };
  return { fetchText, requested };
}

describe("the source list", () => {
  it("names only universities the site knows, each once", () => {
    for (const s of ERASMUS_SOURCES) expect(UNIVERSITY_SLUGS).toContain(s.university);
    expect(new Set(ERASMUS_SOURCES.map((s) => s.id)).size).toBe(ERASMUS_SOURCES.length);
    expect(new Set(ERASMUS_SOURCES.map((s) => s.university)).size).toBe(ERASMUS_SOURCES.length);
  });
});

describe("dates and deadlines", () => {
  it("reads the ways the sources write dates", () => {
    expect(findDate("Tue, 17 Nov 2026 10:00:00 +0000")?.date).toBe("2026-11-17");
    expect(findDate("Nov 23, 2026")?.date).toBe("2026-11-23");
    expect(findDate("18 Nën 2026")?.date).toBe("2026-11-18");
    expect(findDate("26/10/2026")?.date).toBe("2026-10-26");
    expect(findDate("12.03.2026")?.date).toBe("2026-03-12");
    expect(findDate("2026-12-04T20:36:23")?.date).toBe("2026-12-04");
    expect(findDate("31.02.2026")).toBeNull();
    expect(findDate("2 kuota për 4 vende")).toBeNull();
  });

  it("finds the deadline after the words that announce it", () => {
    expect(findDeadline("SHTYHET AFATI PËR APLIKIM PËR MOBILITET STUDENTOR ERASMUS+ DERI MË 17 NËNTOR 2026", "2026-10-26")).toBe(
      "2026-11-17"
    );
    expect(findDeadline("Deadline for application: September 20, 2026, 8 p.m.")).toBe("2026-09-20");
    expect(findDeadline("Application deadline: 6 December 2026.")).toBe("2026-12-06");
    expect(findDeadline("Periudha: 15.02.2027 – 11.06.2027. Granti mujor: 800 euro.")).toBeNull();
  });

  it("gives a deadline without a year the year of publication, or the next one", () => {
    expect(findDeadline("Afati i aplikimit: 14 Nëntor", "2026-10-26")).toBe("2026-11-14");
    expect(findDeadline("Afati i aplikimit: 10 janar", "2026-12-01")).toBe("2027-01-10");
  });
});

describe("what a call is about", () => {
  it("keeps student calls and leaves out news, results and staff calls", () => {
    for (const title of [
      "SHTYHET AFATI PËR APLIKIM PËR MOBILITET STUDENTOR ERASMUS+ DERI MË 17 NËNTOR 2026",
      "Mobilitet studentor Erasmus+ në Eskişehir Technical University, Turqi – Semestri pranveror 2027",
      "Erasmus+ semester scholarship call: University of Vechta, Germany – spring 2027",
      "Call for Application at the Dunarea de Jos University of Galati, Romania",
      "Thirrje e hapur për mobilitet studentor në kuadër të programit Erasmus+ KA171.",
    ]) {
      expect(looksLikeStudentCall(title), title).toBe(true);
    }
    for (const title of [
      "THIRRJE PËR APLIKIM PËR MOBILITET TË STAFIT AKADEMIK NË KUADËR TË PROGRAMIT ERASMUS+",
      "Selected students for Erasmus+ mobility – Spring 2027",
      "Open call for Erasmus+ staff training mobility – University of Granada, Spain",
      "Sesioni informues i Erasmus+ në UIBM për studentët dhe stafin",
      "Dy studente të FIMK-ut po realizojnë mobilitetin Erasmus+ në Universitetin e Bingölit",
    ]) {
      expect(looksLikeStudentCall(title), title).toBe(false);
    }
  });

  it("needs Erasmus or mobility in the title or the text", () => {
    expect(isAboutMobility("Konkurs për ndarjen e bursave universitare")).toBe(false);
    expect(isAboutMobility("Call for Application at Galati", "Within the framework of the Erasmus+ KA171 project")).toBe(true);
  });

  it("names the partner university and its country", () => {
    expect(findHost("x", "Universiteti pritës: Uşak University, Turqi Programi: Erasmus+")).toBe("Uşak University");
    expect(findHost("x", "mobiliteti studimor në universitetin partner Cankiri Karatekin për semestrin pranveror")).toBe(
      "Cankiri Karatekin"
    );
    expect(findHost("Call for Application at the Dunarea de Jos University of Galati, Romania")).toBe(
      "Dunarea de Jos University of Galati"
    );
    expect(findHost("THIRRJE ... ERASMUS+ University of Education Salzburg Stefan Zweig, Austri")).toBe(
      "University of Education Salzburg Stefan Zweig"
    );
    expect(
      findHost(
        "THIRRJE ... ERASMUS+ University of Education Salzburg Stefan Zweig, Austri",
        "të ndjekin studimet për një semestër në institucionin partner dhe të përfitojnë përvojë akademike"
      )
    ).toBe("University of Education Salzburg Stefan Zweig");
    // The student's own college is named in the text too, but is not the host.
    expect(findHost("Erasmus+ call", "Universum International College (UNI), powered by Arizona State University")).toBeNull();
    expect(findCountry("Mobilitet në Eskişehir Technical University, Turqi")).toBe("Turqi");
    expect(findCountry("University of Vechta, Germany – spring 2027")).toBe("Gjermani");
    expect(findCountry("Galati, Romania")).toBe("Rumani");
    expect(findCountry("Cankiri Karatekin")).toBeNull();
  });

  it("reads an article without its menus", () => {
    const text = mainText(fixture("universum-post.html"));
    expect(text).toContain("Host university: University of Vechta, Germany");
    expect(text).not.toContain("News Menu");
  });
});

describe("each source", () => {
  const today = "2026-11-10";

  it("Mitrovica: student calls from the Erasmus feed, with deadline, host and country", async () => {
    const calls = (await collectSource(source("umib"), savedPages().fetchText, { today })).calls;
    expect(calls).toEqual([
      expect.objectContaining({
        university: "universiteti-isa-boletini-mitrovice",
        url: "https://umib.net/thirrje-per-aplikim-per-mobilitet-studentor-erasmus/",
        publishedOn: "2026-10-26",
        deadline: "2026-11-17",
        host: "Uşak University",
        country: "Turqi",
      }),
      expect.objectContaining({ host: "Eskişehir Technical University", country: "Turqi", publishedOn: "2026-10-16" }),
    ]);
  });

  it("Ferizaj: only the Erasmus call out of the whole news feed", async () => {
    const calls = (await collectSource(source("ushaf"), savedPages().fetchText, { today })).calls;
    expect(calls).toEqual([
      expect.objectContaining({
        title: "Thirrje e hapur për mobilitet studentor në kuadër të programit Erasmus+ KA171.",
        host: "Cankiri Karatekin",
        publishedOn: "2026-11-27",
      }),
    ]);
  });

  it("Universum: scholarship calls, with the deadline from the call's own page", async () => {
    const { fetchText } = savedPages();
    const calls = (await collectSource(source("universum"), fetchText, { today })).calls;
    expect(calls.map((c) => c.title)).not.toContain("Selected students for Erasmus+ mobility – Spring 2027");
    expect(calls.every((c) => c.title.startsWith("Erasmus+ semester scholarship call"))).toBe(true);
    expect(calls[0]).toEqual(
      expect.objectContaining({ host: "University of Vechta", country: "Gjermani", deadline: "2026-12-06", publishedOn: "2026-11-23" })
    );
  });

  it("does not open the pages of calls it already has", async () => {
    const { fetchText, requested } = savedPages();
    const vechta = "https://universum-ks.org/en/news/thirrje-per-aplikim-erasmus-university-of-vechta-gjermani-pranvere-2027";
    await collectSource(source("universum"), fetchText, { today, known: new Set([vechta]) });
    expect(requested).not.toContain(vechta);
  });

  it("AAB: each call on the one page gets its own address and date", () => {
    const items = parseAabCalls(fixture("aab-calls.html"), source("aab").url);
    expect(items[0]).toEqual(
      expect.objectContaining({
        title: "Call for Student Exchange – Autumn Semester 2026",
        publishedOn: "2026-03-12",
        url: expect.stringMatching(/^https:\/\/aab-edu\.net\/\?p=83256#call-for-student-exchange/),
      })
    );
    expect(findDeadline(items[0].text, items[0].publishedOn)).toBe("2026-03-25");
    expect(new Set(items.map((i) => i.url)).size).toBe(items.length);
    const older = parseAabCalls(
      '<div class="accordion__title">THE CALL FOR STUDENT APPLICATIONS AT HOCHSCHULE BONN-RHEIN-SIEG IN GERMANY IS OPEN - October 2, 2024</div>',
      source("aab").url
    );
    expect(older[0]).toEqual(
      expect.objectContaining({ title: "THE CALL FOR STUDENT APPLICATIONS AT HOCHSCHULE BONN-RHEIN-SIEG IN GERMANY IS OPEN", publishedOn: "2024-10-02" })
    );
  });

  it("AAB: calls whose deadline has passed are not drafted", async () => {
    expect((await collectSource(source("aab"), savedPages().fetchText, { today, maxAgeDays: 400 })).calls).toEqual([]);
    expect((await collectSource(source("aab"), savedPages().fetchText, { today: "2026-03-13" })).calls.length).toBeGreaterThan(0);
  });

  it("Prizren: a call whose title does not say Erasmus is confirmed from its page", async () => {
    const calls = (await collectSource(source("prizren"), savedPages().fetchText, { today })).calls;
    expect(calls).toEqual([
      expect.objectContaining({
        title: "Call for Application at the Dunarea de Jos University of Galati, Romania",
        publishedOn: "2026-11-18",
        deadline: "2026-11-27",
        host: "Dunarea de Jos University of Galati",
        country: "Rumani",
      }),
    ]);
  });

  it("Prizren: without its page the same call is skipped rather than guessed", async () => {
    const { fetchText } = savedPages({
      "https://uni-prizren.com/lajmengjarje/call-for-application-at-the-dunarea-de-jos-university-of-galati-romania/": undefined,
    });
    expect((await collectSource(source("prizren"), fetchText, { today })).calls).toEqual([]);
  });

  it("RIT: one call per partner page, keyed by its deadline so a reopened call is new", async () => {
    expect(parseRitListing(fixture("rit-outgoing.html"), source("rit").url)).toHaveLength(6);
    const withFooter = `${fixture("rit-outgoing.html")}<p class="h3">Contact</p><a href="/kosovo/contact">Contact</a><a href="/kosovo/about">About</a>`;
    expect(parseRitListing(withFooter, source("rit").url)).toHaveLength(6);
    const host = parseRitHost(fixture("rit-host.html"), "https://www.rit.edu/kosovo/node/359498");
    expect(host.title).toBe("Erasmus+: Linnaeus University (Spring semester of the Academic Year 2026/27)");
    expect(host.note).toBe("Vende: 2 students (CIT Program)");
    const open = (await collectSource(source("rit"), savedPages().fetchText, { today: "2026-09-01" })).calls;
    expect(open).toHaveLength(6);
    expect(open[0].deadline).toBe("2026-09-20");
    expect(open[0].fingerprint).toBe(`${open[0].url}|2026-09-20`);
    expect((await collectSource(source("rit"), savedPages().fetchText, { today })).calls).toEqual([]);
  });

  it("keeps addresses free of the tracking parameters feeds add", async () => {
    const calls = (await collectSource(source("umib"), savedPages().fetchText, { today })).calls;
    expect(calls.every((c) => !c.url.includes("utm_") && c.fingerprint === c.url)).toBe(true);
  });

  it("drops calls older than the age limit", async () => {
    expect((await collectSource(source("umib"), savedPages().fetchText, { today: "2027-06-01" })).calls).toEqual([]);
  });

  it("says how many items the listing had, so a changed site is noticed", async () => {
    expect((await collectSource(source("ushaf"), savedPages().fetchText, { today })).read).toBe(9);
    const { fetchText } = savedPages({ [source("ushaf").url]: "aab-calls.html" });
    expect(await collectSource(source("ushaf"), fetchText, { today })).toEqual({ read: 0, calls: [] });
  });

  it("fails loudly when the listing itself cannot be read", async () => {
    const fetchText = async () => {
      throw new Error("403");
    };
    await expect(collectSource(source("umib"), fetchText, { today })).rejects.toThrow("403");
  });
});

describe("the Erasmus Mundus catalogue", () => {
  it("reads each programme and the number of pages", () => {
    const { programmes, lastPage } = parseMundusPage(fixture("mundus-page.html"));
    expect(programmes).toHaveLength(20);
    expect(lastPage).toBe(9);
    expect(programmes[0]).toEqual({
      projectId: "101325621",
      name: "European Master's in Sexology",
      acronym: "EMSEX",
      siteUrl: "https://www.emsex.eu/",
    });
    expect(new Set(programmes.map((p) => p.projectId)).size).toBe(20);
  });
});
