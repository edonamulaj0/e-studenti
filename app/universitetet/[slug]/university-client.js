"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, ExternalLink, MapPin, Search } from "lucide-react";
import { useT } from "../../components/Preferences";
import Section from "../../components/Section";
import ContributeCallout from "../../components/ContributeCallout";
import { LEVELS, getUniversity, programmesOf, sectorLabel } from "../../lib/directory";
import { queryWords, searchProgrammes } from "../../lib/programme-search";
import { isKnownUniversity } from "../../lib/placement";
import { ambassadorsFor } from "../../lib/ambassadors";
import { hasFaculties, plainName, unitHref, unitsOf } from "../../lib/units";
import { Hero, ProgrammeList } from "../ProgrammeRow";

/** "Bachelor 9 · Master 6": how many programmes a unit has at each level. */
function levelSummary(programmes, t) {
  const counts = {};
  for (const p of programmes) counts[p.level] = (counts[p.level] || 0) + 1;
  return LEVELS.filter((l) => counts[l.key])
    .map((l) => `${t(l.label)} ${counts[l.key]}`)
    .join(" · ");
}

function UnitCard({ unit }) {
  const t = useT();
  const people = unit.kind === "faculty" ? ambassadorsFor(unit.uni, unit.code) : [];
  return (
    <Link
      href={unitHref(unit.uni, unit.slug)}
      className="group flex h-full flex-col rounded-3xl border border-gray-200 bg-surface p-6 transition-colors hover:border-burgundy-600/50 focus:outline-hidden focus-visible:ring-4 focus-visible:ring-burgundy-600/20"
    >
      <p className="text-xs font-bold uppercase tracking-widest text-gray-500">{unit.code}</p>
      <h3 className="mt-2 font-sans text-lg font-bold leading-snug text-navy-900 transition-colors group-hover:text-burgundy-600">
        {t(unit.name)}
      </h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-gray-600">{levelSummary(unit.programmes, t)}</p>
      {people.length > 0 && (
        <p className="mt-3 text-sm text-gray-600">
          {t("Ambasadori:")} <span className="font-semibold text-burgundy-600">{people.map((p) => p.name).join(", ")}</span>
        </p>
      )}
      <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-burgundy-600">
        {t("{n} programe", { n: unit.programmes.length })}
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </span>
    </Link>
  );
}

export default function UniversityClient({ slug }) {
  const t = useT();
  const university = getUniversity(slug);
  const [query, setQuery] = useState("");
  const units = useMemo(() => unitsOf(slug), [slug]);
  const faculties = hasFaculties(slug);

  // The same forgiving search as on /universitetet: typos, missing ë, English names.
  const shown = useMemo(() => {
    if (!queryWords(query).length) return units;
    const found = new Set(searchProgrammes(query, programmesOf(slug)).flatMap((g) => g.programmes));
    return units
      .map((u) => ({ ...u, programmes: u.programmes.filter((p) => found.has(p)) }))
      .filter((u) => u.programmes.length > 0);
  }, [units, query, slug]);

  if (!university) return null;
  const name = plainName(university);
  const people = ambassadorsFor(slug).filter((a) => !a.faculty);

  return (
    <div className="bg-cream-50">
      <Hero
        crumbs={[{ label: "Universitetet", href: "/universitetet" }, { label: name }]}
        kicker={sectorLabel(university.sector)}
        title={name}
      >
        <p className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-lg text-gray-600">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-5 w-5" aria-hidden />
            {university.cities.join(", ")}
          </span>
          <span>{t("{n} programe të akredituara", { n: university.programmeCount })}</span>
          <span>
            {faculties
              ? t("{n} fakultete", { n: units.length })
              : t(units.length === 1 ? "1 fushë studimi" : "{n} fusha studimi", { n: units.length })}
          </span>
        </p>
        {people.length > 0 && (
          <p className="mt-4 text-base text-gray-700">
            {t("Ambasadori ynë këtu:")}{" "}
            <Link href="/ambasadoret" className="font-semibold text-burgundy-600 hover:underline">
              {people.map((p) => p.name).join(", ")}
            </Link>
          </p>
        )}
      </Hero>

      <Section
        title={faculties ? "Fakultetet" : "Fushat e studimit"}
        text={
          faculties
            ? "Hap një fakultet për programet, departamentet, kontaktin dhe materialet e tij."
            : "Lista zyrtare e akreditimit nuk i ndan programet e këtij institucioni sipas fakulteteve, ndaj i kemi grupuar sipas fushës së studimit."
        }
      >
        {isKnownUniversity(slug) && <ContributeCallout name={name} university={slug} />}
        <ul className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {units.map((unit) => (
            <li key={unit.slug}>
              <UnitCard unit={unit} />
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Të gjitha programet" className="bg-surface/60">
        <div className="relative mb-8 max-w-xl">
          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("Kërko program…")}
            aria-label={t("Kërko program")}
            className="input-srh min-h-[48px] w-full pl-11 text-sm"
          />
        </div>
        {shown.length === 0 ? (
          <div className="surface-card p-8 text-center text-gray-600">{t("Asnjë program nuk u gjet.")}</div>
        ) : (
          <div className="space-y-12">
            {shown.map((unit) => (
              <section key={unit.slug} aria-labelledby={`unit-${unit.slug}`}>
                <h3 id={`unit-${unit.slug}`} className="mb-4 font-sans text-xl font-bold text-navy-900">
                  <Link href={unitHref(slug, unit.slug)} className="hover:text-burgundy-600 hover:underline">
                    {t(unit.name)}
                  </Link>{" "}
                  <span className="font-normal text-gray-500">({unit.programmes.length})</span>
                </h3>
                <ProgrammeList programmes={unit.programmes} />
              </section>
            ))}
          </div>
        )}
        <p className="mt-12 flex items-center gap-1.5 text-xs text-gray-600">
          <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          {t("Të dhënat vijnë nga lista e programeve të akredituara të Agjencisë së Kosovës për Akreditim.")}
        </p>
      </Section>
    </div>
  );
}
