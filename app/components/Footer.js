"use client";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { DEFAULT_UNIVERSITY } from "../lib/material-options";
import ViberIcon, { VIBER_URL } from "./ViberIcon";
import { useT } from "./Preferences";

const INSTAGRAM_URL = "https://www.instagram.com/estudenti.hub";
const GITHUB_URL = "https://github.com/edonamulaj0/e-studenti";

/**
 * Every page of the site, by section. Longer than the navbar on purpose: the
 * footer is where someone looks when they cannot find a page, so nothing is left out.
 * A heading with an href opens that section's own page.
 */
const COLUMNS = [
  {
    title: "Pranimi",
    href: "/pranimi",
    links: [
      { href: "/testi", label: "Testi i interesave" },
      { href: "/profesionet", label: "Profesionet" },
      { href: "/krahaso", label: "Krahaso programet" },
      { href: "/materialet?type=Provime%20Pranuese", label: "Provime pranuese" },
    ],
  },
  {
    title: "Universitetet",
    href: "/universitetet",
    links: [
      { href: `/universitetet/${DEFAULT_UNIVERSITY}`, label: "Universiteti i Prishtinës" },
      { href: "/universitetet/kolegji-ubt", label: "UBT" },
      { href: "/universitetet/kolegji-aab", label: "AAB" },
      { href: "/universitetet/kolegji-universum", label: "Universum" },
      { href: "/universitetet/universiteti-haxhi-zeka-peje", label: "Haxhi Zeka, Pejë" },
      { href: "/universitetet/universiteti-ukshin-hoti-prizren", label: "Ukshin Hoti, Prizren" },
      { href: "/universitetet", label: "Të gjitha", more: true },
    ],
  },
  {
    title: "Studimet",
    href: "/studimet",
    links: [
      { href: "/materialet", label: "Materialet" },
      { href: "/kerkesat", label: "Kërkesat" },
      { href: "/burime", label: "Burime shtesë" },
      { href: "/llogaria/ngarko", label: "Ngarko material" },
    ],
  },
  {
    title: "Banimi dhe mensa",
    href: "/banimi-dhe-mensa",
    links: [
      { href: "/banimi-dhe-mensa#banimi", label: "Konviktet" },
      { href: "/banimi-dhe-mensa#mensa", label: "Mensa dhe orari" },
      { href: "/banimi-dhe-mensa#lirimi", label: "Lirimi nga pagesa" },
      { href: "/banimi-dhe-mensa#lidhjet", label: "Si aplikohet" },
    ],
  },
  {
    title: "Mundësitë",
    href: "/mundesite",
    links: [
      { href: "/erasmus", label: "Thirrjet Erasmus+" },
      { href: "/erasmus#mundus", label: "Erasmus Mundus" },
    ],
  },
  {
    title: "Komuniteti",
    href: "/komuniteti",
    links: [
      { href: "/ambasadoret", label: "Ambasadorët" },
      { href: "/statistikat", label: "Statistikat" },
      { href: "/informacione", label: "Rreth nesh" },
      { href: "/rreth-nesh/pyetje-te-shpeshta", label: "Pyetje të shpeshta" },
      { href: "/informacione#kontakt", label: "Kontakti" },
    ],
  },
  {
    title: "Llogaria",
    links: [
      { href: "/llogaria/hyr", label: "Hyr" },
      { href: "/llogaria/regjistrohu", label: "Regjistrohu" },
      { href: "/llogaria/materiale-e-mia", label: "Materialet e mia" },
      { href: "/llogaria/ndjekjet", label: "Lëndët që ndiqni" },
    ],
  },
];

const CHANNELS = [
  { href: INSTAGRAM_URL, label: "Instagram" },
  { href: GITHUB_URL, label: "GitHub" },
];

const linkClass = "inline-flex items-center gap-1 py-1.5 text-white/75 transition-colors hover:text-white";

export default function Footer() {
  const t = useT();
  return (
    <footer className="border-t border-white/10 bg-ink text-white">
      <div className="px-6 md:px-12">
        <div className="mx-auto max-w-7xl">
          {/* Brand, and the quickest way to reach us. */}
          <div className="flex flex-col gap-10 border-b border-white/10 py-14 md:py-16 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-xl">
              <Link href="/" className="inline-flex items-center gap-4">
                <img
                  src="/logo-footer.webp"
                  alt=""
                  aria-hidden="true"
                  width={272}
                  height={384}
                  loading="lazy"
                  decoding="async"
                  className="h-16 w-auto shrink-0"
                />
                <span className="font-display text-4xl font-bold tracking-tight md:text-5xl">E-Studenti</span>
              </Link>
              <p className="mt-5 text-base leading-relaxed text-white/70 md:text-lg">
                {t(
                  "Platformë komunitare për studentët në Kosovë: nga zgjedhja e programit, te materialet e lëndëve, te banimi dhe Erasmus."
                )}
              </p>
            </div>
            <div className="flex flex-col gap-4 lg:items-end">
              <p className="font-display text-2xl font-bold md:text-3xl">{t("Ke një pyetje?")}</p>
              <a href={VIBER_URL} target="_blank" rel="noopener noreferrer" className="btn-viber self-start px-6 lg:self-auto">
                <ViberIcon className="h-5 w-5" />
                {t("Pyet në grupin në Viber")}
                <ArrowUpRight className="h-4 w-4" aria-hidden />
              </a>
            </div>
          </div>

          {/* Every page, by section. */}
          <nav
            aria-label={t("Të gjitha faqet")}
            className="grid grid-cols-2 gap-x-8 gap-y-12 py-14 text-[15px] sm:grid-cols-3 md:py-16 lg:grid-cols-4 xl:grid-cols-7"
          >
            {COLUMNS.map((column) => (
              <div key={column.title}>
                <h2 className="mb-3 font-sans text-xs font-bold uppercase tracking-widest text-white">
                  {column.href ? (
                    <Link href={column.href} className="inline-flex items-center gap-1 hover:underline">
                      {t(column.title)}
                    </Link>
                  ) : (
                    t(column.title)
                  )}
                </h2>
                <ul>
                  {column.links.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className={link.more ? `${linkClass} font-semibold text-white!` : linkClass}>
                        {t(link.label)}
                        {link.more && <ArrowRight className="h-3.5 w-3.5" aria-hidden />}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>

          <div className="flex flex-col gap-4 border-t border-white/10 py-8 text-sm text-white/60 md:flex-row md:items-center md:justify-between">
            <p>
              © 2026 E-Studenti · {t("Jo e lidhur zyrtarisht me asnjë universitet.")}
            </p>
            <ul className="flex flex-wrap gap-x-6 gap-y-2">
              <li>
                <Link href="/privatesia" className="transition-colors hover:text-white">
                  {t("Politika e privatësisë")}
                </Link>
              </li>
              <li>
                <Link href="/kushtet" className="transition-colors hover:text-white">
                  {t("Kushtet e shërbimit")}
                </Link>
              </li>
              {CHANNELS.map((c) => (
                <li key={c.label}>
                  <a href={c.href} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-white">
                    {c.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
