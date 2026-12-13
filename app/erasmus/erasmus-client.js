"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CalendarClock, ExternalLink, Globe, GraduationCap, Search } from "lucide-react";
import { useT } from "../components/Preferences";
import { MUNDUS_CATALOGUE_URL, deadlineState, formatDay, todayIso } from "../lib/erasmus";
import { compareText } from "../lib/directory";
import { universityName } from "../lib/placement";
import { matchesSearch } from "../lib/search-text";
import { WORKER_URL } from "../lib/worker-url";

const DEADLINE_STYLES = {
  open: "bg-success-green/15 text-success-text",
  closed: "bg-gray-100 text-gray-500",
  unknown: "bg-info-blue/10 text-info-text",
};

/** Soonest deadline first; calls without a deadline after them; closed calls last. */
function byDeadline(a, b, today) {
  const rank = (c) => ({ open: 0, unknown: 1, closed: 2 })[deadlineState(c.deadline, today)];
  return (
    rank(a) - rank(b) ||
    (rank(a) === 0 ? a.deadline.localeCompare(b.deadline) : 0) ||
    (b.published_on || "").localeCompare(a.published_on || "")
  );
}

function CallCard({ call, today }) {
  const t = useT();
  const state = deadlineState(call.deadline, today);
  const label =
    state === "open"
      ? t("Afati: {date}", { date: formatDay(call.deadline) })
      : state === "closed"
        ? t("Afati ka kaluar")
        : t("Afati: shih thirrjen");
  return (
    <li>
      <a
        href={call.url}
        target="_blank"
        rel="noopener noreferrer"
        className={`group flex h-full flex-col rounded-2xl border border-gray-200 bg-surface p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-burgundy-600/40 hover:shadow-md ${
          state === "closed" ? "opacity-70" : ""
        }`}
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
          <span className="text-burgundy-600">{call.country ? t(call.country) : t("Erasmus+")}</span>
          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 ${DEADLINE_STYLES[state]}`}>
            <CalendarClock className="h-3.5 w-3.5" aria-hidden />
            {label}
          </span>
        </div>
        <h3 className="font-display text-lg font-bold leading-snug text-navy-900 group-hover:text-burgundy-600">
          {call.host || call.title}
        </h3>
        {call.host && <p className="mt-1 line-clamp-2 text-sm text-gray-600">{call.title}</p>}
        {call.note && <p className="mt-2 text-sm font-semibold text-gray-700">{call.note}</p>}
        <div className="mt-auto flex items-center justify-between gap-3 pt-4 text-sm">
          {call.published_on ? (
            <time className="tabular-nums text-gray-500" dateTime={call.published_on}>
              {t("Publikuar më {date}", { date: formatDay(call.published_on) })}
            </time>
          ) : (
            <span />
          )}
          <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap font-bold text-burgundy-600">
            {t("Hap thirrjen")}
            <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          </span>
        </div>
      </a>
    </li>
  );
}

function CallsView({ calls, checkedAt }) {
  const t = useT();
  const today = todayIso();
  const [q, setQ] = useState("");
  const [university, setUniversity] = useState("");
  const [country, setCountry] = useState("");
  const [showClosed, setShowClosed] = useState(false);

  const universities = useMemo(
    () => [...new Set(calls.map((c) => c.university))].sort((a, b) => compareText(universityName(a), universityName(b))),
    [calls]
  );
  const countries = useMemo(
    () => [...new Set(calls.map((c) => c.country).filter(Boolean))].sort(compareText),
    [calls]
  );
  const closedCount = calls.filter((c) => deadlineState(c.deadline, today) === "closed").length;

  const groups = useMemo(() => {
    const shown = calls.filter(
      (c) =>
        (showClosed || deadlineState(c.deadline, today) !== "closed") &&
        (!university || c.university === university) &&
        (!country || c.country === country) &&
        matchesSearch(q, c.title, c.host, c.country, universityName(c.university))
    );
    const byUniversity = new Map();
    for (const c of shown) {
      if (!byUniversity.has(c.university)) byUniversity.set(c.university, []);
      byUniversity.get(c.university).push(c);
    }
    return [...byUniversity.entries()]
      .map(([slug, items]) => ({ slug, name: universityName(slug) || slug, items: items.sort((a, b) => byDeadline(a, b, today)) }))
      .sort((a, b) => compareText(a.name, b.name));
  }, [calls, q, university, country, showClosed, today]);

  return (
    <>
      <div className="mb-8 grid gap-3 md:grid-cols-[1.4fr_1fr_0.8fr]">
        <label className="relative">
          <span className="sr-only">{t("Kërko")}</span>
          <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500" aria-hidden />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("Kërko universitet, vend...")}
            className="input-srh pl-12"
          />
        </label>
        <select value={university} onChange={(e) => setUniversity(e.target.value)} className="input-srh" aria-label={t("Universiteti")}>
          <option value="">{t("Të gjitha universitetet")}</option>
          {universities.map((slug) => (
            <option key={slug} value={slug}>
              {universityName(slug) || slug}
            </option>
          ))}
        </select>
        <select value={country} onChange={(e) => setCountry(e.target.value)} className="input-srh" aria-label={t("Vendi")}>
          <option value="">{t("Të gjitha vendet")}</option>
          {countries.map((item) => (
            <option key={item} value={item}>
              {t(item)}
            </option>
          ))}
        </select>
      </div>

      <div className="mb-8 flex flex-wrap items-center justify-between gap-3 text-sm text-gray-600">
        {checkedAt ? <p>{t("Kontrolluar më {date}", { date: formatDay(checkedAt) })}</p> : <span />}
        {closedCount > 0 && (
          <label className="inline-flex cursor-pointer items-center gap-2 font-semibold">
            <input type="checkbox" checked={showClosed} onChange={(e) => setShowClosed(e.target.checked)} className="h-4 w-4" />
            {t("Shfaq edhe thirrjet e mbyllura ({n})", { n: closedCount })}
          </label>
        )}
      </div>

      {groups.length === 0 ? (
        <div className="surface-card mx-auto max-w-xl p-10 text-center">
          <Globe className="mx-auto mb-4 h-12 w-12 text-gray-500" aria-hidden />
          <h2 className="text-2xl font-semibold text-navy-900">
            {calls.length ? t("Nuk u gjet asgjë") : t("Asnjë thirrje e hapur për momentin")}
          </h2>
          <p className="mt-2 text-gray-600">
            {calls.length
              ? t("Provoni të ndryshoni kërkimin, universitetin ose vendin.")
              : t("Thirrjet e reja shfaqen këtu sapo universitetet t'i publikojnë.")}
          </p>
        </div>
      ) : (
        <div className="grid gap-12">
          {groups.map((group) => (
            <section key={group.slug} aria-labelledby={`erasmus-${group.slug}`}>
              <h2 id={`erasmus-${group.slug}`} className="mb-1 font-display text-2xl font-bold text-navy-900">
                {group.name}
              </h2>
              <p className="mb-5 text-sm text-gray-500">{t("Vetëm për studentët e këtij universiteti.")}</p>
              <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                {group.items.map((call) => (
                  <CallCard key={call.id} call={call} today={today} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <p className="mt-12 rounded-2xl border border-gray-200 bg-surface p-5 text-sm text-gray-600">
        {t("Nuk e gjeni universitetin tuaj? Disa universitete i publikojnë thirrjet vetëm në Facebook ose me email. Nëse shihni një thirrje që mungon këtu,")}{" "}
        <Link href="/informacione#kontakt" className="font-semibold text-burgundy-600 hover:underline">
          {t("na shkruani")}
        </Link>
        .
      </p>
    </>
  );
}

const MUNDUS_PAGE_SIZE = 20;

/** Up to five page numbers around the current one. */
function pageWindow(current, total) {
  const start = Math.max(1, Math.min(current - 2, total - 4));
  const end = Math.min(total, start + 4);
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

function MundusView({ programmes, checkedAt }) {
  const t = useT();
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const shown = useMemo(
    () => programmes.filter((p) => matchesSearch(q, p.name, p.acronym)),
    [programmes, q]
  );
  const totalPages = Math.max(1, Math.ceil(shown.length / MUNDUS_PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const from = (current - 1) * MUNDUS_PAGE_SIZE;
  const pageItems = shown.slice(from, from + MUNDUS_PAGE_SIZE);

  const goToPage = (next) => {
    const clamped = Math.min(Math.max(1, next), totalPages);
    if (clamped === current) return;
    setPage(clamped);
    document.getElementById("mundus-results")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      <div className="mb-8 max-w-3xl rounded-2xl border border-info-blue/30 bg-info-blue/10 p-5 text-sm text-info-text">
        <p className="font-semibold">
          {t("Erasmus Mundus janë programe master të plota (1–2 vite) që zhvillohen në disa universitete evropiane. Shumë prej tyre japin bursë të plotë: shkollimin, udhëtimin dhe jetesën.")}
        </p>
        <p className="mt-2">
          {t("Studentët nga Kosova mund të aplikojnë. Aplikimi bëhet direkt te faqja e programit, zakonisht nga tetori deri në janar, për vitin akademik pasardhës.")}
        </p>
      </div>

      <div id="mundus-results" className="mb-6 flex scroll-mt-24 flex-wrap items-center justify-between gap-3">
        <label className="relative w-full max-w-md">
          <span className="sr-only">{t("Kërko programin")}</span>
          <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500" aria-hidden />
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder={t("Kërko programin: AI, energji, ushqim...")}
            className="input-srh pl-12"
          />
        </label>
        <p className="text-sm text-gray-600">
          {t("{n} programe", { n: shown.length })}
          {checkedAt && <> · {t("Kontrolluar më {date}", { date: formatDay(checkedAt) })}</>}
        </p>
      </div>

      {programmes.length === 0 ? (
        <p className="surface-card p-8 text-center text-gray-600">{t("Lista e programeve po përgatitet.")}</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {pageItems.map((p) => (
            <li key={p.project_id}>
              <a
                href={p.site_url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex h-full items-start justify-between gap-3 rounded-2xl border border-gray-200 bg-surface p-4 transition-colors hover:border-burgundy-600/40"
              >
                <span>
                  {p.acronym && <span className="block text-xs font-bold tracking-wide text-burgundy-600">{p.acronym}</span>}
                  <span className="font-semibold leading-snug text-navy-900 group-hover:text-burgundy-600">{p.name}</span>
                </span>
                <ExternalLink className="mt-1 h-4 w-4 shrink-0 text-gray-500" aria-hidden />
              </a>
            </li>
          ))}
        </ul>
      )}

      {totalPages > 1 && (
        <nav
          className="mt-8 flex flex-col items-center justify-between gap-4 sm:flex-row"
          aria-label={t("Faqosja e programeve")}
        >
          <p className="text-sm font-semibold text-gray-600">
            {t("Shfaqen {from}-{to} nga {total} programe", {
              from: from + 1,
              to: from + pageItems.length,
              total: shown.length,
            })}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => goToPage(current - 1)}
              disabled={current <= 1}
              className="btn-outline min-h-[42px] px-4 py-2 disabled:opacity-40"
            >
              {t("Më parë")}
            </button>
            {pageWindow(current, totalPages).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => goToPage(n)}
                className={`min-h-[42px] min-w-[42px] rounded-xl px-3 py-2 text-sm font-semibold transition-all ${
                  n === current
                    ? "bg-burgundy-600 text-white shadow-sm"
                    : "border border-gray-200 bg-surface text-navy-900 hover:border-burgundy-600 hover:text-burgundy-600"
                }`}
                aria-current={n === current ? "page" : undefined}
              >
                {n}
              </button>
            ))}
            <button
              type="button"
              onClick={() => goToPage(current + 1)}
              disabled={current >= totalPages}
              className="btn-outline min-h-[42px] px-4 py-2 disabled:opacity-40"
            >
              {t("Tjetra")}
            </button>
          </div>
        </nav>
      )}

      <p className="mt-8 text-sm text-gray-600">
        {t("Burimi:")}{" "}
        <a href={MUNDUS_CATALOGUE_URL} target="_blank" rel="noopener noreferrer" className="font-semibold text-burgundy-600 hover:underline">
          {t("Katalogu Erasmus Mundus i Komisionit Evropian")}
        </a>
        . {t("Kontrolloni te faqja e programit nëse ofron bursa këtë vit.")}
      </p>
    </>
  );
}

/**
 * Erasmus+: calls from Kosovo universities' own sites (each only for that
 * university's students) and the Erasmus Mundus master's catalogue.
 */
export default function ErasmusClient() {
  const t = useT();
  const [tab, setTab] = useState("thirrjet");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch(`${WORKER_URL}/?action=erasmus`)
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body.error || "Thirrjet nuk u ngarkuan.");
        if (cancelled) return;
        // A link to #mundus opens that tab; read once the list is in, as the static page renders the first tab.
        if (window.location.hash === "#mundus") setTab("mundus");
        setData(body);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Thirrjet nuk u ngarkuan.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const choose = (next) => {
    setTab(next);
    window.history.replaceState(null, "", next === "mundus" ? "#mundus" : window.location.pathname);
  };

  const tabCls = (name) =>
    `inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition-colors ${
      tab === name ? "bg-ink text-white shadow-sm" : "text-gray-500 hover:bg-gray-100"
    }`;

  return (
    <div className="page-shell">
      <div className="section-shell">
        <header className="mb-8 max-w-3xl">
          <p className="page-kicker mb-4">
            <Globe className="h-4 w-4" aria-hidden />
            {t("Studimet jashtë")}
          </p>
          <h1 className="page-title mb-4">Erasmus+</h1>
          <p className="text-lg text-gray-600">
            {t("Thirrjet për mobilitet nga universitetet e Kosovës dhe bursat Erasmus Mundus për master, në një vend.")}
          </p>
        </header>

        <div role="tablist" className="mb-8 inline-flex gap-2 rounded-2xl border border-gray-200 bg-surface p-1.5">
          <button type="button" role="tab" aria-selected={tab === "thirrjet"} onClick={() => choose("thirrjet")} className={tabCls("thirrjet")}>
            <Globe className="h-4 w-4" aria-hidden />
            {t("Thirrjet e universiteteve")}
          </button>
          <button type="button" role="tab" aria-selected={tab === "mundus"} onClick={() => choose("mundus")} className={tabCls("mundus")}>
            <GraduationCap className="h-4 w-4" aria-hidden />
            {t("Bursat Erasmus Mundus")}
          </button>
        </div>

        {error ? (
          <p role="alert" className="surface-card p-8 text-center font-semibold text-burgundy-600">
            {t(error)}
          </p>
        ) : !data ? (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3" role="status" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-48 animate-pulse rounded-2xl bg-surface" />
            ))}
          </div>
        ) : tab === "mundus" ? (
          <MundusView programmes={data.programmes || []} checkedAt={data.programmes_checked_at} />
        ) : (
          <CallsView calls={data.calls || []} checkedAt={data.calls_checked_at} />
        )}
      </div>
    </div>
  );
}
