"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ArrowUpRight, ChevronDown, Search } from "lucide-react";
import ViberIcon, { VIBER_URL } from "./components/ViberIcon";
import NavTile from "./components/NavTile";
import Photo from "./components/Photo";
import Section from "./components/Section";
import { useT } from "./components/Preferences";
import { NAV_GROUPS } from "./lib/navigation";
import { PHOTOS } from "./lib/photos";
import { FAQ_TEASER } from "./lib/faq-content";
import { WORKER_URL } from "./lib/worker-url";
import { deadlineState, formatDay, todayIso } from "./lib/erasmus";
import { universityShort } from "./lib/placement";

/** "20967" → "20.967", the same in the build and the browser. */
const groupDigits = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

/** A short list with a title and a "see all" link; both live lists use it. */
function Feed({ title, allHref, allLabel, rows, empty }) {
  const t = useT();
  return (
    <div className="flex h-full min-w-0 flex-col rounded-3xl border border-gray-200 bg-surface p-6 md:p-8">
      <div className="mb-2 flex items-baseline justify-between gap-4">
        <h3 className="font-display text-2xl font-bold text-navy-900">{t(title)}</h3>
        <Link href={allHref} className="shrink-0 text-sm font-bold text-burgundy-600 hover:underline">
          {t(allLabel)}
        </Link>
      </div>
      {rows.length > 0 ? (
        <ul className="divide-y divide-gray-200">
          {rows.map((row) => {
            const inner = (
              <>
                <span className="min-w-0">
                  <span className="block truncate text-xs font-bold uppercase tracking-wider text-gray-500">
                    {row.kicker}
                  </span>
                  <span className="mt-1 block truncate font-semibold text-navy-900 transition-colors group-hover:text-burgundy-600">
                    {row.title}
                  </span>
                </span>
                <span className="shrink-0 text-sm text-gray-600 sm:text-right">{row.meta}</span>
              </>
            );
            const className =
              "group flex min-h-[72px] flex-col justify-center gap-1 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4";
            return (
              <li key={row.key}>
                {row.external ? (
                  <a href={row.href} target="_blank" rel="noopener noreferrer" className={className}>
                    {inner}
                  </a>
                ) : (
                  <Link href={row.href} className={className}>
                    {inner}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="py-6 text-sm leading-relaxed text-gray-600">{t(empty)}</p>
      )}
    </div>
  );
}

/** The next open Erasmus+ calls, read live like the Erasmus page. */
function useOpenCalls() {
  const [calls, setCalls] = useState(null);
  useEffect(() => {
    let cancelled = false;
    fetch(`${WORKER_URL}/?action=erasmus`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled) return;
        const today = todayIso();
        setCalls(
          (data?.calls || [])
            .filter((c) => deadlineState(c.deadline, today) === "open")
            .sort((a, b) => a.deadline.localeCompare(b.deadline))
            .slice(0, 4)
        );
      })
      .catch(() => !cancelled && setCalls([]));
    return () => {
      cancelled = true;
    };
  }, []);
  return calls;
}

export default function HomeClient({ latest = [], stats = null }) {
  const t = useT();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const calls = useOpenCalls();

  const search = (event) => {
    event.preventDefault();
    const q = query.trim();
    router.push(q ? `/materialet?q=${encodeURIComponent(q)}` : "/materialet");
  };

  const figures = stats
    ? [
        t("{n} universitete", { n: stats.universities }),
        t("{n} programe studimi", { n: groupDigits(stats.programmes) }),
        ...(stats.materials ? [t("{n} materiale", { n: groupDigits(stats.materials) })] : []),
      ]
    : [];

  const materialRows = latest.map((item) => ({
    key: item.id,
    href: `/materialet/${item.slug}`,
    kicker: item.faculty ? t(item.faculty) : "",
    title: item.title,
    meta: item.subject && item.subject !== "//" ? item.subject : "",
  }));
  const callRows = (calls || []).map((call) => ({
    key: call.id,
    href: call.url,
    external: true,
    kicker: [universityShort(call.university) || call.university, call.country && t(call.country)]
      .filter(Boolean)
      .join(" · "),
    title: call.host || call.title,
    meta: t("deri më {date}", { date: formatDay(call.deadline) }),
  }));

  return (
    <div className="bg-cream-50">
      {/* What this is, and the one thing most people came for: finding a material */}
      <section className="border-b border-gray-200/80 px-6 pb-16 pt-14 md:px-12 md:pb-24 md:pt-20">
        <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div>
            <h1 className="page-title">{t("Gjithçka për studimet në Kosovë, në një vend.")}</h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-gray-600 md:text-xl md:leading-9">
              {t(
                "Nga zgjedhja e universitetit deri te provimi i fundit: programet, materialet dhe mundësitë, të mbledhura nga studentët për studentët."
              )}
            </p>
            <form onSubmit={search} role="search" className="mt-10 flex max-w-2xl gap-3">
              <label className="relative flex-1">
                <span className="sr-only">{t("Kërko materiale")}</span>
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400"
                  aria-hidden
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t("Kërko lëndë ose material")}
                  className="input-srh min-h-[56px] pl-11"
                />
              </label>
              <button type="submit" className="btn-primary min-h-[56px] px-4 sm:px-6" aria-label={t("Kërko")}>
                <span className="hidden sm:inline">{t("Kërko")}</span>
                <ArrowRight className="h-5 w-5" aria-hidden />
              </button>
            </form>
            {figures.length > 0 && (
              <p className="mt-6 text-sm font-semibold text-gray-600">{figures.join(" · ")}</p>
            )}
            <p className="mt-1 text-sm text-gray-500">
              {t("Faqe komunitare, jo e lidhur zyrtarisht me asnjë universitet.")}
            </p>
          </div>
          <Photo photo={PHOTOS.library} priority />
        </div>
      </section>

      {/* The four parts of the site, exactly as the menu names them */}
      <Section
        title="Çfarë gjen këtu"
        text="E-Studenti ka katër pjesë. Të njëjtat i gjen edhe te menyja lart, në çdo faqe."
      >
        <ol className="border-t border-gray-200">
          {NAV_GROUPS.map((group, i) => (
            <li
              key={group.key}
              className="grid gap-6 border-b border-gray-200 py-10 lg:grid-cols-[1fr_2fr] lg:gap-12"
            >
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-burgundy-600">
                  <span className="tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                  <span aria-hidden> · </span>
                  {t(group.audience)}
                </p>
                <h3 className="mt-3 font-display text-3xl font-bold text-navy-900">
                  <Link href={group.href} className="hover:text-burgundy-600">
                    {t(group.label)}
                  </Link>
                </h3>
                <p className="mt-3 max-w-sm leading-relaxed text-gray-600">{t(group.text)}</p>
                <Link
                  href={group.href}
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-burgundy-600 hover:underline"
                >
                  {t("Gjithçka te {label}", { label: t(group.label) })}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>
              <ul className="grid auto-rows-fr gap-3 sm:grid-cols-2">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <NavTile item={link} />
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </Section>

      {/* What is new, side by side and the same size */}
      <Section
        title="Të rejat"
        text="Materialet që sapo u ngarkuan dhe thirrjet Erasmus+ me afatin më të afërt."
        className="bg-surface/60"
      >
        <div className="grid gap-6 lg:grid-cols-2">
          <Feed
            title="Materialet e fundit"
            allHref="/materialet"
            allLabel="Të gjitha"
            rows={materialRows}
            empty="Ende nuk ka materiale. Bëhu i pari që ngarkon një."
          />
          <Feed
            title="Thirrjet Erasmus+ të hapura"
            allHref="/erasmus"
            allLabel="Të gjitha"
            rows={callRows}
            empty={
              calls === null
                ? "Duke i ngarkuar thirrjet…"
                : "Për momentin nuk ka thirrje të hapura me afat. Shiko faqen Erasmus+ për të fundit."
            }
          />
        </div>
      </Section>

      {/* One place to ask */}
      <Section>
        <div className="flex flex-col gap-8 rounded-3xl bg-ink p-8 md:flex-row md:items-center md:justify-between md:p-12">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-bold leading-tight text-white md:text-4xl">{t("Ke një pyetje?")}</h2>
            <p className="mt-3 text-base leading-relaxed text-white/75 md:text-lg">
              {t(
                "Pyet në grupin tonë në Viber, për lëndët, provimet apo konkursin. Studentët e tjerë përgjigjen shpejt, dhe aty dalin edhe njoftimet e reja."
              )}
            </p>
          </div>
          <a href={VIBER_URL} target="_blank" rel="noopener noreferrer" className="btn-viber shrink-0 px-6">
            <ViberIcon className="h-5 w-5" />
            {t("Bashkohu në Viber")}
            <ArrowUpRight className="h-4 w-4" aria-hidden />
          </a>
        </div>
      </Section>

      {/* Questions: heading on the left, answers on the right, like the sections above */}
      <Section className="pt-0 md:pt-0">
        <div className="grid gap-8 lg:grid-cols-[1fr_2fr] lg:gap-12">
          <div>
            <h2 className="font-display text-3xl font-bold leading-tight text-navy-900 md:text-4xl">
              {t("Pyetje të shpeshta")}
            </h2>
            <p className="mt-3 max-w-sm leading-relaxed text-gray-600">
              {t("Nuk e gjete përgjigjen? Na shkruaj, ose pyet në grupin në Viber.")}
            </p>
            <div className="mt-6 flex flex-col items-start gap-3">
              <Link
                href="/rreth-nesh/pyetje-te-shpeshta"
                className="inline-flex items-center gap-2 font-bold text-burgundy-600 hover:underline"
              >
                {t("Të gjitha pyetjet")}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link
                href="/informacione#kontakt"
                className="inline-flex items-center gap-2 font-bold text-burgundy-600 hover:underline"
              >
                {t("Na shkruaj")}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          </div>
          <div className="divide-y divide-gray-200 border-y border-gray-200">
            {FAQ_TEASER.map((item) => (
              <details key={item.question} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-lg font-semibold text-navy-900">
                  {t(item.question)}
                  <ChevronDown
                    className="h-5 w-5 shrink-0 text-gray-400 transition-transform group-open:rotate-180"
                    aria-hidden
                  />
                </summary>
                <p className="mt-3 leading-relaxed text-gray-600">{t(item.answer)}</p>
              </details>
            ))}
          </div>
        </div>
      </Section>
    </div>
  );
}
