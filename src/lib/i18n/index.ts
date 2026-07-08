import { ar } from "./dictionaries/ar";
import { de } from "./dictionaries/de";
import { en, type Dictionary } from "./dictionaries/en";
import { es } from "./dictionaries/es";
import { fr } from "./dictionaries/fr";
import { pt } from "./dictionaries/pt";
import { RTL_LOCALES, type Locale } from "./types";

/**
 * Dictionary access + tiny interpolation runtime.
 * Locale completeness (keys, placeholders, non-empty values) is enforced by
 * i18n.test.ts across all six locales.
 */

const DICTIONARIES: Readonly<Record<Locale, Dictionary>> = { en, es, fr, ar, pt, de };

/** Resolve a locale's full string dictionary. */
export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale];
}

/** Whether a locale renders right-to-left (Arabic). */
export function isRtl(locale: Locale): boolean {
  return RTL_LOCALES.includes(locale);
}

/** The `dir` attribute value for a locale. */
export function dirFor(locale: Locale): "ltr" | "rtl" {
  return isRtl(locale) ? "rtl" : "ltr";
}

/**
 * Replace {name} placeholders with provided values; unknown placeholders are
 * left intact so missing params are visible instead of silently dropped.
 */
export function formatMessage(
  template: string,
  params: Readonly<Record<string, string | number>>,
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    Object.hasOwn(params, key) ? String(params[key]) : match,
  );
}

export type { Dictionary };
export { en };
