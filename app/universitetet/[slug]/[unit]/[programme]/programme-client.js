"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useT } from "../../../../components/Preferences";
import Section from "../../../../components/Section";
import ViberIcon, { VIBER_URL } from "../../../../components/ViberIcon";
import { durationLabel, formatDate, getProgramme, levelLabel } from "../../../../lib/directory";
import { getProfession } from "../../../../lib/careers";
import { getUniversity, getUnit, plainName, programmeHref, unitHref, universityHref } from "../../../../lib/units";
import { ProfessionCard } from "../../../../profesionet/professions-client";
import { CompareButtons, Hero } from "../../../ProgrammeRow";

// Universities mark courses in their own words; these are the ones we have seen.
const REQUIRED = new Set(["M", "O", "OBL", "C", "Mandatory"]);
const ELECTIVE = new Set(["E", "Z", "Elective", "zgjedhore"]);
const kindOf = (mark) => (REQUIRED.has(mark) ? "Obligative" : ELECTIVE.has(mark) ? "Zgjedhore" : "");

/** Courses as [year, semester, name, ects, mark] rows, grouped by year, then semester. */
function groupCourses(rows) {
  const years = new Map();
  for (const [year, semester, name, ects, mark] of rows) {
    const y = year ?? 0;
    if (!years.has(y)) years.set(y, new Map());
    const semesters = years.get(y);
    const s = semester ?? 0;
    if (!semesters.has(s)) semesters.set(s, []);
    semesters.get(s).push({ name, ects, kind: kindOf(mark) });
  }
  return [...years.entries()]
    .sort((a, b) => (a[0] || 99) - (b[0] || 99))
    .map(([year, semesters]) => ({
      year,
      semesters: [...semesters.entries()].sort((a, b) => a[0] - b[0]).map(([semester, items]) => ({ semester, items })),
    }));
}

function Curriculum({ curriculum }) {
  const t = useT();
  const years = groupCourses(curriculum.courses);
  const showEcts = !curriculum.namesOnly;
  return (
    <div className="space-y-12">
      {years.map(({ year, semesters }) => (
        <section key={year} aria-labelledby={`year-${year}`}>
          <h3 id={`year-${year}`} className="font-display text-2xl font-bold text-navy-900">
            {year ? t("Viti {n}", { n: year }) : t("Pa vit të caktuar")}
          </h3>
          <div className="mt-4 grid gap-8 md:grid-cols-2">
            {semesters.map(({ semester, items }) => (
              <div key={semester}>
                {semester > 0 && (
                  <p className="mb-2 text-xs font-bold uppercase tracking-widest text-gray-500">
                    {t("Semestri {n}", { n: semester })}
                  </p>
                )}
                <ul className="divide-y divide-gray-200 border-y border-gray-200">
                  {items.map((c, i) => (
                    <li key={`${c.name}-${i}`} className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
                      <span className="text-gray-800">
                        {c.name}
                        {c.kind === "Zgjedhore" && <span className="ml-2 text-xs text-gray-500">{t("zgjedhore")}</span>}
                      </span>
                      {showEcts && c.ects != null && (
                        <span className="shrink-0 tabular-nums text-gray-500">{c.ects} ECTS</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

/** One accredited programme: the facts, the courses by year where we have them, and where it leads. */
export default function ProgrammeClient({ id, unitSlug, curriculum, professions = [] }) {
  const t = useT();
  const programme = getProgramme(id);
  const university = programme ? getUniversity(programme.uni) : null;
  const unit = programme ? getUnit(programme.uni, unitSlug) : null;
  if (!programme || !university || !unit) return null;

  const uniName = plainName(university);
  const siblings = unit.programmes.filter((p) => p.id !== id);
  const facts = [
    ["Niveli", t(levelLabel(programme.level))],
    ["Kohëzgjatja", `${durationLabel(programme.ects, t)} · ${programme.ects} ECTS`],
    ["Kuota", programme.quota ? t("{n} studentë", { n: programme.quota }) : "—"],
    ["Kampusi", programme.campus || "—"],
    ["Akreditimi vlen deri më", formatDate(programme.until, t)],
  ];

  return (
    <div className="bg-cream-50">
      <Hero
        crumbs={[
          { label: "Universitetet", href: "/universitetet" },
          { label: university.short || uniName, href: universityHref(university.slug) },
          { label: unit.name, href: unitHref(university.slug, unit.slug) },
          { label: programme.name },
        ]}
        kicker={`${programme.degree} · ${uniName}`}
        title={programme.name}
      >
        {programme.nameEn && programme.nameEn !== programme.name && (
          <p className="mt-3 text-lg text-gray-500">{programme.nameEn}</p>
        )}
        <dl className="mt-8 grid max-w-5xl grid-cols-2 gap-x-8 gap-y-5 sm:grid-cols-3 lg:grid-cols-5">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs font-bold uppercase tracking-widest text-gray-500">{t(label)}</dt>
              <dd className="mt-1 font-semibold text-navy-900">{value}</dd>
            </div>
          ))}
        </dl>
        {programme.note && <p className="mt-5 max-w-3xl text-sm text-gray-600">{t(programme.note)}</p>}
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <CompareButtons programme={programme} />
          <Link
            href={`/materialet?university=${encodeURIComponent(university.slug)}&faculty=${unit.code}`}
            className="btn-outline min-h-[40px] px-4 py-2 text-sm"
          >
            {t("Materialet")}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </Hero>

      <Section title="Plani mësimor">
        {curriculum ? (
          <>
            <Curriculum curriculum={curriculum} />
            <p className="mt-10 text-xs text-gray-600">
              {t("Sipas faqes së institucionit. Lëndët mund të kenë ndryshuar që atëherë.")}{" "}
              <a href={curriculum.source} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-burgundy-600 hover:underline">
                {t("Burimi")}
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
              </a>
            </p>
          </>
        ) : (
          <div className="flex flex-col gap-6 rounded-3xl border border-dashed border-gray-300 p-8 md:flex-row md:items-center md:justify-between">
            <p className="max-w-2xl leading-relaxed text-gray-600">
              {t("Nuk e kemi ende planin mësimor të këtij programi. Nëse studion këtu, na dërgo listën e lëndëve në Viber dhe e shtojmë.")}
            </p>
            <a href={VIBER_URL} target="_blank" rel="noopener noreferrer" className="btn-viber shrink-0 px-6">
              <ViberIcon className="h-5 w-5" />
              {t("Na shkruaj në Viber")}
            </a>
          </div>
        )}
      </Section>

      {professions.length > 0 && (
        <Section title="Ku të çon ky program" className="bg-surface/60">
          <ul className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {professions.map((s) => (
              <li key={s}>
                <ProfessionCard profession={getProfession(s)} />
              </li>
            ))}
          </ul>
        </Section>
      )}

      {siblings.length > 0 && (
        <Section title="Programe të tjera këtu">
          <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
            {siblings.map((p) => (
              <li key={p.id} className="border-t border-gray-200">
                <Link href={programmeHref(p)} className="group flex items-center justify-between gap-3 py-4 hover:text-burgundy-600">
                  <span>
                    <span className="block font-semibold text-navy-900 group-hover:text-burgundy-600">{p.name}</span>
                    <span className="block text-sm text-gray-500">
                      {[t(levelLabel(p.level)), `${p.ects} ECTS`, p.campus].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-gray-400 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  );
}
