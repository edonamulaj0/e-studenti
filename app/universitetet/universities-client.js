"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useT } from "../components/Preferences";
import { ArrowRight, Building2, GraduationCap, MapPin, Search, X } from "lucide-react";
import {
  compareText,
  durationLabel,
  getUniversity,
  levelCounts,
  levelLabel,
  levelRank,
  programmes,
  sectorLabel,
  SOURCE,
  universities,
} from "../lib/directory";
import { foldWords, queryWords, readQuery, searchProgrammes, suggestProgrammes } from "../lib/programme-search";
import { useSearchParam } from "../lib/use-client";
import { plainName, programmeHref } from "../lib/units";
import { LEVEL_TONE } from "./ProgrammeRow";

const FILTERS = [
  { key: "", label: "Të gjitha" },
  { key: "public", label: "Publike" },
  { key: "private", label: "Private" },
];

const SECTOR_TONE = {
  public: "bg-info-blue/10 text-info-text",
  private: "bg-burgundy-50 text-burgundy-600",
  other: "bg-navy-100 text-navy-800",
};

const GROUPS_PER_PAGE = 12;

const inSector = (filter) => (university) =>
  !filter || university.sector === filter || (filter === "private" && university.sector === "other");

/** One programme name and every university that teaches it. */
function ProgrammeGroup({ group }) {
  const t = useT();
  const rows = [...group.programmes].sort(
    (a, b) =>
      levelRank(a.level) - levelRank(b.level) ||
      compareText(plainName(getUniversity(a.uni)), plainName(getUniversity(b.uni)))
  );
  const count = new Set(rows.map((p) => p.uni)).size;
  const english = rows.find((p) => p.nameEn && p.nameEn !== p.name)?.nameEn;
  return (
    <li className="surface-card overflow-hidden">
      <div className="border-b border-gray-100 px-5 py-4">
        <h2 className="font-sans text-lg font-bold leading-snug text-navy-900">{group.name}</h2>
        <p className="mt-0.5 text-sm text-gray-600">
          {english && <span className="italic">{english} · </span>}
          {count === 1 ? t("Ofrohet në 1 universitet") : t("Ofrohet në {n} universitete", { n: count })}
        </p>
      </div>
      <ul className="divide-y divide-gray-100">
        {rows.map((p) => (
          <li key={p.id}>
            <Link
              href={programmeHref(p)}
              className="group flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 transition-colors hover:bg-cream-50"
            >
              <span className="min-w-0 flex-1 basis-56">
                <span className="block font-semibold text-navy-900 group-hover:text-burgundy-600">
                  {plainName(getUniversity(p.uni))}
                </span>
                <span className="block text-sm text-gray-600">
                  {[p.campus, durationLabel(p.ects, t), p.quota ? t("{n} studentë", { n: p.quota }) : null]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </span>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${LEVEL_TONE[p.level] || "bg-navy-100 text-navy-800"}`}>
                {t(levelLabel(p.level))}
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-gray-400 group-hover:text-burgundy-600" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </li>
  );
}

/** Search results: programmes by name, with the universities that teach each one. */
function ProgrammeResults({ query, filter, onSuggest }) {
  const t = useT();
  const [limit, setLimit] = useState({ query, count: GROUPS_PER_PAGE });
  const shownCount = limit.query === query ? limit.count : GROUPS_PER_PAGE;

  const result = useMemo(() => {
    const pool = programmes.filter((p) => inSector(filter)(getUniversity(p.uni)));
    const groups = searchProgrammes(query, pool, universities);
    if (groups.length) return { groups };
    // Taught, but not where they asked: show where it is.
    const { nameWords, placeWords } = readQuery(query, pool, universities);
    if (placeWords.length && nameWords.length) {
      const elsewhere = searchProgrammes(nameWords.join(" "), pool, universities);
      // Quote the place as they typed it ("Pejë"), not as it was matched ("peje").
      const typedPlace = query
        .trim()
        .split(/\s+/)
        .filter((w) => placeWords.includes(foldWords(w)))
        .join(" ");
      if (elsewhere.length) return { groups: elsewhere, notHere: typedPlace || placeWords.join(" ") };
    }
    return { groups: [], suggestions: suggestProgrammes(query, pool) };
  }, [query, filter]);

  const { groups } = result;
  const universityCount = new Set(groups.flatMap((g) => g.programmes.map((p) => p.uni))).size;

  if (!groups.length) {
    return (
      <div className="surface-card mx-auto max-w-xl p-8 text-center">
        <Search className="mx-auto mb-3 h-10 w-10 text-gray-400" aria-hidden />
        <p className="font-semibold text-navy-900">{t("Asnjë program nuk u gjet për «{q}».", { q: query.trim() })}</p>
        {result.suggestions?.length > 0 ? (
          <div className="mt-4">
            <p className="text-sm text-gray-600">{t("Mos keni parasysh:")}</p>
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              {result.suggestions.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => onSuggest(name)}
                  className="rounded-full bg-surface px-3 py-1.5 text-sm font-semibold text-burgundy-600 ring-1 ring-gray-200 hover:ring-burgundy-600"
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <p className="mt-2 text-sm text-gray-600">
            {t("Provoni një fjalë tjetër, ose emrin në anglisht. Një program që nuk është këtu nuk është i akredituar në Kosovë.")}
          </p>
        )}
      </div>
    );
  }

  return (
    <>
      {result.notHere ? (
        <p role="status" className="mb-5 rounded-2xl border border-warning-amber/40 bg-warning-amber/10 p-4 text-sm font-semibold text-warning-text">
          {t("Nuk ofrohet në «{place}». Ja ku ofrohet:", { place: result.notHere })}
        </p>
      ) : (
        <p role="status" className="mb-5 text-sm font-semibold text-gray-600">
          {t("{programmes} në {universities}", {
            programmes: groups.length === 1 ? t("1 program") : t("{n} programe", { n: groups.length }),
            universities: universityCount === 1 ? t("1 universitet") : t("{n} universitete", { n: universityCount }),
          })}
        </p>
      )}
      <ul className="grid gap-4 lg:grid-cols-2">
        {groups.slice(0, shownCount).map((group) => (
          <ProgrammeGroup key={group.key} group={group} />
        ))}
      </ul>
      {groups.length > shownCount && (
        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => setLimit({ query, count: shownCount + GROUPS_PER_PAGE })}
            className="btn-outline"
          >
            {t("Shfaq më shumë ({n})", { n: groups.length - shownCount })}
          </button>
        </div>
      )}
    </>
  );
}

export default function UniversitiesClient() {
  const t = useT();
  const [filter, setFilter] = useState("");
  // ?kerko=infermieri opens the page with that search, so a search can be shared.
  const requested = useSearchParam("kerko");
  const [typed, setTyped] = useState(null);
  const query = typed ?? requested ?? "";
  const searching = queryWords(query).length > 0;
  const shown = universities.filter(inSector(filter));

  const search = (next) => {
    setTyped(next);
    const words = next.trim();
    window.history.replaceState(null, "", words ? `?kerko=${encodeURIComponent(words)}` : window.location.pathname);
  };

  return (
    <div className="page-shell">
      <div className="section-shell">
        <header className="mb-6 max-w-3xl">
          <h1 className="page-title mb-2 text-3xl! leading-9! md:text-4xl! md:leading-10!">{t("Universitetet")}</h1>
          <p className="page-subtitle text-base! leading-6!">
            {t(
              "Universitetet dhe kolegjet me programe të akredituara në Kosovë. Hapni një institucion për të parë programet e tij, ose krahasoni dy programe."
            )}
          </p>
        </header>

        <div role="search" className="mb-5 max-w-2xl">
          <label htmlFor="programme-search" className="mb-2 block text-sm font-semibold text-navy-900">
            {t("Ku mund ta studioj?")}
          </label>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500" aria-hidden />
            <input
              id="programme-search"
              type="search"
              value={query}
              onChange={(e) => search(e.target.value)}
              placeholder={t("Kërko programin: infermieri, juridik, shkenca kompjuterike…")}
              autoComplete="off"
              spellCheck={false}
              className="input-srh pl-12 pr-12 [&::-webkit-search-cancel-button]:appearance-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => search("")}
                aria-label={t("Pastro kërkimin")}
                className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 hover:text-navy-900"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            )}
          </div>
          <p className="mt-2 text-xs text-gray-600">
            {t("Mund të shtoni edhe qytetin ose universitetin, p.sh. «juridik prizren» ose «dizajn aab».")}
          </p>
        </div>

        <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label={t("Lloji i institucionit")}>
          {FILTERS.map((f) => (
            <button
              key={f.key || "all"}
              type="button"
              aria-pressed={filter === f.key}
              onClick={() => setFilter(f.key)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                filter === f.key
                  ? "bg-ink text-white"
                  : "bg-surface text-navy-800 ring-1 ring-gray-200 hover:ring-burgundy-600"
              }`}
            >
              {t(f.label)}
            </button>
          ))}
        </div>

        {searching ? (
          <ProgrammeResults query={query} filter={filter} onSuggest={search} />
        ) : (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map((u) => (
              <li key={u.slug}>
                <Link
                  href={`/universitetet/${u.slug}`}
                  className="surface-card group flex h-full flex-col gap-3 p-5 hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy-100 text-navy-800">
                      <GraduationCap className="h-5 w-5" aria-hidden />
                    </span>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${SECTOR_TONE[u.sector]}`}>
                      {t(sectorLabel(u.sector))}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold leading-snug text-navy-900 group-hover:text-burgundy-600">
                    {u.name.replace(/"/g, "")}
                  </h2>
                  <p className="flex items-center gap-1.5 text-sm text-gray-600">
                    <MapPin className="h-4 w-4 shrink-0" aria-hidden />
                    {u.cities.join(", ")}
                  </p>
                  {u.units.length > 0 && (
                    <p className="flex items-center gap-1.5 text-sm text-gray-600">
                      <Building2 className="h-4 w-4 shrink-0" aria-hidden />
                      {t("{n} fakultete", { n: u.units.length })}
                    </p>
                  )}
                  <div className="mt-auto border-t border-gray-100 pt-3">
                    <p className="text-sm font-semibold text-navy-900">{t("{n} programe", { n: u.programmeCount })}</p>
                    <p className="mt-0.5 text-xs text-gray-600">
                      {levelCounts(u.slug)
                        .map((l) => `${t(l.label)} ${l.count}`)
                        .join(" · ")}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-8 text-xs text-gray-600">
          {t("Burimi: {source}. Një program që nuk është në këtë listë nuk është i vlefshëm në Kosovë.", {
            source: SOURCE,
          })}
        </p>
      </div>
    </div>
  );
}
