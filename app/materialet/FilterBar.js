"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { FACULTIES, FIELDS, MATERIAL_TYPES, facultiesFor } from "../lib/material-options";
import { UNIVERSITIES, universityShort } from "../lib/placement";
import { STUDY_LEVELS } from "../lib/study-levels";
import { useFocusTrap } from "../lib/use-focus-trap";
import { useT } from "../components/Preferences";
import { matchesSearch } from "../lib/search-text";

export const EMPTY_FILTERS = { universities: [], levels: [], faculties: [], types: [], subjects: [] };

const FACULTY_BY_CODE = Object.fromEntries([...FACULTIES, ...FIELDS].map((f) => [f.code, f.name]));

/**
 * The active filters as removable chips, in the order the bar lists them.
 * @returns {{ key: string, value: string, label: string }[]}
 */
export function activeFilterChips(filters, subjects) {
  const subjectName = new Map(subjects.map((s) => [s.slug, s.name]));
  return [
    ...filters.universities.map((v) => ({ key: "universities", value: v, label: universityShort(v) })),
    ...filters.faculties.map((v) => ({ key: "faculties", value: v, label: FACULTY_BY_CODE[v] || v })),
    ...filters.levels.map((v) => ({ key: "levels", value: v, label: STUDY_LEVELS.find((l) => l.value === v)?.label || v })),
    ...filters.types.map((v) => ({ key: "types", value: v, label: v })),
    ...filters.subjects.map((v) => ({ key: "subjects", value: v, label: subjectName.get(v) || v })),
  ];
}

/**
 * The five filters with the options each can still offer. Every list narrows to
 * what can still match the others, in both directions: a university narrows
 * faculties and subjects, and a faculty or subject narrows the universities.
 */
function useFilterGroups(filters, subjects, onChange) {
  const t = useT();
  return useMemo(() => {
    const pickedSubjects = subjects.filter((s) => filters.subjects.includes(s.slug));
    const university = filters.universities[0];

    const universities = UNIVERSITIES.filter(
      (u) =>
        filters.universities.includes(u.slug) ||
        ((filters.faculties.length === 0 || facultiesFor(u.slug).some((f) => filters.faculties.includes(f.code))) &&
          (pickedSubjects.length === 0 || pickedSubjects.some((s) => s.university === u.slug)))
    ).map((u) => ({ value: u.slug, label: u.short, sub: u.name.includes(u.short) ? undefined : u.name }));

    // UP has faculties; every other institution has study fields.
    const faculties = (university ? facultiesFor(university) : [...FACULTIES, ...FIELDS])
      .filter(
        (f) =>
          filters.faculties.includes(f.code) ||
          pickedSubjects.length === 0 ||
          pickedSubjects.some((s) => s.faculty === f.code)
      )
      .map((f) => ({
        value: f.code,
        label: f.name,
        sub: university ? undefined : FACULTIES.includes(f) ? "UP" : "Fushë studimi",
      }));

    const subjectOptions = subjects
      .filter(
        (s) =>
          filters.subjects.includes(s.slug) ||
          ((filters.universities.length === 0 || filters.universities.includes(s.university)) &&
            (filters.faculties.length === 0 || filters.faculties.includes(s.faculty)))
      )
      .sort((a, b) => a.name.localeCompare(b.name, "sq"))
      .map((s) => ({
        value: s.slug,
        label: s.name,
        sub: `${universityShort(s.university)} · ${t(FACULTY_BY_CODE[s.faculty] || s.faculty)}`,
      }));

    const setUniversity = (next) => {
      const allowed = new Set((next[0] ? facultiesFor(next[0]) : [...FACULTIES, ...FIELDS]).map((f) => f.code));
      onChange({
        ...filters,
        universities: next,
        faculties: filters.faculties.filter((code) => allowed.has(code)),
        subjects: filters.subjects.filter(
          (slug) => !next[0] || subjects.find((s) => s.slug === slug)?.university === next[0]
        ),
      });
    };
    const setFaculty = (next) =>
      onChange({
        ...filters,
        faculties: next,
        subjects: filters.subjects.filter((slug) => !next[0] || subjects.find((s) => s.slug === slug)?.faculty === next[0]),
      });
    const set = (key) => (next) => onChange({ ...filters, [key]: next });

    return [
      { key: "universities", title: "Universiteti", options: universities, onChange: setUniversity, searchable: true },
      { key: "faculties", title: "Fakulteti", options: faculties, onChange: setFaculty, searchable: true },
      {
        key: "levels",
        title: "Niveli",
        options: STUDY_LEVELS.map((l) => ({ value: l.value, label: l.label })),
        onChange: set("levels"),
      },
      { key: "types", title: "Lloji", options: MATERIAL_TYPES.map((v) => ({ value: v, label: v })), onChange: set("types") },
      { key: "subjects", title: "Lënda", options: subjectOptions, onChange: set("subjects"), searchable: true, multi: true },
    ].map((group) => ({ ...group, selected: filters[group.key] }));
  }, [filters, subjects, onChange, t]);
}

