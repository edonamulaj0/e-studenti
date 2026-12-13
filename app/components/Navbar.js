"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, ArrowUpRight, ChevronDown, LogOut, Menu, X } from "lucide-react";
import { fetchCurrentUser, logout } from "../lib/auth";
import { useFocusTrap } from "../lib/use-focus-trap";
import { ACCOUNT_LINKS, NAV_GROUPS, groupIsActive } from "../lib/navigation";
import NavTile from "./NavTile";
import PreferenceControls from "./PreferenceControls";
import { useT } from "./Preferences";

const initialsOf = (user) =>
  [user?.name, user?.surname]
    .map((part) => (part || "").trim().charAt(0))
    .join("")
    .toUpperCase() || "?";

export default function Navbar() {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  // Desktop: the open menu, a group key or "account"; only one is open at a time.
  const [openKey, setOpenKey] = useState(null);
  const [user, setUser] = useState(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [logoutFailed, setLogoutFailed] = useState(false);
  const navRef = useRef(null);
  const mobileRef = useRef(null);
  const closeTimer = useRef(null);
  const focusFirst = useRef(false);

  // Mobile menu behaves like a dialog: focus moves in, Tab stays inside,
  // Escape closes it, and focus returns to the button that opened it.
  useFocusTrap(mobileOpen, mobileRef, () => setMobileOpen(false));

  useEffect(() => {
    const syncAuth = () => fetchCurrentUser().then((u) => setUser(u || null));
    syncAuth();
    window.addEventListener("srh-auth-change", syncAuth);
    return () => window.removeEventListener("srh-auth-change", syncAuth);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileOpen]);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // An open desktop menu closes on Escape (focus goes back to its button) and on
  // a click anywhere outside the bar. A menu opened from the keyboard moves focus
  // to its first link.
  useEffect(() => {
    if (!openKey) return undefined;
    if (focusFirst.current) {
      focusFirst.current = false;
      document.querySelector(`#menu-${openKey} a, #menu-${openKey} button`)?.focus();
    }
    const onKey = (event) => {
      if (event.key !== "Escape") return;
      document.getElementById(`trigger-${openKey}`)?.focus();
      setOpenKey(null);
    };
    const onPointer = (event) => {
      if (!navRef.current?.contains(event.target)) setOpenKey(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [openKey]);

  const closeAll = () => {
    clearTimeout(closeTimer.current);
    setOpenKey(null);
    setMobileOpen(false);
  };

  // A mouse opens a menu by hovering; touch and keyboard open it with a click.
  const hoverOpen = (key) => (event) => {
    if (event.pointerType !== "mouse") return;
    clearTimeout(closeTimer.current);
    setOpenKey(key);
  };
  const hoverClose = (event) => {
    if (event.pointerType !== "mouse") return;
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpenKey(null), 160);
  };
  const toggle = (key) => (event) => {
    if (event.detail === 0) focusFirst.current = true;
    // A mouse has already opened it by hovering, so its click must not close it again.
    if (event.nativeEvent?.pointerType === "mouse") {
      clearTimeout(closeTimer.current);
      setOpenKey(key);
      return;
    }
    setOpenKey((current) => (current === key ? null : key));
  };

  const doLogout = async () => {
    setLogoutFailed(false);
    if (await logout()) {
      closeAll();
      router.push("/");
    } else {
      setLogoutFailed(true);
    }
  };

  const accountLinks = ACCOUNT_LINKS.filter((link) => !link.moderator || user?.is_moderator);
  const solid = isScrolled || openKey;

  const triggerClass = (active, open) =>
    [
      "inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full text-sm font-semibold transition-colors",
      open
        ? "bg-surface text-navy-900 shadow-sm"
        : active
          ? "text-burgundy-600"
          : "text-navy-800 hover:bg-surface/80 hover:text-navy-900",
    ].join(" ");

  return (
    <nav
      ref={navRef}
      aria-label={t("Kryesore")}
      onPointerLeave={hoverClose}
      className={`sticky top-0 z-50 w-full border-b transition-colors duration-300 ${
        solid
          ? "border-gray-200/80 bg-cream-50/95 shadow-sm backdrop-blur-xl"
          : "border-transparent bg-cream-50/70 backdrop-blur-md"
      }`}
    >
      <div className="px-6 md:px-12">
        <div className="relative mx-auto flex h-17 max-w-7xl items-center justify-between md:h-20">
          <Link href="/" className="flex items-center gap-3 leading-tight text-navy-900" onClick={closeAll}>
            <img
              src="/logo-color.svg"
              alt=""
              aria-hidden="true"
              width={8268}
              height={11693}
              className="h-10 w-10 shrink-0 md:h-12 md:w-12 dark:brightness-0 dark:invert"
            />
            <span className="whitespace-nowrap font-display text-2xl font-bold tracking-tight md:text-3xl">
              E-Studenti
            </span>
          </Link>

          {/* desktop: four sections, then preferences and the account */}
          <div className="hidden items-center gap-1 xl:flex">
            {/* Each section name goes to its own page; hovering it, or the arrow beside it, opens its panel. */}
            {NAV_GROUPS.map((group) => {
              const open = openKey === group.key;
              const active = groupIsActive(group, pathname);
              return (
                <div
                  key={group.key}
                  onPointerEnter={hoverOpen(group.key)}
                  className={triggerClass(active, open)}
                >
                  <Link
                    href={group.href}
                    onClick={closeAll}
                    aria-current={pathname === group.href ? "page" : undefined}
                    className="flex min-h-[44px] items-center pl-4"
                  >
                    {t(group.label)}
                  </Link>
                  <button
                    id={`trigger-${group.key}`}
                    type="button"
                    aria-expanded={open}
                    aria-controls={`menu-${group.key}`}
                    aria-label={t("Hap {label}", { label: t(group.label) })}
                    onClick={toggle(group.key)}
                    className="flex min-h-[44px] items-center pl-1.5 pr-3"
                  >
                    <ChevronDown
                      className={`h-4 w-4 text-gray-500 transition-transform ${open ? "rotate-180" : ""}`}
                      aria-hidden
                    />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="hidden items-center gap-3 xl:flex">
            <PreferenceControls />
            {user ? (
              <div className="relative">
                <button
                  id="trigger-account"
                  type="button"
                  aria-expanded={openKey === "account"}
                  aria-controls="menu-account"
                  onPointerEnter={hoverOpen("account")}
                  onClick={toggle("account")}
                  className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-sm font-semibold transition-colors ${
                    openKey === "account"
                      ? "border-gray-200 bg-surface text-navy-900 shadow-sm"
                      : "border-gray-200 bg-surface/80 text-navy-800 hover:text-navy-900"
                  }`}
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-burgundy-600 text-xs font-bold text-white">
                    {initialsOf(user)}
                  </span>
                  <span className="max-w-[8rem] truncate">{user.name || t("Llogaria ime")}</span>
                  <ChevronDown
                    className={`h-4 w-4 text-gray-500 transition-transform ${openKey === "account" ? "rotate-180" : ""}`}
                    aria-hidden
                  />
                </button>
                {openKey === "account" && (
                  <div
                    id="menu-account"
                    className="absolute right-0 top-full mt-2 w-72 rounded-2xl border border-gray-200 bg-surface p-2 shadow-lg"
                  >
                    <div className="border-b border-gray-200 px-3 pb-3 pt-2">
                      <p className="truncate font-semibold text-navy-900">
                        {[user.name, user.surname].filter(Boolean).join(" ")}
                      </p>
                      <p className="truncate text-sm text-gray-500">{user.email}</p>
                    </div>
                    <ul className="py-1">
                      {accountLinks.map((link) => (
                        <li key={link.href}>
                          <Link
                            href={link.href}
                            onClick={closeAll}
                            className={`flex min-h-[44px] items-center rounded-xl px-3 text-sm font-semibold transition-colors hover:bg-cream-50 hover:text-burgundy-600 ${
                              pathname === link.href ? "text-burgundy-600" : "text-navy-800"
                            }`}
                          >
                            {t(link.label)}
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <div className="border-t border-gray-200 pt-1">
                      <button
                        type="button"
                        onClick={doLogout}
                        className="flex min-h-[44px] w-full items-center gap-2 rounded-xl px-3 text-sm font-semibold text-navy-800 transition-colors hover:bg-cream-50 hover:text-burgundy-600"
                      >
                        <LogOut className="h-4 w-4" aria-hidden />
                        {t("Dil")}
                      </button>
                      {logoutFailed && (
                        <p role="alert" className="px-3 pb-2 text-xs text-burgundy-600">
                          {t("Dalja dështoi. Kontrolloni lidhjen dhe provoni përsëri.")}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link href="/llogaria/regjistrohu" className="btn-primary min-h-[44px] whitespace-nowrap px-5 py-2">
                {t("Hyr / Regjistrohu")}
              </Link>
            )}
          </div>

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="absolute right-0 top-1/2 z-80 -translate-y-1/2 rounded-xl p-2.5 text-navy-900 transition-colors hover:bg-surface focus:outline-hidden focus:ring-4 focus:ring-burgundy-600/15 xl:hidden"
            aria-label={mobileOpen ? t("Mbyll menunë") : t("Hap menunë")}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
          >
            {mobileOpen ? <X className="h-7 w-7" /> : <Menu className="h-7 w-7" />}
          </button>
        </div>
      </div>

      {/* desktop: the open section, the full width of the bar */}
      {NAV_GROUPS.map(
        (group) =>
          openKey === group.key && (
            <div
              key={group.key}
              id={`menu-${group.key}`}
              className="absolute inset-x-0 top-full hidden border-b border-gray-200 bg-cream-50 shadow-lg xl:block"
            >
              <div className="px-6 md:px-12">
                <div className="mx-auto grid max-w-7xl grid-cols-[1fr_2fr] gap-12 py-8">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-burgundy-600">{t(group.audience)}</p>
                    <p className="mt-2 font-display text-3xl font-bold text-navy-900">{t(group.label)}</p>
                    <p className="mt-3 max-w-sm text-sm leading-relaxed text-gray-600">{t(group.text)}</p>
                    <Link
                      href={group.href}
                      onClick={closeAll}
                      className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-burgundy-600 hover:underline"
                    >
                      {t("Gjithçka te {label}", { label: t(group.label) })}
                      <ArrowRight className="h-4 w-4" aria-hidden />
                    </Link>
                  </div>
                  <ul className={`grid auto-rows-fr gap-3 ${group.links.length > 4 ? "grid-cols-3" : "grid-cols-2"}`}>
                    {group.links.map((link) => (
                      <li key={link.href}>
                        <NavTile item={link} onNavigate={closeAll} />
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )
      )}

      {mobileOpen && (
        <div id="mobile-navigation" ref={mobileRef} className="fixed inset-0 z-90 xl:hidden">
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t("Menyja")}
            className="flex h-dvh flex-col bg-cream-50"
          >
            {/* the same bar as the page, so the menu opens in place */}
            <div className="shrink-0 border-b border-gray-200 px-6 md:px-12">
              <div className="mx-auto flex h-17 max-w-7xl items-center justify-between md:h-20">
                <Link href="/" className="flex items-center gap-3 text-navy-900" onClick={closeAll}>
                  <img
                    src="/logo-color.svg"
                    alt=""
                    aria-hidden="true"
                    width={8268}
                    height={11693}
                    className="h-10 w-10 shrink-0 md:h-12 md:w-12 dark:brightness-0 dark:invert"
                  />
                  <span className="font-display text-2xl font-bold tracking-tight md:text-3xl">E-Studenti</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl p-2.5 text-navy-900 transition-colors hover:bg-surface focus:outline-hidden focus:ring-4 focus:ring-burgundy-600/15"
                  aria-label={t("Mbyll menunë")}
                >
                  <X className="h-7 w-7" />
                </button>
              </div>
            </div>

            {/* the four sections; this part scrolls */}
            <div className="flex-1 overflow-y-auto px-6 md:px-12">
              <div className="mx-auto max-w-2xl py-4">
                {NAV_GROUPS.map((group) => (
                  <section key={group.key} className="border-b border-gray-200 py-5 last:border-b-0">
                    <h2 className="mb-1 font-sans text-xs font-bold uppercase tracking-widest text-burgundy-600">
                      <Link
                        href={group.href}
                        onClick={closeAll}
                        className="inline-flex min-h-[32px] items-center gap-1.5 hover:underline"
                      >
                        {t(group.label)}
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                      </Link>
                    </h2>
                    <ul>
                      {group.links.map((link) => {
                        const current = !link.external && pathname === link.href.split(/[?#]/)[0];
                        const className = `flex min-h-[48px] items-center justify-between gap-3 text-lg font-semibold ${
                          current ? "text-burgundy-600" : "text-navy-900"
                        }`;
                        return (
                          <li key={link.href}>
                            {link.external ? (
                              <a href={link.href} target="_blank" rel="noopener noreferrer" onClick={closeAll} className={className}>
                                {t(link.label)}
                                <ArrowUpRight className="h-5 w-5 text-gray-400" aria-hidden />
                              </a>
                            ) : (
                              <Link href={link.href} onClick={closeAll} className={className} aria-current={current ? "page" : undefined}>
                                {t(link.label)}
                              </Link>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                ))}
              </div>
            </div>

            {/* the account and settings, always at the bottom */}
            <div className="shrink-0 border-t border-gray-200 bg-surface px-6 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 md:px-12">
              <div className="mx-auto max-w-2xl">
                {user ? (
                  <>
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-burgundy-600 text-sm font-bold text-white">
                        {initialsOf(user)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-navy-900">
                          {[user.name, user.surname].filter(Boolean).join(" ") || t("Llogaria ime")}
                        </p>
                        <p className="truncate text-sm text-gray-500">{user.email}</p>
                      </div>
                      <PreferenceControls />
                    </div>
                    <ul className="mt-3 grid grid-cols-2 gap-2">
                      {accountLinks.map((link) => (
                        <li key={link.href}>
                          <Link
                            href={link.href}
                            onClick={closeAll}
                            className={`flex min-h-[44px] items-center rounded-xl border border-gray-200 px-3 text-sm font-semibold ${
                              pathname === link.href ? "text-burgundy-600" : "text-navy-900"
                            }`}
                          >
                            {t(link.label)}
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <button type="button" onClick={doLogout} className="btn-outline mt-2 min-h-[44px] w-full">
                      <LogOut className="h-4 w-4" aria-hidden />
                      {t("Dil")}
                    </button>
                    {logoutFailed && (
                      <p role="alert" className="mt-2 text-center text-xs text-burgundy-600">
                        {t("Dalja dështoi. Kontrolloni lidhjen dhe provoni përsëri.")}
                      </p>
                    )}
                  </>
                ) : (
                  <div className="flex items-center gap-3">
                    <Link href="/llogaria/regjistrohu" className="btn-primary flex-1" onClick={closeAll}>
                      {t("Hyr / Regjistrohu")}
                    </Link>
                    <PreferenceControls />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
