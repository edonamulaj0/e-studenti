"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Section from "../components/Section";
import { useLang, useT } from "../components/Preferences";
import { PROFESSIONS, TYPES, TYPE_ORDER, pick } from "../lib/careers";

/** "Hulumtues · Social": a profession's interest types, in its own order. */
export function typeNames(code, lang) {
  return [...code].map((type) => pick(TYPES[type].name, lang)).join(" · ");
}

export function ProfessionCard({ profession }) {
  const lang = useLang();
  return (
    <Link
      href={`/profesionet/${profession.slug}`}
      className="group flex h-full flex-col rounded-2xl border border-gray-200 bg-surface p-5 transition-colors hover:border-burgundy-600/50 md:p-6"
    >
      <span className="text-xs font-bold uppercase tracking-wider text-gray-500">{typeNames(profession.code, lang)}</span>
      <span className="mt-2 flex items-center justify-between gap-3 font-sans text-lg font-bold text-navy-900 group-hover:text-burgundy-600">
        {pick(profession.name, lang)}
        <ArrowRight className="h-4 w-4 shrink-0 text-gray-400 transition-transform group-hover:translate-x-0.5 group-hover:text-burgundy-600" aria-hidden />
      </span>
      <span className="mt-1.5 text-sm leading-relaxed text-gray-600">{pick(profession.summary, lang)}</span>
    </Link>
  );
}

export default function ProfessionsClient() {
  const t = useT();
  const lang = useLang();
  const [type, setType] = useState("");

  // ?lloji=I opens the list already narrowed, e.g. from the test's results.
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("lloji");
    if (requested && TYPES[requested]) setType(requested);
  }, []);

  const choose = (next) => {
    setType(next);
    window.history.replaceState(null, "", next ? `?lloji=${next}` : window.location.pathname);
  };

  const shown = type
    ? PROFESSIONS.filter((p) => p.code.includes(type)).sort((a, b) => a.code.indexOf(type) - b.code.indexOf(type))
    : PROFESSIONS;

  return (
    <div className="bg-cream-50">
      <section className="border-b border-gray-200/80 px-6 pb-14 pt-14 md:px-12 md:pb-20 md:pt-20">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[2fr_1fr] lg:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-burgundy-600">{t("Pranimi")}</p>
            <h1 className="page-title mt-4">{t("Profesionet")}</h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-gray-600 md:text-xl md:leading-9">
              {t(
                "Çfarë bën dikush gjatë ditës në këtë punë, çfarë aftësish duhen, dhe cilat programe në Kosovë të çojnë aty."
              )}
            </p>
          </div>
          <div className="rounded-3xl border border-gray-200 bg-surface p-6">
            <p className="font-sans text-lg font-bold text-navy-900">{t("Nuk e di nga t'ia nisësh?")}</p>
            <p className="mt-1.5 text-sm leading-relaxed text-gray-600">
              {t("Testi i interesave të tregon cilat profesione të përshtaten, në rreth 5 minuta.")}
            </p>
            <Link href="/testi" className="btn-primary mt-4 px-5">
              {t("Bëj testin")}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </div>
      </section>

      <Section>
        <div role="group" aria-label={t("Lloji i interesit")} className="mb-8 flex flex-wrap gap-2">
          {[["", t("Të gjitha")], ...TYPE_ORDER.map((key) => [key, pick(TYPES[key].name, lang)])].map(([key, label]) => (
            <button
              key={key || "all"}
              type="button"
              aria-pressed={type === key}
              onClick={() => choose(key)}
              className={`inline-flex min-h-[44px] items-center rounded-xl border px-4 text-sm font-semibold transition-colors ${
                type === key
                  ? "border-burgundy-600/40 bg-burgundy-50 text-burgundy-600"
                  : "border-gray-200 bg-surface text-navy-900 hover:border-gray-300"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {type && <p className="mb-8 max-w-2xl leading-relaxed text-gray-600">{pick(TYPES[type].text, lang)}</p>}
        <ul className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((profession) => (
            <li key={profession.slug}>
              <ProfessionCard profession={profession} />
            </li>
          ))}
        </ul>
        <p className="mt-10 text-sm leading-relaxed text-gray-500">
          {t("Mungon një profesion? Na e thuaj në Viber dhe e shtojmë.")}
        </p>
      </Section>
    </div>
  );
}