/** "Universiteti", "UP", or "Lënda · 2": what the filter's button says. */
function useSummary(group) {
  const t = useT();
  if (group.selected.length === 0) return null;
  if (group.selected.length > 1) return String(group.selected.length);
  const option = group.options.find((o) => o.value === group.selected[0]);
  return option ? t(option.label) : null;
}

/** The options of one filter, with a search box where the list is long. */
function OptionList({ group, onPicked, listClassName = "" }) {
  const t = useT();
  const [query, setQuery] = useState("");
  const shown = useMemo(() => {
    const picked = group.options.filter((o) => group.selected.includes(o.value));
    const rest = group.options.filter(
      (o) => !group.selected.includes(o.value) && (!query || matchesSearch(query, `${o.label} ${o.sub || ""}`))
    );
    // Picked ones first, so they are easy to take off again.
    return [...picked, ...rest].slice(0, 80);
  }, [group.options, group.selected, query]);

  const toggle = (value) => {
    const on = group.selected.includes(value);
    if (group.multi) {
      group.onChange(on ? group.selected.filter((v) => v !== value) : [...group.selected, value]);
    } else {
      group.onChange(on ? [] : [value]);
      onPicked?.();
    }
  };

  return (
    <div>
      {group.searchable && (
        <label className="relative mb-2 block">
          <span className="sr-only">{t("Kërko te {title}", { title: t(group.title) })}</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("Kërko…")}
            data-autofocus
            className="input-srh min-h-[44px] w-full pl-9 text-sm"
          />
        </label>
      )}
      <ul className={listClassName} aria-label={t(group.title)}>
        {shown.map((o) => {
          const on = group.selected.includes(o.value);
          return (
            <li key={o.value}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => toggle(o.value)}
                className={`flex min-h-[44px] w-full items-start gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors ${
                  on ? "bg-burgundy-50 text-burgundy-600" : "text-navy-900 hover:bg-navy-100/50"
                }`}
              >
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center" aria-hidden>
                  {on && <Check className="h-4 w-4" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{t(o.label)}</span>
                  {o.sub && <span className="block text-xs text-gray-600">{t(o.sub)}</span>}
                </span>
              </button>
            </li>
          );
        })}
        {shown.length === 0 && <li className="px-3 py-3 text-sm text-gray-600">{t("Asnjë opsion.")}</li>}
      </ul>
    </div>
  );
}

