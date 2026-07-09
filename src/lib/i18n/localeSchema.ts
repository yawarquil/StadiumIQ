import { z } from "zod";
import { LOCALES, type Locale } from "./types";

/**
 * Server-side utilities for "one value per supported locale" shapes.
 *
 * PA translations and broadcast payloads carry the same six-locale record;
 * deriving schemas and records from LOCALES here means adding a locale is a
 * one-line change instead of a hunt across hand-written literals that can
 * silently drift apart. Kept out of `types.ts` on purpose: that module is
 * imported by nearly every client component, while these helpers are only
 * needed on the server (the client-bundled telemetry wire schema inlines its
 * locale record to protect the 250 KB first-load budget).
 */

/**
 * Build a per-locale record by evaluating `build` once for each supported
 * locale — the canonical fan-out that replaces hand-written
 * `{ en: …, es: …, … }` literals kept in sync only by convention.
 */
export function mapLocales<T>(build: (locale: Locale) => T): Record<Locale, T> {
  return Object.fromEntries(LOCALES.map((locale) => [locale, build(locale)])) as Record<Locale, T>;
}

/** Optional length bounds applied to every locale's string. */
export interface LocaleStringConstraints {
  readonly min?: number;
  readonly max?: number;
}

/**
 * Build a strict zod object requiring exactly one string per supported
 * locale (unknown keys rejected), with optional shared length bounds.
 */
export function localeStringRecord(constraints: LocaleStringConstraints = {}) {
  let value = z.string();
  if (constraints.min !== undefined) value = value.min(constraints.min);
  if (constraints.max !== undefined) value = value.max(constraints.max);
  const shape = Object.fromEntries(LOCALES.map((locale) => [locale, value])) as Record<
    Locale,
    z.ZodString
  >;
  return z.strictObject(shape);
}
