"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, Mail, Phone, Globe } from "lucide-react";
import { useT } from "../../../components/Preferences";
import Section from "../../../components/Section";
import ContributeCallout from "../../../components/ContributeCallout";
import { LEVELS } from "../../../lib/directory";
import { ambassadorsFor } from "../../../lib/ambassadors";
import { getProfession } from "../../../lib/careers";
import { UP_FACULTY_DETAILS } from "../../../lib/up-faculties";
import { getUniversity, getUnit, plainName, unitHref, unitsOf, universityHref } from "../../../lib/units";
import { ProfessionCard } from "../../../profesionet/professions-client";
import { Hero, ProgrammeList } from "../../ProgrammeRow";

function ContactRow({ icon: Icon, label, href, external, children }) {
  const t = useT();
  return (
    <li>
      <a
        href={href}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        className="group flex items-start gap-3 py-3"
      >
        <Icon className="mt-0.5 h-5 w-5 shrink-0 text-burgundy-600" aria-hidden />
        <span className="min-w-0">
          <span className="block text-xs font-bold uppercase tracking-widest text-gray-500">{t(label)}</span>
          <span className="block break-words font-semibold text-navy-900 group-hover:text-burgundy-600 group-hover:underline">
            {children}
          </span>
        </span>
      </a>
    </li>
  );
}

/**
 * One faculty (University of Prishtina) or study field (everyone else): its
 * programmes, what we know about it, its materials, and where its studies lead.
 */
export default function UnitClient({ slug, unitSlug, professions = [] }) {
  const t = useT();
  const university = getUniversity(slug);
  const unit = getUnit(slug, unitSlug);
  if (!university || !unit) return null;

  const uniName = plainName(university);
  const isFaculty = unit.kind === "faculty";
  const details = isFaculty ? UP_FACULTY_DETAILS[unit.code] : null;
  const people = isFaculty ? ambassadorsFor(slug, unit.code) : [];
  const siblings = unitsOf(slug).filter((u) => u.slug !== unit.slug);
  const counts = {};
  for (const p of unit.programmes) counts[p.level] = (counts[p.level] || 0) + 1;
  const materialsHref = `/materialet?university=${encodeURIComponent(slug)}&faculty=${unit.code}`;

  return (
    <div className="bg-cream-50">
      <Hero
        crumbs={[
          { label: "Universitetet", href: "/universitetet" },
          { label: university.short || uniName, href: universityHref(slug) },
          { label: unit.name },
        ]}
        kicker={isFaculty ? "Fakultet" : "Fushë studimi"}
        title={unit.name}
      >
        <p className="mt-5 max-w-3xl text-lg leading-8 text-gray-600 md:text-xl md:leading-9">
          {details?.description
            ? t(details.description)
            : isFaculty
              ? t("Fakultet i {uni}.", { uni: uniName })
              : t("Programet e {uni} në këtë fushë. Lista zyrtare e akreditimit nuk i ndan sipas fakulteteve.", { uni: uniName })}
        </p>
        <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-4">
          <div>
            <dt className="text-xs font-bold uppercase tracking-widest text-gray-500">{t("Programe")}</dt>
            <dd className="font-display text-3xl font-bold text-navy-900">{unit.programmes.length}</dd>
          </div>
          {LEVELS.filter((l) => counts[l.key]).map((l) => (
            <div key={l.key}>
              <dt className="text-xs font-bold uppercase tracking-widest text-gray-500">{t(l.label)}</dt>
              <dd className="font-display text-3xl font-bold text-navy-900">{counts[l.key]}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href={materialsHref} className="btn-primary px-6">
            {t(isFaculty ? "Materialet e fakultetit" : "Materialet e kësaj fushe")}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
          {details?.website && (
            <a href={details.website} target="_blank" rel="noopener noreferrer" className="btn-outline px-6">
              {t("Faqja zyrtare")}
              <ArrowUpRight className="h-4 w-4" aria-hidden />
            </a>
          )}
        </div>
      </Hero>

      <Section>
        <div className="grid gap-12 lg:grid-cols-[2fr_1fr] lg:gap-16">
          <div>
            <ContributeCallout name={unit.name} faculty={unit.code} university={slug} />
            <h2 className="mb-8 font-display text-3xl font-bold leading-tight text-navy-900 md:text-4xl">
              {t("Programet")}
            </h2>
            <ProgrammeList programmes={unit.programmes} />
            <p className="mt-6 text-xs text-gray-600">
              {t("Të dhënat vijnë nga lista e programeve të akredituara të Agjencisë së Kosovës për Akreditim.")}
            </p>
          </div>

          <aside className="space-y-10">
            {details?.departments?.length > 0 && (
              <div>
                <h2 className="font-sans text-lg font-bold text-navy-900">{t("Departamentet")}</h2>
                <ul className="mt-3 divide-y divide-gray-200 border-y border-gray-200">
                  {details.departments.map((d) => (
                    <li key={d} className="py-3 text-gray-700">
                      {t(d)}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {details && (details.email || details.phone) && (
              <div>
                <h2 className="font-sans text-lg font-bold text-navy-900">{t("Kontakti")}</h2>
                <ul className="mt-1">
                  {details.email && (
                    <ContactRow icon={Mail} label="Email" href={`mailto:${details.email}`}>
                      {details.email}
                    </ContactRow>
                  )}
                  {details.phone && (
                    <ContactRow icon={Phone} label="Telefon" href={`tel:${details.phone.replace(/\s/g, "")}`}>
                      {details.phone}
                    </ContactRow>
                  )}
                  {details.website && (
                    <ContactRow icon={Globe} label="Faqja zyrtare" href={details.website} external>
                      {details.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}
                    </ContactRow>
                  )}
                </ul>
              </div>
            )}

            <div className="rounded-3xl border border-gray-200 bg-surface p-6">
              <h2 className="font-sans text-lg font-bold text-navy-900">{t("Ambasadori")}</h2>
              {people.length > 0 ? (
                <p className="mt-2 leading-relaxed text-gray-700">
                  <span className="font-semibold text-burgundy-600">{people.map((p) => p.name).join(", ")}</span>
                  {" "}
                  {t("e njeh këtë fakultet nga brenda. Pyete në grupin në Viber.")}
                </p>
              ) : (
                <p className="mt-2 leading-relaxed text-gray-600">
                  {t("Ende askush. Studion këtu? Bëhu ambasadori i parë.")}
                </p>
              )}
              <Link href="/ambasadoret" className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-burgundy-600 hover:underline">
                {t("Rreth ambasadorëve")}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          </aside>
        </div>
      </Section>

      {professions.length > 0 && (
        <Section
          title="Ku të çojnë këto studime"
          text="Profesione që lidhen me programet e mësipërme. Hap njërin për të parë çfarë bën gjatë ditës."
          className="bg-surface/60"
        >
          <ul className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {professions.slice(0, 6).map((s) => (
              <li key={s}>
                <ProfessionCard profession={getProfession(s)} />
              </li>
            ))}
          </ul>
        </Section>
      )}

      {siblings.length > 0 && (
        <Section title={isFaculty ? "Fakultetet e tjera" : "Fushat e tjera"}>
          <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
            {siblings.map((u) => (
              <li key={u.slug} className="border-t border-gray-200">
                <Link
                  href={unitHref(slug, u.slug)}
                  className="group flex items-center justify-between gap-3 py-4 font-semibold text-navy-900 hover:text-burgundy-600"
                >
                  <span>{t(u.name)}</span>
                  <span className="flex shrink-0 items-center gap-2 text-sm font-normal text-gray-500">
                    {u.programmes.length}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  );
}
