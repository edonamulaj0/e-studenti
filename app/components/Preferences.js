"use client";

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from "react";
import { DEFAULT_LANG, translate } from "../lib/i18n";

const LANG_KEY = "estudenti-lang";
const THEME_KEY = "estudenti-theme";

const PreferencesContext = createContext({
  lang: DEFAULT_LANG,
  setLang: () => {},
  theme: "light",
  setTheme: () => {},
});

/** Runs before first paint (inlined in <head>) so the saved theme and language never flash. */
export const PREFERENCES_SCRIPT = `try{var d=document.documentElement,t=localStorage.getItem("${THEME_KEY}");if(!t)t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";d.dataset.theme=t;var l=localStorage.getItem("${LANG_KEY}");if(l==="en"||l==="sq")d.lang=l}catch(e){}`;

// The <html> element is the single source of truth: the head script sets it
// from storage before first paint, and the setters below change it.
const listeners = new Set();
const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const notify = () => listeners.forEach((listener) => listener());
const readLang = () => {
  const lang = document.documentElement.lang;
  return lang === "en" || lang === "sq" ? lang : DEFAULT_LANG;
};
const readTheme = () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

export default function PreferencesProvider({ children }) {
  // Prerendering and hydration use Albanian/light, so they match the static HTML;
  // React then re-renders with what the head script applied.
  const lang = useSyncExternalStore(subscribe, readLang, () => DEFAULT_LANG);
  const theme = useSyncExternalStore(subscribe, readTheme, () => "light");

  const setLang = useCallback((next) => {
    document.documentElement.lang = next;
    notify();
    try {
      localStorage.setItem(LANG_KEY, next);
    } catch {
      /* ignore */
    }
  }, []);

  const setTheme = useCallback((next) => {
    document.documentElement.dataset.theme = next;
    notify();
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      /* ignore */
    }
  }, []);

  const value = useMemo(() => ({ lang, setLang, theme, setTheme }), [lang, setLang, theme, setTheme]);
  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export const usePreferences = () => useContext(PreferencesContext);

/** `const t = useT(); t("Shiko materialet")`, `t("{n} materiale", { n: 3 })`. */
export function useT() {
  const { lang } = useContext(PreferencesContext);
  return useCallback((text, vars) => translate(lang, text, vars), [lang]);
}

/** Current language code, for locale-aware formatting. */
export const useLang = () => useContext(PreferencesContext).lang;

/** Translates plain text children; for server components that cannot call hooks. */
export function T({ children, vars }) {
  const t = useT();
  return typeof children === "string" ? t(children, vars) : children;
}
