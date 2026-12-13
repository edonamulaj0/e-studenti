"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, LogOut, Menu, RefreshCw, X } from "lucide-react";
import ModalOverlay from "../../components/ModalOverlay";
import PreferenceControls from "../../components/PreferenceControls";
import { useT } from "../../components/Preferences";
import { logout } from "../../lib/auth";

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-2.5 text-white">
      <img src="/logo-color.svg" alt="" aria-hidden="true" width={8268} height={11693} className="h-8 w-8 shrink-0 brightness-0 invert" />
      <span className="leading-tight">
        <span className="block font-display text-lg font-bold">E-Studenti</span>
        <span className="block text-[11px] font-semibold uppercase tracking-widest text-white/60">Moderimi</span>
      </span>
    </Link>
  );
}

function SectionNav({ groups, active, onSelect }) {
  const t = useT();
  return (
    <nav aria-label={t("Seksionet e moderimit")} className="grid gap-6">
      {groups.map((group) => (
        <div key={group.label}>
          <p className="mb-1.5 px-3 text-[11px] font-bold uppercase tracking-widest text-white/45">{t(group.label)}</p>
          <ul className="grid gap-0.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              const current = item.key === active;
              return (
                <li key={item.key}>
                  <button
                    type="button"
                    onClick={() => onSelect(item.key)}
                    aria-current={current ? "page" : undefined}
                    className={`relative flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-semibold transition-colors ${
                      current ? "bg-white/12 text-white" : "text-white/70 hover:bg-white/6 hover:text-white"
                    }`}
                  >
                    {current && <span className="absolute inset-y-1.5 left-0 w-1 rounded-full bg-burgundy-500" aria-hidden />}
                    <Icon className="h-4 w-4 shrink-0" aria-hidden />
                    <span className="flex-1 truncate">{t(item.label)}</span>
                    {item.count > 0 && (
                      <span
                        className={`min-w-6 rounded-full px-1.5 py-0.5 text-center text-xs font-bold ${
                          item.attention ? "bg-warning-amber text-ink" : "bg-white/12 text-white/80"
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/**
 * The moderation panel's frame: a dark sidebar with the sections grouped by
 * purpose (a sheet on phones), a top bar, and the current section's title.
 */
export default function AdminShell({ groups, active, onSelect, user, onRefresh, refreshing, children }) {
  const t = useT();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const current = groups.flatMap((g) => g.items).find((item) => item.key === active);
  const attention = groups.flatMap((g) => g.items).reduce((sum, item) => sum + (item.attention ? item.count : 0), 0);

  const select = (key) => {
    setMenuOpen(false);
    onSelect(key);
  };

  const signOut = async () => {
    if (await logout()) router.push("/");
  };

  const footer = (
    <div className="grid gap-1 border-t border-white/10 pt-4">
      {user && (
        <p className="truncate px-3 pb-1 text-xs text-white/60">
          {`${user.name || ""} ${user.surname || ""}`.trim() || user.email}
        </p>
      )}
      <Link href="/" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold text-white/70 hover:bg-white/6 hover:text-white">
        <ArrowLeft className="h-4 w-4" aria-hidden />
        {t("Kthehu te faqja")}
      </Link>
      <button type="button" onClick={signOut} className="flex items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-semibold text-white/70 hover:bg-white/6 hover:text-white">
        <LogOut className="h-4 w-4" aria-hidden />
        {t("Dil")}
      </button>
    </div>
  );

  return (
    <div className="flex min-h-dvh bg-gray-100 dark:bg-cream-50">
      {/* Sidebar: wide screens */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-8 overflow-y-auto bg-ink px-3 py-5 lg:flex">
        <div className="px-3">
          <Brand />
        </div>
        <div className="flex-1">
          <SectionNav groups={groups} active={active} onSelect={select} />
        </div>
        {footer}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <div className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-gray-200 bg-surface/95 px-4 backdrop-blur md:px-8">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-semibold text-navy-900 lg:hidden"
            aria-haspopup="dialog"
          >
            <Menu className="h-4 w-4" aria-hidden />
            {t("Seksionet")}
            {attention > 0 && <span className="rounded-full bg-warning-amber px-1.5 text-xs font-bold text-ink">{attention}</span>}
          </button>
          <p className="hidden text-sm text-gray-600 lg:block">
            {t("Moderimi")} <span className="mx-1 text-gray-400">/</span>
            <span className="font-semibold text-navy-900">{current ? t(current.label) : ""}</span>
          </p>
          <div className="ml-auto">
            <PreferenceControls />
          </div>
        </div>

        {/* Section */}
        <div className="flex-1 px-4 py-6 md:px-8 md:py-8">
          <div className="mx-auto max-w-5xl">
            <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="text-2xl font-bold text-navy-900">{current ? t(current.label) : ""}</h1>
                {current?.description && <p className="mt-1 max-w-2xl text-sm text-gray-600">{t(current.description)}</p>}
              </div>
              {onRefresh && (
                <button
                  type="button"
                  onClick={onRefresh}
                  disabled={refreshing}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-gray-300 bg-surface px-3 py-1.5 text-sm font-semibold text-navy-900 hover:bg-gray-100 disabled:opacity-50"
                >
                  <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} aria-hidden />
                  {t("Rifresko")}
                </button>
              )}
            </header>
            {children}
          </div>
        </div>
      </div>

      {/* Sections: phones and tablets */}
      <ModalOverlay open={menuOpen} onClose={() => setMenuOpen(false)} className="justify-start! p-0!">
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t("Seksionet e moderimit")}
          onClick={(e) => e.stopPropagation()}
          className="flex h-dvh w-72 max-w-[85vw] flex-col gap-6 self-stretch overflow-y-auto bg-ink px-3 py-5"
        >
          <div className="flex items-center justify-between px-3">
            <Brand />
            <button type="button" onClick={() => setMenuOpen(false)} aria-label={t("Mbyll")} className="rounded-lg p-2 text-white/70 hover:bg-white/10 hover:text-white">
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>
          <div className="flex-1">
            <SectionNav groups={groups} active={active} onSelect={select} />
          </div>
          {footer}
        </div>
      </ModalOverlay>
    </div>
  );
}
