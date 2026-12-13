"use client";
import Link from "next/link";
import { NAV_GROUPS } from "../lib/navigation";
import { useT } from "./Preferences";

const INSTAGRAM_URL = "https://www.instagram.com/estudenti.hub";
const GITHUB_URL = "https://github.com/edonamulaj0/e-studenti";

const linkClass = "block py-1 text-white/80 transition-colors hover:text-white";
const headingClass = "mb-2 text-xs font-semibold uppercase tracking-widest text-white/60";

/** The same four sections as the navbar, then the legal pages and our other channels. */
export default function Footer() {
  const t = useT();
  return (
    <footer className="border-t border-white/10 bg-ink text-white">
      <div className="px-6 py-14 md:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-12 lg:grid-cols-[1fr_2fr]">
            <div className="max-w-sm">
              <Link href="/" className="flex items-center gap-3">
                <img
                  src="/logo-footer.webp"
                  alt=""
                  aria-hidden="true"
                  width={272}
                  height={384}
                  loading="lazy"
                  decoding="async"
                  className="h-12 w-auto shrink-0"
                />
                <span className="font-display text-3xl font-bold tracking-tight">E-Studenti</span>
              </Link>
              <p className="mt-4 text-sm leading-relaxed text-white/70">
                {t("Platformë komunitare për studentët e universiteteve dhe kolegjeve në Kosovë. Jo e lidhur zyrtarisht me asnjë universitet.")}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-8 text-sm sm:grid-cols-4">
              {NAV_GROUPS.map((group) => (
                <div key={group.key}>
                  <p className={headingClass}>
                    <Link href={group.href} className="hover:text-white">
                      {t(group.label)}
                    </Link>
                  </p>
                  <ul>
                    {group.links.map((link) => (
                      <li key={link.href}>
                        {link.external ? (
                          <a href={link.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
                            {t(link.label)}
                          </a>
                        ) : (
                          <Link href={link.href} className={linkClass}>
                            {t(link.label)}
                          </Link>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-12 flex flex-col gap-4 border-t border-white/10 pt-6 text-sm text-white/70 md:flex-row md:items-center md:justify-between">
            <p>© 2026 E-Studenti</p>
            <ul className="flex flex-wrap gap-x-6 gap-y-2">
              <li>
                <Link href="/privatesia" className="transition-colors hover:text-white">
                  {t("Politika e privatësisë")}
                </Link>
              </li>
              <li>
                <Link href="/kushtet" className="transition-colors hover:text-white">
                  {t("Kushtet e shërbimit")}
                </Link>
              </li>
              <li>
                <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-white">
                  Instagram
                </a>
              </li>
              <li>
                <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-white">
                  GitHub
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
