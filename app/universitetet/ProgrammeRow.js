"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, ChevronDown, ChevronRight, Scale } from "lucide-react";
import { useT } from "../components/Preferences";
import { useCompare } from "../components/CompareProvider";
import { durationLabel, formatDate, getProgramme, levelLabel } from "../lib/directory";
import { programmeHref } from "../lib/units";

export const LEVEL_TONE = {
  bachelor: "bg-teal-100 text-teal-900",
  professional: "bg-teal-100 text-teal-900",
  integrated: "bg-navy-100 text-navy-800",
  master: "bg-violet-100 text-violet-900",
  doctorate: "bg-fuchsia-100 text-fuchsia-900",
};

/**
 * Start a comparison with this programme, finish one started elsewhere, or
 * cancel it. The first pick sends the visitor to the universities to choose a second.
 */
export function CompareButtons({ programme }) {
  const t = useT();
  const router = useRouter();
  const { first, start, clear } = useCompare();
  const firstProgramme = first ? getProgramme(first) : null;
  const isFirst = first === programme.id;
  return (
    <>
      {!first && (
        <button
          type="button"
          onClick={() => {
            start(programme.id);
            router.push("/universitetet");
          }}
          className="btn-primary min-h-[40px] px-4 py-2 text-sm"
        >
          <Scale className="h-4 w-4" aria-hidden />
          {t("Krahaso")}
        </button>
      )}
      {first && !isFirst && (
        <button
          type="button"
          onClick={() => {
            clear();
            router.push(`/krahaso?a=${encodeURIComponent(first)}&b=${encodeURIComponent(programme.id)}`);
          }}
          className="btn-primary min-h-[40px] px-4 py-2 text-sm"
        >
          <Scale className="h-4 w-4" aria-hidden />
          {t("Krahaso me {name}", { name: firstProgramme?.name })}
        </button>
      )}
      {isFirst && (
        <>
          <span className="text-sm font-semibold text-burgundy-600">{t("Zgjedhur për krahasim")}</span>
          <button type="button" onClick={clear} className="btn-outline min-h-[40px] px-4 py-2 text-sm">
            {t("Anulo")}
          </button>
        </>
      )}
    </>
  );
}

export function ProgrammeRow({ programme, open, onToggle }) {
  const t = useT();
  const panelId = `prog-${programme.id.replace(/[^a-z0-9]/gi, "")}`;

  return (
    <li className="rounded-2xl border border-gray-200 bg-surface">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left hover:bg-navy-100/40"
      >
        <span className="min-w-0">
          <span className="block font-semibold text-navy-900">{programme.name}</span>
          <span className="block truncate text-sm text-gray-600">{programme.campus}</span>
        </span>
        <span className="flex shrink-0 items-center gap-2 text-sm text-gray-600">
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${LEVEL_TONE[programme.level] || "bg-navy-100 text-navy-800"}`}>
            {t(programme.degree)}
          </span>
          <span className="hidden sm:inline">{programme.ects} ECTS</span>
          <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
        </span>
      </button>

      <div id={panelId} hidden={!open} className="border-t border-gray-100 px-4 py-4">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-4">
          {[
            [t("Titulli (anglisht)"), programme.nameEn],
            [t("Niveli"), t(levelLabel(programme.level))],
            [t("Kohëzgjatja"), `${durationLabel(programme.ects, t)} · ${programme.ects} ECTS`],
            [t("Kuota"), programme.quota ? t("{n} studentë", { n: programme.quota }) : "—"],
            [t("Akreditimi vlen deri më"), formatDate(programme.until, t)],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs font-semibold uppercase tracking-widest text-gray-600">{label}</dt>
              <dd className="mt-0.5 font-semibold text-navy-900">{value}</dd>
            </div>
          ))}
        </dl>

        {programme.note && <p className="mt-3 text-sm text-gray-600">{t(programme.note)}</p>}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Link href={programmeHref(programme)} className="btn-outline min-h-[40px] px-4 py-2 text-sm">
            {t("Hap programin")}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
          <CompareButtons programme={programme} />
        </div>
      </div>
    </li>
  );
}

/** Programmes under level headings (Bachelor first), one open at a time. */
export function ProgrammeList({ programmes }) {
  const t = useT();
  const [openId, setOpenId] = useState(null);
  const levels = [];
  for (const p of programmes) {
    const last = levels[levels.length - 1];
    if (last && last.key === p.level) last.items.push(p);
    else levels.push({ key: p.level, label: levelLabel(p.level), items: [p] });
  }
  return (
    <div className="space-y-6">
      {levels.map((lvl) => (
        <div key={lvl.key}>
          <h4 className="mb-2 font-sans text-xs font-bold uppercase tracking-widest text-gray-600">{t(lvl.label)}</h4>
          <ul className="space-y-2">
            {lvl.items.map((p) => (
              <ProgrammeRow
                key={p.id}
                programme={p}
                open={openId === p.id}
                onToggle={() => setOpenId((id) => (id === p.id ? null : p.id))}
              />
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** Where a page sits: Universitetet / university / faculty. The last item is the current page. */
export function Breadcrumbs({ items }) {
  const t = useT();
  return (
    <nav aria-label={t("Navigimi")} className="mb-6 text-sm text-gray-600">
      <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
        {items.map((item, i) => (
          <li key={item.label} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRight className="h-4 w-4 shrink-0 text-gray-400" aria-hidden />}
            {item.href ? (
              <Link href={item.href} className="hover:text-burgundy-600 hover:underline">
                {t(item.label)}
              </Link>
            ) : (
              <span aria-current="page" className="text-navy-900">
                {t(item.label)}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** The opening of a university, faculty or programme page. */
export function Hero({ crumbs, kicker, title, children }) {
  const t = useT();
  return (
    <section className="border-b border-gray-200/80 px-6 pb-12 pt-10 md:px-12 md:pb-16 md:pt-14">
      <div className="mx-auto max-w-7xl">
        <Breadcrumbs items={crumbs} />
        {kicker && <p className="text-xs font-bold uppercase tracking-widest text-burgundy-600">{t(kicker)}</p>}
        <h1 className="page-title mt-4 max-w-4xl text-4xl! leading-tight! md:text-5xl!">{t(title)}</h1>
        {children}
      </div>
    </section>
  );
}
