"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { NAV_GROUPS, getGroup } from "../lib/navigation";
import Section from "./Section";
import { useT } from "./Preferences";

/** One part of a section, as a card: its name, a few lines on it, and where it goes. */
function PartCard({ link }) {
  const t = useT();
  const Arrow = link.external ? ArrowUpRight : ArrowRight;
  const body = (
    <>
      <h2 className="font-sans text-xl font-bold text-navy-900 transition-colors group-hover:text-burgundy-600">
        {t(link.label)}
      </h2>
      <p className="mt-2 flex-1 leading-relaxed text-gray-600">{t(link.details || link.text)}</p>
      <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-burgundy-600">
        {t(link.external ? "Hape" : "Shko te faqja")}
        <Arrow className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </span>
    </>
  );
  const className =
    "group flex h-full flex-col rounded-3xl border border-gray-200 bg-surface p-6 transition-colors hover:border-burgundy-600/50 focus:outline-hidden focus-visible:ring-4 focus-visible:ring-burgundy-600/20 md:p-8";
  return link.external ? (
    <a href={link.href} target="_blank" rel="noopener noreferrer" className={className}>
      {body}
    </a>
  ) : (
    <Link href={link.href} className={className}>
      {body}
    </Link>
  );
}

/**
 * The page of one of the four sections (Pranimi, Studimet, Mundësitë, Komuniteti):
 * what it is for, then every part of it with a few lines each, then the other sections.
 */
export default function SectionHub({ groupKey }) {
  const t = useT();
  const group = getGroup(groupKey);
  const others = NAV_GROUPS.filter((g) => g.key !== groupKey);

  return (
    <div className="bg-cream-50">
      <section className="border-b border-gray-200/80 px-6 pb-14 pt-14 md:px-12 md:pb-20 md:pt-20">
        <div className="mx-auto max-w-7xl">
          <p className="text-xs font-bold uppercase tracking-widest text-burgundy-600">{t(group.audience)}</p>
          <h1 className="page-title mt-4">{t(group.label)}</h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-gray-600 md:text-xl md:leading-9">{t(group.intro)}</p>
        </div>
      </section>

      <Section>
        <ul className="grid auto-rows-fr gap-4 md:grid-cols-2 lg:grid-cols-3">
          {group.links.map((link) => (
            <li key={link.href}>
              <PartCard link={link} />
            </li>
          ))}
        </ul>
      </Section>

      <Section className="pt-0 md:pt-0">
        <div className="border-t border-gray-200 pt-10">
          <p className="text-xs font-bold uppercase tracking-widest text-gray-500">{t("Pjesët e tjera")}</p>
          <ul className="mt-4 grid gap-4 md:grid-cols-3">
            {others.map((other) => (
              <li key={other.key}>
                <Link href={other.href} className="group block">
                  <span className="inline-flex items-center gap-1.5 font-display text-2xl font-bold text-navy-900 group-hover:text-burgundy-600">
                    {t(other.label)}
                    <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </span>
                  <span className="mt-1 block text-sm leading-relaxed text-gray-600">{t(other.text)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Section>
    </div>
  );
}
