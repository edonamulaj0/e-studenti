"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Section from "../../components/Section";
import { useLang, useT } from "../../components/Preferences";
import { PROFESSIONS, TYPES, getProfession, pick } from "../../lib/careers";
import { ProfessionCard, typeNames } from "../professions-client";

function Dots({ items }) {
  const lang = useLang();
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item[0]} className="flex gap-3 leading-relaxed text-gray-700">
          <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-burgundy-600" aria-hidden />
          {pick(item, lang)}
        </li>
      ))}
    </ul>
  );
}

/** Programmes grouped by university, in the order they arrive (already sorted). */
function groupByUniversity(programmes) {
  const groups = new Map();
  for (const p of programmes) {
    if (!groups.has(p.uni)) groups.set(p.uni, { uni: p.uni, name: p.uniName, items: [] });
    groups.get(p.uni).items.push(p);
  }
  return [...groups.values()];
}

export default function ProfessionClient({ slug, programmes }) {
  const t = useT();
  const lang = useLang();
  const profession = getProfession(slug);
  const related = PROFESSIONS.filter((p) => p.slug !== slug && p.code[0] === profession.code[0]).slice(0, 3);
  const universities = groupByUniversity(programmes);

  return (
    <div className="bg-cream-50">
      <section className="border-b border-gray-200/80 px-6 pb-14 pt-10 md:px-12 md:pb-20 md:pt-14">
        <div className="mx-auto max-w-7xl">
          <nav aria-label={t("Ku ndodhesh")} className="text-sm text-gray-500">
            <Link href="/pranimi" className="hover:text-burgundy-600 hover:underline">
              {t("Pranimi")}
            </Link>
            <span aria-hidden> / </span>
            <Link href="/profesionet" className="hover:text-burgundy-600 hover:underline">
              {t("Profesionet")}
            </Link>
          </nav>
          <p className="mt-8 text-xs font-bold uppercase tracking-widest text-burgundy-600">
            {typeNames(profession.code, lang)}
          </p>
          <h1 className="page-title mt-4">{pick(profession.name, lang)}</h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-gray-600 md:text-xl md:leading-9">
            {pick(profession.summary, lang)}
          </p>
        </div>
      </section>

      <Section>
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-3">
          <div>
            <h2 className="font-sans text-xl font-bold text-navy-900">{t("Çfarë bën")}</h2>
            <div className="mt-4">
              <Dots items={profession.tasks} />
            </div>
          </div>
          <div>
            <h2 className="font-sans text-xl font-bold text-navy-900">{t("Aftësitë që duhen")}</h2>
            <div className="mt-4">
              <Dots items={profession.skills} />
            </div>
          </div>
          <div>
            <h2 className="font-sans text-xl font-bold text-navy-900">{t("Për kë është")}</h2>
            <ul className="mt-4 space-y-4">
              {[...profession.code].map((type) => (
                <li key={type}>
                  <p className="font-semibold text-navy-900">{pick(TYPES[type].name, lang)}</p>
                  <p className="mt-1 text-sm leading-relaxed text-gray-600">{pick(TYPES[type].text, lang)}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
        {profession.note && (
          <p className="mt-12 max-w-3xl border-l-4 border-burgundy-600 pl-5 leading-relaxed text-gray-700">
            {pick(profession.note, lang)}
          </p>
        )}
      </Section>

      <Section className="bg-surface/60">
        <div className="grid gap-8 lg:grid-cols-[1fr_2fr] lg:gap-12">
          <div>
            <h2 className="font-display text-3xl font-bold leading-tight text-navy-900 md:text-4xl">
              {t("Ku studiohet në Kosovë")}
            </h2>
            <p className="mt-3 max-w-sm leading-relaxed text-gray-600">
              {programmes.length > 0
                ? t("{n} programe bachelor që të çojnë drejt këtij profesioni.", { n: programmes.length })
                : t("Nuk gjetëm një program me këtë emër. Shiko universitetet për programe të ngjashme.")}
            </p>
            <div className="mt-6 flex flex-col items-start gap-3">
              <Link href="/universitetet" className="inline-flex items-center gap-1.5 font-bold text-burgundy-600 hover:underline">
                {t("Të gjitha universitetet")}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link href="/krahaso" className="inline-flex items-center gap-1.5 font-bold text-burgundy-600 hover:underline">
                {t("Krahaso programet")}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          </div>
          {universities.length > 0 && (
            <div className="divide-y divide-gray-200 border-y border-gray-200">
              {universities.map((group) => (
                <div key={group.uni} className="py-5">
                  <Link
                    href={`/universitetet/${group.uni}`}
                    className="font-semibold text-navy-900 hover:text-burgundy-600 hover:underline"
                  >
                    {t(group.name)}
                  </Link>
                  <ul className="mt-2 space-y-1.5">
                    {group.items.map((p) => (
                      <li key={p.id} className="flex flex-col gap-0.5 text-sm sm:flex-row sm:justify-between sm:gap-6">
                        <Link href={p.href} className="text-gray-800 hover:text-burgundy-600 hover:underline">
                          {p.name}
                        </Link>
                        <span className="shrink-0 text-gray-500">
                          {[t(p.level), `${p.ects} ECTS`, p.campus].filter(Boolean).join(" · ")}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      </Section>

      {related.length > 0 && (
        <Section title="Profesione të ngjashme">
          <ul className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((p) => (
              <li key={p.slug}>
                <ProfessionCard profession={p} />
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section className="pt-0 md:pt-0">
        <div className="flex flex-col gap-6 rounded-3xl bg-ink p-8 md:flex-row md:items-center md:justify-between md:p-12">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-bold leading-tight text-white">{t("Të përshtatet?")}</h2>
            <p className="mt-3 leading-relaxed text-white/75">
              {t("Bëj testin e interesave dhe shiko sa përputhet ky profesion me atë që të pëlqen.")}
            </p>
          </div>
          <Link href="/testi" className="btn-primary shrink-0 px-6">
            {t("Bëj testin")}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </Section>
    </div>
  );
}
