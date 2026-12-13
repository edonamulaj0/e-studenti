"use client";

import { useT } from "./Preferences";

/**
 * The frame every content section shares (home page, Rreth nesh), so widths,
 * side padding and the space between sections never vary from page to page.
 */
export default function Section({ id, title, text, children, className = "" }) {
  const t = useT();
  return (
    <section id={id} className={`scroll-mt-24 px-6 py-16 md:px-12 md:py-24 ${className}`}>
      <div className="mx-auto max-w-7xl">
        {title && (
          <div className="mb-10 max-w-2xl md:mb-12">
            <h2 className="font-display text-3xl font-bold leading-tight text-navy-900 md:text-4xl">{t(title)}</h2>
            {text && <p className="mt-3 text-base leading-relaxed text-gray-600 md:text-lg">{t(text)}</p>}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}
