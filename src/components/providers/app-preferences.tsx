"use client";

import * as React from "react";
import type { Currency } from "@/types/database";

export type AppLocale = "fr" | "en";
export type AppTheme = "system" | "light" | "dark";

interface AppPreferencesContextValue {
  currency: Currency;
  setCurrency: (currency: Currency) => void;
  locale: AppLocale;
  setLocale: (locale: AppLocale) => void;
  theme: AppTheme;
  setTheme: (theme: AppTheme) => void;
}

const PREFS_EVENT = "izibooster:prefs-change";

const AppPreferencesContext =
  React.createContext<AppPreferencesContextValue | null>(null);

function subscribePrefs(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(PREFS_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(PREFS_EVENT, callback);
  };
}

function getCurrencySnapshot(): Currency {
  try {
    const saved = localStorage.getItem("izibooster_currency");
    if (saved === "USD" || saved === "XOF") return saved;
  } catch {
    // ignore
  }
  return "XOF";
}

function getLocaleSnapshot(): AppLocale {
  try {
    const saved = localStorage.getItem("izibooster_locale");
    if (saved === "en" || saved === "fr") return saved;
  } catch {
    // ignore
  }
  return "fr";
}

function getThemeSnapshot(): AppTheme {
  try {
    const saved = localStorage.getItem("izibooster_theme");
    if (saved === "light" || saved === "dark" || saved === "system") {
      return saved;
    }
  } catch {
    // ignore
  }
  return "light";
}

function applyThemeToDocument(theme: AppTheme) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const prefersDark =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-color-scheme: dark)").matches;
  const shouldUseDark =
    theme === "dark" || (theme === "system" && prefersDark);

  root.classList.toggle("dark", shouldUseDark);
}

export function AppPreferencesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const currency = React.useSyncExternalStore<Currency>(
    subscribePrefs,
    getCurrencySnapshot,
    () => "XOF"
  );

  const locale = React.useSyncExternalStore<AppLocale>(
    subscribePrefs,
    getLocaleSnapshot,
    () => "fr"
  );

  const theme = React.useSyncExternalStore<AppTheme>(
    subscribePrefs,
    getThemeSnapshot,
    () => "light"
  );

  React.useEffect(() => {
    applyThemeToDocument(theme);

    if (theme !== "system" || !window.matchMedia) return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = () => applyThemeToDocument("system");
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  }, [theme]);

  const setCurrency = React.useCallback((next: Currency) => {
    try {
      localStorage.setItem("izibooster_currency", next);
      window.dispatchEvent(new Event(PREFS_EVENT));
    } catch {
      // ignore
    }
  }, []);

  const setLocale = React.useCallback((next: AppLocale) => {
    try {
      localStorage.setItem("izibooster_locale", next);
      window.dispatchEvent(new Event(PREFS_EVENT));
    } catch {
      // ignore
    }
  }, []);

  const setTheme = React.useCallback((next: AppTheme) => {
    try {
      localStorage.setItem("izibooster_theme", next);
      applyThemeToDocument(next);
      window.dispatchEvent(new Event(PREFS_EVENT));
    } catch {
      // ignore
    }
  }, []);

  return (
    <AppPreferencesContext.Provider
      value={{ currency, setCurrency, locale, setLocale, theme, setTheme }}
    >
      {children}
    </AppPreferencesContext.Provider>
  );
}

export function useAppPreferences() {
  const ctx = React.useContext(AppPreferencesContext);
  if (!ctx) {
    throw new Error(
      "useAppPreferences must be used within AppPreferencesProvider"
    );
  }
  return ctx;
}
