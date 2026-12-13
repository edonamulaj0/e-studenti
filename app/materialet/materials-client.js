"use client";

import { useCallback, useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { FileText, LayoutGrid, List, MessageSquarePlus, Search, SlidersHorizontal, X } from "lucide-react";
import MaterialGrid from "../components/MaterialGrid";
import { EMPTY_FILTERS, FilterBar, FilterScreen, activeFilterChips } from "./FilterBar";
import { assignMaterialSlugs } from "../lib/material-slug";
import { WORKER_URL } from "../lib/worker-url";
import { useClientValue, useLocationSearch } from "../lib/use-client";
import { normalizeMaterial } from "../lib/material-view";
import { matchesSearch } from "../lib/search-text";
import { universityShort } from "../lib/placement";
import { useLang, useT } from "../components/Preferences";

const PAGE_SIZE = 24;

function readSavedView() {
  try {
    return localStorage.getItem("estudenti-view") === "list" ? "list" : "grid";
  } catch {
    return "grid"; // storage can be unavailable
  }
}

export default function MaterialsClient({ initialData = null }) {
  const t = useT();
  const lang = useLang();
  const [materials, setMaterials] = useState(() =>
    (initialData?.materials || initialData?.entries || []).map(normalizeMaterial)
  );
  const [loading, setLoading] = useState(!initialData);
  const [hasLoaded, setHasLoaded] = useState(Boolean(initialData));
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [subjects, setSubjects] = useState([]);
  const [selectedSort, setSelectedSort] = useState("newest");
  const [page, setPage] = useState(() => Number(initialData?.pagination?.page) || 1);
  const [pagination, setPagination] = useState(
    initialData?.pagination || {
      page: 1,
      limit: PAGE_SIZE,
      total: 0,
      totalPages: 1,
      hasNextPage: false,
    }
  );
  const [availableTypeCounts, setAvailableTypeCounts] = useState(
    initialData?.typeCounts || {}
  );
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [suggestOpen, setSuggestOpen] = useState(false);
  // The grid/list choice is kept in this browser; prerendering uses the grid.
  const savedView = useClientValue(readSavedView, "grid");
  const [viewChoice, setViewChoice] = useState(null);
  const view = viewChoice ?? savedView;

  const setView = (next) => {
    setViewChoice(next);
    try {
      localStorage.setItem("estudenti-view", next);
    } catch {
      /* ignore */
    }
  };

  // A link can open the list already filtered. Read once, after hydration:
  // the address changes later as filters are picked.
  const search = useLocationSearch();
  const [urlApplied, setUrlApplied] = useState(false);
  if (!urlApplied && search !== null) {
    setUrlApplied(true);
    const params = new URLSearchParams(search);
    const list = (name) => (params.get(name) || "").split(",").map((v) => v.trim()).filter(Boolean);
    const sort = params.get("sort") || "newest";
    const q = params.get("q") || "";
    setFilters({
      universities: list("university"),
      faculties: list("faculty").map((v) => v.toUpperCase()),
      types: list("type"),
      levels: list("niveli"),
      subjects: list("subjects"),
    });
    setSelectedSort(["views", "downloads", "helpful"].includes(sort) ? sort : "newest");
    if (q) setSearchTerm(q);
    setPage(1);
  }

  useEffect(() => {
    fetch(`${WORKER_URL}/?action=subjects`)
      .then((res) => (res.ok ? res.json() : { subjects: [] }))
      .then((data) => setSubjects(data.subjects || []))
      .catch(() => {});
  }, []);

  const materialsWithSlugs = useMemo(
    () => assignMaterialSlugs(materials),
    [materials]
  );

  const loadMaterials = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        action: "materials",
        page: String(page),
        limit: String(PAGE_SIZE),
      });
      if (searchTerm.trim()) params.set("q", searchTerm.trim());
      if (filters.universities.length) params.set("university", filters.universities.join(","));
      if (filters.faculties.length) params.set("faculty", filters.faculties.join(","));
      if (filters.types.length) params.set("type", filters.types.join(","));
      if (filters.levels.length) params.set("niveli", filters.levels.join(","));
      if (filters.subjects.length) params.set("subjects", filters.subjects.join(","));
      if (["views", "downloads", "helpful"].includes(selectedSort)) {
        params.set("sort", selectedSort);
      }

      const res = await fetch(`${WORKER_URL}/?${params.toString()}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Fetch failed");
      setMaterials((data.materials || data.entries || []).map(normalizeMaterial));
      setAvailableTypeCounts(data.typeCounts || {});
      setPagination(
        data.pagination || {
          page,
          limit: PAGE_SIZE,
          total: 0,
          totalPages: 1,
          hasNextPage: false,
        }
      );
    } catch {
      setError("Nuk mund të ngarkohen materialet. Provoni përsëri.");
    } finally {
      setLoading(false);
      setHasLoaded(true);
    }
  }, [page, searchTerm, filters, selectedSort]);

  useEffect(() => {
    const timeout = window.setTimeout(loadMaterials, 250);
    return () => window.clearTimeout(timeout);
  }, [loadMaterials]);

  const filteredMaterials = materialsWithSlugs;

  const syncUrl = (next) => {
    const params = new URLSearchParams();
    if (next.universities.length) params.set("university", next.universities.join(","));
    if (next.faculties.length) params.set("faculty", next.faculties.join(","));
    if (next.types.length) params.set("type", next.types.join(","));
    if (next.levels.length) params.set("niveli", next.levels.join(","));
    if (next.subjects.length) params.set("subjects", next.subjects.join(","));
    const query = params.toString();
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
  };

  // Filters apply as soon as they are picked (the list reloads after a short pause).
  const updateFilters = (next) => {
    setFilters(next);
    setPage(1);
    syncUrl(next);
  };

  const clearFilters = () => updateFilters(EMPTY_FILTERS);

  const chips = activeFilterChips(filters, subjects);
  const activeFilterCount = chips.length;
  const removeChip = (chip) =>
    updateFilters({ ...filters, [chip.key]: filters[chip.key].filter((value) => value !== chip.value) });

  // Subjects that match what is typed, offered as a filter ("Anat…" → Anatomi · UP).
  const suggestions = useMemo(() => {
    const q = searchTerm.trim();
    if (q.length < 2) return [];
    return subjects
      .filter((s) => !filters.subjects.includes(s.slug) && matchesSearch(q, s.name))
      .slice(0, 5);
  }, [searchTerm, subjects, filters.subjects]);
  const pickSubject = (subject) => {
    updateFilters({ ...filters, subjects: [...filters.subjects, subject.slug] });
    setSearchTerm("");
    setPage(1);
    setSuggestOpen(false);
  };

  const runSearch = () => {
    setPage(1);
    loadMaterials();
  };

  const totalPages = Math.max(1, Number(pagination.totalPages || 1));
  const currentPage = Math.min(Math.max(1, Number(pagination.page || page)), totalPages);

  const goToPage = (nextPage) => {
    const clamped = Math.min(Math.max(1, nextPage), totalPages);
    if (clamped === currentPage) return;
    setPage(clamped);
    window.setTimeout(() => {
      document
        .getElementById("material-results")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  };

  const pageNumbers = useMemo(() => {
    const start = Math.max(1, currentPage - 2);
    const end = Math.min(totalPages, start + 4);
    return Array.from({ length: end - start + 1 }, (_, index) => start + index);
  }, [currentPage, totalPages]);

  if (loading && !hasLoaded) {
    return (
      <div className="page-shell" role="status" aria-busy="true">
        <span className="sr-only">{t("Duke ngarkuar materialet…")}</span>
        <div className="section-shell" aria-hidden="true">
          <div className="mb-10 max-w-3xl space-y-4">
            <div className="h-8 w-32 rounded-full bg-gray-200 motion-safe:animate-pulse" />
            <div className="h-12 w-2/3 rounded-lg bg-gray-200 motion-safe:animate-pulse" />
            <div className="h-5 w-full max-w-xl rounded-lg bg-gray-200 motion-safe:animate-pulse" />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-36 rounded-3xl bg-gray-200/70 motion-safe:animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error && !hasLoaded) {
    return (
      <div className="page-shell">
        <div className="surface-card mx-auto max-w-2xl p-10 text-center">
          <FileText className="mx-auto mb-5 h-16 w-16 text-burgundy-600" />
          <h1 className="mb-4 font-display text-4xl font-bold text-navy-900">
            {t("Materialet")}
          </h1>
          <p className="mb-6 text-gray-600">{t(error)}</p>
          <button
            type="button"
            onClick={loadMaterials}
            className="btn-primary"
          >
            {t("Provo përsëri")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-shell">
      <div className="section-shell">
        <header className="mb-5 max-w-3xl">
          <h1 className="page-title mb-2 text-3xl! leading-9! md:text-4xl! md:leading-10!">{t("Materialet")}</h1>
          <p className="page-subtitle mb-3 max-w-2xl text-base! leading-6!">
            {t("Shënime, ushtrime dhe provime nga studentët, për çdo lëndë.")}
          </p>
          <div className="flex flex-wrap items-center gap-3 text-sm font-semibold text-gray-600">
            <span className="rounded-full bg-surface px-3 py-1 shadow-sm">
              {t("{n} materiale", { n: pagination.total })}
            </span>
            <span className="rounded-full bg-navy-100 px-3 py-1 text-navy-800">
              {t("Faqja {page} / {total}", { page: currentPage, total: totalPages })}
            </span>
          </div>
        </header>

        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center">
          <div
            className="relative min-w-0 flex-1"
            onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setSuggestOpen(false)}
          >
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" aria-hidden />
            <input
              type="search"
              placeholder={t("Kërko materiale ose lëndë…")}
              aria-label={t("Kërko materiale")}
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
                setSuggestOpen(true);
              }}
              onFocus={() => setSuggestOpen(true)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  setSuggestOpen(false);
                  runSearch();
                }
                if (e.key === "Escape") setSuggestOpen(false);
              }}
              className="input-srh min-h-[48px] w-full pl-11"
            />
            {suggestOpen && suggestions.length > 0 && (
              <div
                id="subject-suggestions"
                className="absolute inset-x-0 top-full z-30 mt-2 rounded-2xl border border-gray-200 bg-surface p-2 shadow-xl"
              >
                <p className="px-3 pb-1 pt-2 text-xs font-bold uppercase tracking-wider text-gray-500">
                  {t("Filtro sipas lëndës")}
                </p>
                <ul>
                  {suggestions.map((subject) => (
                    <li key={subject.slug}>
                      <button
                        type="button"
                        onClick={() => pickSubject(subject)}
                        className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm hover:bg-navy-100/50"
                      >
                        <span className="font-semibold text-navy-900">{subject.name}</span>
                        <span className="shrink-0 text-xs text-gray-600">{universityShort(subject.university)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <select
              value={selectedSort}
              onChange={(e) => {
                setSelectedSort(e.target.value);
                setPage(1);
              }}
              className="input-srh min-h-[48px] min-w-0 flex-1 text-sm sm:w-48 sm:flex-none"
              aria-label={t("Rendit sipas")}
            >
              <option value="newest">{t("Më të rejat")}</option>
              <option value="views">{t("Më të shikuarat")}</option>
              <option value="downloads">{t("Më të shkarkuarat")}</option>
              <option value="helpful">{t("Më të dobishmet")}</option>
            </select>
            <div role="group" aria-label={t("Pamja")} className="inline-flex shrink-0 rounded-xl border border-gray-200 bg-surface p-1">
              {[
                ["grid", LayoutGrid, "Kartela"],
                ["list", List, "Listë"],
              ].map(([value, Icon, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={view === value}
                  aria-label={t(label)}
                  title={t(label)}
                  onClick={() => setView(value)}
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-lg transition-colors ${
                    view === value ? "bg-navy-100 text-navy-900" : "text-gray-500 hover:text-navy-900"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mb-4">
          <div className="hidden lg:block">
            <FilterBar id="filters-bar" filters={filters} subjects={subjects} onChange={updateFilters} />
          </div>
          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            className="btn-outline min-h-[48px] w-full justify-center lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden />
            {t("Filtrat")}
            {activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
          </button>
          {filtersOpen && (
            <FilterScreen
              id="filters-screen"
              filters={filters}
              subjects={subjects}
              onChange={updateFilters}
              onClear={clearFilters}
              onClose={() => setFiltersOpen(false)}
              resultCount={loading ? null : pagination.total}
            />
          )}
        </div>

        <div id="material-results" className="scroll-mt-28">
          {chips.length > 0 && (
            <ul className="mb-4 flex flex-wrap items-center gap-2" aria-label={t("Filtrat aktivë")}>
              {chips.map((chip) => (
                <li key={`${chip.key}:${chip.value}`}>
                  <button
                    type="button"
                    onClick={() => removeChip(chip)}
                    aria-label={t("Hiq {label}", { label: t(chip.label) })}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-burgundy-50 px-3 py-1 text-sm font-semibold text-burgundy-600 hover:bg-burgundy-600 hover:text-white"
                  >
                    {t(chip.label)}
                    <X className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </li>
              ))}
              {chips.length > 1 && (
                <li>
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="min-h-[36px] px-2 text-sm font-semibold text-gray-600 underline-offset-4 hover:text-navy-900 hover:underline"
                  >
                    {t("Pastro të gjitha")}
                  </button>
                </li>
              )}
            </ul>
          )}
          <p className="sr-only" role="status" aria-live="polite">
            {loading ? t("Duke përditësuar rezultatet…") : t("{n} materiale u gjetën.", { n: pagination.total })}
          </p>
          {loading && hasLoaded && (
            <div className="mb-6 rounded-2xl border border-gray-200 bg-surface/80 p-4 text-sm font-semibold text-gray-600 shadow-sm">
              {t("Duke përditësuar rezultatet...")}
            </div>
          )}
          {error && hasLoaded && (
            <div className="mb-6 rounded-2xl border border-burgundy-600/20 bg-burgundy-50 p-4 text-sm font-semibold text-burgundy-600">
              {t(error)}
            </div>
          )}
          {filteredMaterials.length === 0 ? (
            <div className="surface-card mx-auto max-w-xl p-10 text-center">
              <FileText className="mx-auto mb-6 h-16 w-16 text-gray-500" />
              <h3 className="mb-2 text-2xl font-semibold text-navy-900">
                {t("Nuk ka të dhëna")}
              </h3>
              <p className="text-gray-600">
                {t("Provoni të ndryshoni kriteret e kërkimit.")}
              </p>
              {searchTerm.trim() && !loading && (
                <div className="mt-6 border-t border-gray-200 pt-6">
                  <p className="text-gray-700">
                    {t("Nuk e gjetët “{q}”? Kërkojeni — dikush mund ta ketë dhe ta ngarkojë.", { q: searchTerm.trim() })}
                  </p>
                  <Link
                    href={`/kerkesat?kerko=${encodeURIComponent(searchTerm.trim())}`}
                    className="btn-primary mt-4 inline-flex min-h-[44px] items-center gap-2 px-5 py-2"
                  >
                    <MessageSquarePlus className="h-4 w-4" aria-hidden />
                    {t("Kërkojeni")}
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <MaterialGrid materials={filteredMaterials} view={view} columns="sm:grid-cols-2 xl:grid-cols-3" />
          )}
          {pagination.total > 0 && (
            <nav
              className="mt-10 flex flex-col items-center justify-between gap-4 sm:flex-row"
              aria-label={t("Faqosja e materialeve")}
            >
              <p className="text-sm font-semibold text-gray-600">
                {t("Shfaqen {from}-{to} nga {total} materiale", {
                  from: (currentPage - 1) * PAGE_SIZE + 1,
                  to: Math.min(currentPage * PAGE_SIZE, pagination.total),
                  total: pagination.total,
                })}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage <= 1 || loading}
                  className="btn-outline min-h-[42px] px-4 py-2 disabled:opacity-40"
                >
                  {t("Më parë")}
                </button>
                {pageNumbers.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => goToPage(item)}
                    disabled={loading}
                    className={`min-h-[42px] min-w-[42px] rounded-xl px-3 py-2 text-sm font-semibold transition-all ${
                      item === currentPage
                        ? "bg-burgundy-600 text-white shadow-sm"
                        : "border border-gray-200 bg-surface text-navy-900 hover:border-burgundy-600 hover:text-burgundy-600"
                    }`}
                    aria-current={item === currentPage ? "page" : undefined}
                  >
                    {item}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={currentPage >= totalPages || loading}
                  className="btn-outline min-h-[42px] px-4 py-2 disabled:opacity-40"
                >
                  {lang === "en" ? "Next" : "Tjetër"}
                </button>
              </div>
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
