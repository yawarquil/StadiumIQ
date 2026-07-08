"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { dirFor, getDictionary, type Dictionary } from "@/lib/i18n";
import { DEFAULT_LOCALE, isLocale, type Locale } from "@/lib/i18n/types";

/**
 * Locale context for the whole app.
 *
 * SSR renders the default locale; the persisted choice is applied after
 * hydration (standard pattern to avoid server/client markup mismatch).
 * Switching locale updates <html lang> and <html dir>, flipping the whole
 * layout to RTL for Arabic.
 */

const STORAGE_KEY = "stadiumiq.locale.v1";

interface I18nContextValue {
  readonly locale: Locale;
  readonly dict: Dictionary;
  readonly dir: "ltr" | "rtl";
  readonly setLocale: (locale: Locale) => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

/** App-wide locale context: current dictionary, switching and `dir`. */
export function LocaleProvider({ children }: { readonly children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);

  // Apply the persisted locale once, after hydration. SSR must render the
  // default locale so server and client markup match; the stored choice is
  // adopted in this one-time effect — the documented exception to the
  // no-setState-in-effect rule (external-store sync on mount).
  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored !== null && isLocale(stored)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time post-hydration sync with localStorage
      setLocaleState(stored);
    }
  }, []);

  // Keep the document element in sync (lang + dir drive RTL layout).
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dirFor(locale);
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Storage unavailable — the choice still applies for this session.
    }
  }, []);

  const value = useMemo<I18nContextValue>(
    () => ({ locale, dict: getDictionary(locale), dir: dirFor(locale), setLocale }),
    [locale, setLocale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

/** Access the active locale, dictionary and direction. */
export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error("useI18n must be used inside <LocaleProvider>");
  }
  return context;
}

/** Shorthand for the active dictionary. */
export function useDict(): Dictionary {
  return useI18n().dict;
}