/** A filter's button. On the bar it opens a panel below; in the phone screen, a list under it. */
function Trigger({ group, open, onClick, id, controls, wide = false, buttonRef }) {
  const t = useT();
  const summary = useSummary(group);
  const active = group.selected.length > 0;
  return (
    <button
      ref={buttonRef}
      id={id}
      type="button"
      onClick={onClick}
      aria-expanded={open}
      aria-controls={controls}
      className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors ${
        wide ? "w-full justify-between" : ""
      } ${
        active
          ? "border-burgundy-600/40 bg-burgundy-50 text-burgundy-600"
          : "border-gray-200 bg-surface text-navy-900 hover:border-gray-300"
      }`}
    >
      <span className="min-w-0 truncate">
        {t(group.title)}
        {summary && <span className="font-normal">: {summary}</span>}
      </span>
      <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
    </button>
  );
}

/** Desktop: one row of filter buttons above the results; each opens a panel. */
export function FilterBar({ filters, subjects, onChange, id }) {
  const t = useT();
  const groups = useFilterGroups(filters, subjects, onChange);
  const [openKey, setOpenKey] = useState(null);
  const rootRef = useRef(null);
  const triggers = useRef({});

  useEffect(() => {
    if (!openKey) return undefined;
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpenKey(null);
    };
    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      triggers.current[openKey]?.focus();
      setOpenKey(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [openKey]);

  // A searchable panel puts the cursor in its search box.
  useEffect(() => {
    if (openKey) document.querySelector(`#${id}-${openKey} [data-autofocus]`)?.focus();
  }, [openKey, id]);

  return (
    <div ref={rootRef} id={id} role="group" aria-label={t("Filtrat")} className="flex flex-wrap gap-2">
      {groups.map((group) => {
        const open = openKey === group.key;
        return (
          <div key={group.key} className="relative">
            <Trigger
              group={group}
              open={open}
              controls={`${id}-${group.key}`}
              buttonRef={(el) => {
                triggers.current[group.key] = el;
              }}
              onClick={() => setOpenKey(open ? null : group.key)}
            />
            {open && (
              <div
                id={`${id}-${group.key}`}
                className="absolute left-0 top-full z-30 mt-2 w-80 max-w-[calc(100vw-3rem)] rounded-2xl border border-gray-200 bg-surface p-2 shadow-xl"
              >
                <OptionList
                  group={group}
                  listClassName="max-h-80 overflow-y-auto"
                  onPicked={() => {
                    setOpenKey(null);
                    triggers.current[group.key]?.focus();
                  }}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Phones: the same five filters on a full screen, like the menu. */
export function FilterScreen({ filters, subjects, onChange, onClose, onClear, resultCount, id }) {
  const t = useT();
  const groups = useFilterGroups(filters, subjects, onChange);
  const [openKey, setOpenKey] = useState(null);
  const ref = useRef(null);
  const active = activeFilterChips(filters, subjects).length > 0;

  useFocusTrap(true, ref, onClose);
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  return (
    <div ref={ref}>
      <div
        id={id}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        className="fixed inset-0 z-90 flex flex-col bg-surface"
      >
        <div className="flex h-17 shrink-0 items-center justify-between border-b border-gray-200 px-6">
          <h2 id={`${id}-title`} className="font-sans text-lg font-bold text-navy-900">
            {t("Filtrat")}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("Mbyll filtrat")}
            className="-mr-2 inline-flex h-11 w-11 items-center justify-center rounded-xl text-gray-600 hover:bg-gray-100"
          >
            <X className="h-6 w-6" aria-hidden />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-6 py-5">
          {groups.map((group) => {
            const open = openKey === group.key;
            return (
              <section key={group.key}>
                <Trigger
                  group={group}
                  open={open}
                  wide
                  controls={`${id}-${group.key}`}
                  onClick={() => setOpenKey(open ? null : group.key)}
                />
                {open && (
                  <div id={`${id}-${group.key}`} className="pt-2">
                    <OptionList group={group} onPicked={() => setOpenKey(null)} />
                  </div>
                )}
              </section>
            );
          })}
        </div>

        <div className="flex shrink-0 gap-3 border-t border-gray-200 px-6 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
          <button type="button" onClick={onClose} className="btn-primary min-h-[48px] flex-1 px-4">
            {resultCount == null ? t("Shiko materialet") : t("Shiko {n} materiale", { n: resultCount })}
          </button>
          {active && (
            <button type="button" onClick={onClear} className="btn-outline min-h-[48px] px-5">
              {t("Pastro")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
