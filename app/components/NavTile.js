"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useT } from "./Preferences";

/**
 * One section of the site: its name and one line on what it is for. The navbar's
 * menus and the home page use this same tile, so a section looks alike in both.
 */
export default function NavTile({ item, onNavigate }) {
  const t = useT();
  const Arrow = item.external ? ArrowUpRight : ArrowRight;
  const className =
    "group flex h-full flex-col rounded-2xl border border-gray-200 bg-surface p-4 transition-colors hover:border-burgundy-600/50 focus:outline-hidden focus-visible:ring-4 focus-visible:ring-burgundy-600/20 md:p-5";
  const body = (
    <>
      <span className="flex items-center justify-between gap-3 font-semibold text-navy-900 transition-colors group-hover:text-burgundy-600">
        {t(item.label)}
        <Arrow
          className="h-4 w-4 shrink-0 text-gray-400 transition-transform group-hover:translate-x-0.5 group-hover:text-burgundy-600"
          aria-hidden
        />
      </span>
      <span className="mt-1.5 block text-sm leading-relaxed text-gray-600">{t(item.text)}</span>
    </>
  );
  if (item.external) {
    return (
      <a href={item.href} target="_blank" rel="noopener noreferrer" className={className} onClick={onNavigate}>
        {body}
      </a>
    );
  }
  return (
    <Link href={item.href} className={className} onClick={onNavigate}>
      {body}
    </Link>
  );
}
