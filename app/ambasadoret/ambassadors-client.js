"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import Section from "../components/Section";
import ViberIcon, { VIBER_URL } from "../components/ViberIcon";
import { useT } from "../components/Preferences";
import { AMBASSADORS } from "../lib/ambassadors";
import { getUniversity } from "../lib/directory";
import { DEFAULT_UNIVERSITY, FACULTIES } from "../lib/material-options";
import { plainName, unitHref, universityHref } from "../lib/units";

const DUTIES = [
  {
    title: "Sjell materialet",
    text: "Mbledh shënimet, ushtrimet dhe provimet e viteve të kaluara nga fakulteti yt dhe i ngarkon, ose i ndihmon shokët t'i ngarkojnë.",
  },
  {
    title: "I kontrollon",
    text: "Shikon materialet e reja të lëndëve që i njeh: a janë te lënda e duhur, a janë të plota, a janë të lexueshme.",
  },
  {
    title: "Na mban në dijeni",
    text: "Na tregon kur ndryshon diçka në fakultet: afatet, oraret, konkurset, dhe ndihmon kur dikush pyet në Viber.",
  },
];

const GAINS = [
  "Emri yt shfaqet në këtë faqe dhe në faqen e fakultetit tënd.",
  "Përvojë e vërtetë në një projekt studentor, që mund ta shkruash në CV.",
  "Bëhesh pjesë e ekipit që vendos çfarë shtohet më pas në faqe.",
];

