"use client";

/**
 * The moderation panel's own small design system: compact buttons, cards with
 * a footer row for actions, empty and loading states. Every section uses these,
 * so actions always sit in the same place and look the same.
 */

const base =
  "inline-flex min-h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50";

export const BTN = {
  primary: `${base} bg-ink text-white hover:bg-ink-soft dark:bg-navy-900 dark:text-ink dark:hover:bg-navy-800`,
  success: `${base} bg-success-green text-white hover:opacity-90`,
  danger: `${base} bg-burgundy-600 text-white hover:bg-burgundy-700`,
  outline: `${base} border border-gray-300 bg-surface text-navy-900 hover:bg-gray-100`,
  dangerOutline: `${base} border border-burgundy-600/40 bg-surface text-burgundy-600 hover:bg-burgundy-50`,
  icon: "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-300 bg-surface text-navy-900 hover:bg-gray-100 disabled:opacity-40",
};

export const INPUT =
  "min-h-9 w-full rounded-lg border border-gray-300 bg-surface px-3 py-1.5 text-sm text-navy-900 placeholder:text-gray-500 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20";

const TONES = {
  default: "border-gray-200",
  warning: "border-warning-amber/50",
  danger: "border-burgundy-600/50 ring-1 ring-burgundy-600/15",
};

/** A list item: `children` is the body; `actions` go in a footer row, right-aligned. */
export function Card({ tone = "default", actions, aside, children }) {
  return (
    <article className={`overflow-hidden rounded-xl border bg-surface shadow-sm ${TONES[tone] || TONES.default}`}>
      <div className="p-4 md:p-5">{children}</div>
      {actions && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-200 bg-gray-50 px-4 py-2.5 md:px-5">
          <div className="min-w-0 flex-1 text-xs text-gray-600">{aside}</div>
          <div className="flex flex-wrap items-center justify-end gap-2">{actions}</div>
        </div>
      )}
    </article>
  );
}

/** Small uppercase line above a card's title: id, date, file type. */
export function Meta({ children }) {
  return <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">{children}</p>;
}

export function Badge({ tone = "neutral", children }) {
  const tones = {
    neutral: "bg-gray-100 text-navy-800",
    warning: "bg-warning-amber/15 text-warning-text",
    danger: "bg-burgundy-600 text-white",
    success: "bg-success-green/10 text-success-text",
    info: "bg-info-blue/10 text-info-text",
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold ${tones[tone] || tones.neutral}`}>
      {children}
    </span>
  );
}

export function EmptyState({ icon: Icon, title, text }) {
  return (
    <div className="rounded-xl border border-dashed border-gray-300 bg-surface px-6 py-12 text-center">
      {Icon && <Icon className="mx-auto mb-3 h-10 w-10 text-gray-400" aria-hidden />}
      <h2 className="font-bold text-navy-900">{title}</h2>
      {text && <p className="mt-1 text-sm text-gray-600">{text}</p>}
    </div>
  );
}

export function LoadingRows({ count = 3, height = "h-28" }) {
  return (
    <div className="grid gap-3" aria-busy="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={`${height} animate-pulse rounded-xl border border-gray-200 bg-surface`} />
      ))}
    </div>
  );
}

export function Notice({ tone = "error", children }) {
  const cls =
    tone === "error"
      ? "border-burgundy-600/25 bg-burgundy-50 text-burgundy-600"
      : "border-success-green/30 bg-success-green/10 text-success-text";
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`mb-4 rounded-lg border px-4 py-3 text-sm font-semibold ${cls}`}>
      {children}
    </p>
  );
}

/** "UP · FIEK · Fizika 2": the parts that exist, joined. */
export const joinMeta = (...parts) => parts.filter((part) => part && part !== "//").join(" · ");
