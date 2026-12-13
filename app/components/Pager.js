"use client";

import { useT } from "./Preferences";

/** Up to five page numbers around the current one. */
export function pageWindow(current, total) {
  const start = Math.max(1, Math.min(current - 2, total - 4));
  const end = Math.min(total, start + 4);
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

/**
 * Pages through a list that is already loaded. `summary` is the line on the
 * left ("Shfaqen 1-20 nga 47 …"); nothing renders when there is one page.
 */
export default function Pager({ page, totalPages, onChange, label, summary }) {
  const t = useT();
  if (totalPages <= 1) return null;
  return (
    <nav className="mt-8 flex flex-col items-center justify-between gap-4 sm:flex-row" aria-label={label}>
      <p className="text-sm font-semibold text-gray-600">{summary}</p>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => onChange(page - 1)}
          disabled={page <= 1}
          className="btn-outline min-h-[42px] px-4 py-2 disabled:opacity-40"
        >
          {t("Më parë")}
        </button>
        {pageWindow(page, totalPages).map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            className={`min-h-[42px] min-w-[42px] rounded-xl px-3 py-2 text-sm font-semibold transition-all ${
              n === page
                ? "bg-burgundy-600 text-white shadow-sm"
                : "border border-gray-200 bg-surface text-navy-900 hover:border-burgundy-600 hover:text-burgundy-600"
            }`}
            aria-current={n === page ? "page" : undefined}
          >
            {n}
          </button>
        ))}
        <button
          type="button"
          onClick={() => onChange(page + 1)}
          disabled={page >= totalPages}
          className="btn-outline min-h-[42px] px-4 py-2 disabled:opacity-40"
        >
          {t("Tjetra")}
        </button>
      </div>
    </nav>
  );
}