/** A card that opens the ambassador's LinkedIn in a new tab when they have one, otherwise `href`. */
function CardLink({ person, href, className, children }) {
  if (person?.linkedin) {
    return (
      <a
        href={person.linkedin}
        target="_blank"
        rel="noopener noreferrer"
        className={`group relative pr-20 ${className}`}
      >
        {children}
        <span className="absolute right-3 top-3 inline-flex items-center gap-0.5 text-xs font-bold text-gray-500 transition-colors group-hover:text-burgundy-600">
          LinkedIn
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
        </span>
      </a>
    );
  }
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

function ViberButton({ label }) {
  const t = useT();
  return (
    <a href={VIBER_URL} target="_blank" rel="noopener noreferrer" className="btn-viber shrink-0 px-6">
      <ViberIcon className="h-5 w-5" />
      {t(label)}
      <ArrowUpRight className="h-4 w-4" aria-hidden />
    </a>
  );
}

export default function AmbassadorsClient() {
  const t = useT();
  const atUp = AMBASSADORS.filter((a) => a.university === DEFAULT_UNIVERSITY && a.faculty);
  const byFaculty = new Map(atUp.map((a) => [a.faculty, a]));
  const elsewhere = AMBASSADORS.filter((a) => a.university !== DEFAULT_UNIVERSITY);
  const who = (person) => [person.name, person.year && t(person.year)].filter(Boolean).join(" · ");

  return (
    <div className="bg-cream-50">
      <section className="border-b border-gray-200/80 px-6 pb-16 pt-14 md:px-12 md:pb-24 md:pt-20">
        <div className="mx-auto max-w-7xl">
          <p className="text-xs font-bold uppercase tracking-widest text-burgundy-600">{t("Komuniteti")}</p>
          <h1 className="page-title mt-4">{t("Ambasadorët")}</h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-gray-600 md:text-xl md:leading-9">
            {t(
              "Në çdo fakultet dhe universitet, një student që e njeh nga brenda. Ambasadorët sjellin materialet, i kontrollojnë dhe na tregojnë çfarë ndryshon, që faqja të jetë e saktë për të gjithë."
            )}
          </p>
          <div className="mt-8">
            <ViberButton label="Bëhu ambasador: na shkruaj në Viber" />
          </div>
        </div>
      </section>

      <Section title="Çfarë bën një ambasador">
        <ol className="grid gap-6 md:grid-cols-3">
          {DUTIES.map((duty, i) => (
            <li key={duty.title} className="border-t-2 border-navy-900 pt-6">
              <p className="font-display text-4xl font-bold tabular-nums text-burgundy-600">
                {String(i + 1).padStart(2, "0")}
              </p>
              <h3 className="mt-4 font-sans text-xl font-bold text-navy-900">{t(duty.title)}</h3>
              <p className="mt-2 leading-relaxed text-gray-600">{t(duty.text)}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section className="bg-surface/60">
        <div className="grid gap-10 lg:grid-cols-[1fr_2fr] lg:gap-12">
          <div>
            <h2 className="font-display text-3xl font-bold leading-tight text-navy-900 md:text-4xl">
              {t("Ambasadorët tanë")}
            </h2>
            <p className="mt-3 max-w-sm leading-relaxed text-gray-600">
              {t("Një student për çdo fakultet të Universitetit të Prishtinës, dhe një për çdo universitet tjetër. Vendet bosh presin dikë.")}
            </p>
            <h3 className="mt-8 font-sans text-lg font-bold text-navy-900">{t("Çfarë fiton")}</h3>
            <ul className="mt-3 space-y-3">
              {GAINS.map((gain) => (
                <li key={gain} className="flex gap-3 leading-relaxed text-gray-700">
                  <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-burgundy-600" aria-hidden />
                  {t(gain)}
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-10">
            <div>
              <h3 className="mb-4 font-sans text-sm font-bold uppercase tracking-widest text-gray-500">
                {t(plainName(getUniversity(DEFAULT_UNIVERSITY)))}
              </h3>
              <ul className="grid auto-rows-fr gap-3 sm:grid-cols-2">
                {FACULTIES.map((faculty) => {
                  const person = byFaculty.get(faculty.code);
                  return (
                    <li key={faculty.code}>
                      <CardLink
                        person={person}
                        href={unitHref(DEFAULT_UNIVERSITY, faculty.code.toLowerCase())}
                        className={`flex h-full min-h-[76px] flex-col justify-center rounded-2xl border p-4 transition-colors hover:border-burgundy-600 ${
                          person ? "border-gray-200 bg-surface" : "border-dashed border-gray-300"
                        }`}
                      >
                        <span className="text-sm font-semibold text-navy-900">{t(faculty.name)}</span>
                        <span className={`mt-1 text-sm ${person ? "font-semibold text-burgundy-600" : "text-gray-500"}`}>
                          {person ? who(person) : t("Kërkojmë ambasador")}
                        </span>
                      </CardLink>
                    </li>
                  );
                })}
              </ul>
            </div>
            <div>
              <h3 className="mb-4 font-sans text-sm font-bold uppercase tracking-widest text-gray-500">
                {t("Universitetet e tjera")}
              </h3>
              <ul className="grid auto-rows-fr gap-3 sm:grid-cols-2">
                {elsewhere.map((person) => (
                  <li key={`${person.university}-${person.name}`}>
                    <CardLink
                      person={person}
                      href={universityHref(person.university)}
                      className="flex h-full min-h-[76px] flex-col justify-center rounded-2xl border border-gray-200 bg-surface p-4 transition-colors hover:border-burgundy-600"
                    >
                      <span className="text-sm font-semibold text-navy-900">
                        {plainName(getUniversity(person.university))}
                      </span>
                      <span className="mt-1 text-sm font-semibold text-burgundy-600">{who(person)}</span>
                    </CardLink>
                  </li>
                ))}
                <li className="flex min-h-[76px] flex-col justify-center rounded-2xl border border-dashed border-gray-300 p-4">
                  <span className="text-sm font-semibold text-navy-900">{t("Universiteti yt?")}</span>
                  <span className="mt-1 text-sm text-gray-500">{t("Kërkojmë ambasador për çdo universitet tjetër")}</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </Section>

      <Section>
        <div className="flex flex-col gap-8 rounded-3xl bg-ink p-8 md:flex-row md:items-center md:justify-between md:p-12">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-bold leading-tight text-white md:text-4xl">
              {t("Do të bëhesh ambasador?")}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-white/75 md:text-lg">
              {t("Na shkruaj në Viber me emrin, fakultetin dhe vitin e studimeve. Të përgjigjemi atje.")}
            </p>
          </div>
          <ViberButton label="Na shkruaj në Viber" />
        </div>
      </Section>
    </div>
  );
}
