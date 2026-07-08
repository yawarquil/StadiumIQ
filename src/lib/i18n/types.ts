/**
 * Locale definitions for StadiumIQ.
 * Six UI locales ship with the app; Arabic renders right-to-left.
 */
export const LOCALES = ["en", "es", "fr", "ar", "pt", "de"] as const;

/** One of the six supported UI locales. */
export type Locale = (typeof LOCALES)[number];

/** Locales rendered right-to-left (drives `dir` on <html> and logical CSS). */
export const RTL_LOCALES: readonly Locale[] = ["ar"];

/** Endonyms shown in the locale switcher. */
export const LOCALE_DISPLAY_NAMES: Readonly<Record<Locale, string>> = {
  en: "English",
  es: "Español",
  fr: "Français",
  ar: "العربية",
  pt: "Português",
  de: "Deutsch",
};

/** Locale used before the visitor chooses one. */
export const DEFAULT_LOCALE: Locale = "en";

/** Type guard for values arriving from URLs, cookies or storage. */
export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}
