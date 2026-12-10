"use client";

import * as React from "react";
import type { Currency } from "@/types/database";

export type AppLocale = "fr" | "en";

interface AppPreferencesContextValue {
  currency: Currency;
  setCurrency: (currency: Currency) => void;
  locale: AppLocale;
  setLocale: (locale: AppLocale) => void;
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

  return (
    <AppPreferencesContext.Provider
      value={{ currency, setCurrency, locale, setLocale }}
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
