// The programme search on /universitetet, against the real list of accredited
// programmes, for what people actually type.
import { describe, expect, it } from "vitest";
import data from "../../app/data/universities.json";
import {
  editDistance,
  queryWords,
  readQuery,
  searchProgrammes,
  suggestProgrammes,
} from "../../app/lib/programme-search.js";

const { programmes, universities } = data;
const search = (q) => searchProgrammes(q, programmes, universities);
const names = (q) => search(q).map((g) => g.name);
const universitiesFor = (q, name) =>
  [...new Set(search(q).find((g) => g.name === name)?.programmes.map((p) => p.uni) ?? [])].sort();

describe("programme search", () => {
  it("lists every university that teaches a programme", () => {
    expect(names("infermieri")[0]).toBe("Infermieri");
    expect(universitiesFor("infermieri", "Infermieri").length).toBe(4);
  });

  it("forgives missing diacritics, case, extra spaces and endings", () => {
    for (const q of ["Arkitekturë", "arkitekture", "ARKITEKTURA", "  arkitektura  "]) {
      expect(names(q)).toContain("Arkitekturë");
    }
    expect(names("psikologjia")[0]).toBe("Psikologji");
    expect(names("shkence kompjuterike")).toEqual(expect.arrayContaining(["Shkenca Kompjuterike", "Shkencë Kompjuterike"]));
  });

  it("forgives typos and words still being typed", () => {
    expect(names("infermjeri")[0]).toBe("Infermieri");
    expect(names("psikollogji")[0]).toBe("Psikologji");
    expect(names("menaxhmnet")).toContain("Menaxhment");
    expect(names("stomatlogji")).toContain("Stomatologji, Dr. Dent");
    expect(names("inferm")[0]).toBe("Infermieri");
    expect(names("arkitekturrra")).toContain("Arkitekturë");
  });

  it("does not let a near miss crowd out a real match", () => {
    expect(names("infermieri").some((n) => /interier/i.test(n))).toBe(false);
    expect(names("inferm").some((n) => /informat/i.test(n))).toBe(false);
  });

  it("finds words in any order, English names and everyday words", () => {
    expect(names("kompjuterike shkenca")).toContain("Shkenca Kompjuterike");
    expect(names("nursing")[0]).toBe("Infermieri");
    expect(names("computer science")).toContain("Shkenca Kompjuterike");
    expect(names("dentist")).toContain("Stomatologji, Dr. Dent");
    expect(names("drejtesi")).toContain("Juridik");
    expect(names("IT").length).toBeGreaterThan(5);
  });

  it("narrows by city or university", () => {
    const mitrovica = search("juridik mitrovica");
    expect(mitrovica.map((g) => g.name)).toEqual(["Juridik"]);
    expect(mitrovica[0].programmes.every((p) => p.campus === "Mitrovicë")).toBe(true);
    expect(search("juridik ubt").flatMap((g) => g.programmes).every((p) => p.uni === "kolegji-ubt")).toBe(true);
    expect(search("dizajn aab").flatMap((g) => g.programmes).every((p) => p.uni === "kolegji-aab")).toBe(true);
    expect(readQuery("psikologji peja", programmes, universities)).toMatchObject({
      nameWords: ["psikologji"],
      placeWords: ["peja"],
    });
  });

  it("finds nothing for nothing, and for a programme that is not taught there", () => {
    for (const q of ["", "   ", "a", "dhe", "e i te", "?!"]) expect(search(q)).toEqual([]);
    expect(queryWords("Programi i Infermierisë")).toEqual(["infermierise"]);
    expect(search("infermieri prizren")).toEqual([]);
    expect(search("xyzqw")).toEqual([]);
  });

  it("offers close names only when they are close", () => {
    expect(suggestProgrammes("infermieri prizren", programmes)[0]).toBe("Infermieri");
    expect(suggestProgrammes("stommatollogjji", programmes)).toContain("Stomatologji");
    expect(suggestProgrammes("kriminologji", programmes)).toEqual([]);
    expect(suggestProgrammes("zzz", programmes)).toEqual([]);
  });

  it("counts a swap of two letters as one typo", () => {
    expect(editDistance("menaxhment", "menaxhmnet")).toBe(1);
    expect(editDistance("abc", "abc")).toBe(0);
    expect(editDistance("", "abc")).toBe(3);
  });
});
