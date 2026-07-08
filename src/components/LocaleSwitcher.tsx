"use client";

import { Globe } from "lucide-react";
import { LOCALES, LOCALE_DISPLAY_NAMES, isLocale } from "@/lib/i18n/types";
import { useI18n } from "@/components/i18n/LocaleProvider";

/** Native select for robust keyboard + SR support across all six locales. */
export function LocaleSwitcher() {
  const { locale, dict, setLocale } = useI18n();

  return (
    <span className="inline-flex items-center gap-1.5">
      <Globe size={15} aria-hidden="true" className="shrink-0 text-current opacity-70" />
      <label htmlFor="locale-switcher" className="sr-only">
        {dict.a11y.localeSelector}
      </label>
      <select
        id="locale-switcher"
        value={locale}
        onChange={(event) => {
          const next = event.target.value;
          if (isLocale(next)) setLocale(next);
        }}
        className="min-h-11 cursor-pointer rounded-md border border-transparent bg-transparent py-1 pe-1 text-sm font-medium text-current hover:border-current/30"
      >
        {LOCALES.map((candidate) => (
          <option key={candidate} value={candidate}>
            {LOCALE_DISPLAY_NAMES[candidate]}
          </option>
        ))}
      </select>
    </span>
  );
}
