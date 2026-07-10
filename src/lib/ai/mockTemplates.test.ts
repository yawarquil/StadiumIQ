import { describe, expect, it } from "vitest";
import { LOCALES, type Locale } from "@/lib/i18n/types";
import { MOCK_TEMPLATES, guardRefusalMessage } from "./mockTemplates";

function placeholdersOf(value: string): string[] {
  return [...value.matchAll(/\{(\w+)\}/g)].map((match) => match[1] ?? "").sort();
}

describe("mock provider templates", () => {
  const englishKeys = Object.keys(MOCK_TEMPLATES.en).sort();

  it.each(LOCALES)("locale %s provides every template", (locale: Locale) => {
    expect(Object.keys(MOCK_TEMPLATES[locale]).sort()).toEqual(englishKeys);
    for (const key of englishKeys) {
      const value = MOCK_TEMPLATES[locale][key as keyof (typeof MOCK_TEMPLATES)["en"]];
      expect(value.trim().length).toBeGreaterThan(0);
    }
  });

  it.each(LOCALES)("locale %s preserves every placeholder", (locale: Locale) => {
    for (const key of englishKeys) {
      const en = MOCK_TEMPLATES.en[key as keyof typeof MOCK_TEMPLATES.en];
      const localized = MOCK_TEMPLATES[locale][key as keyof (typeof MOCK_TEMPLATES)["en"]];
      expect(placeholdersOf(localized), `${locale}:${key}`).toEqual(placeholdersOf(en));
    }
  });
});

describe("guardRefusalMessage", () => {
  it("maps an injection verdict to the locale refusal", () => {
    expect(guardRefusalMessage("injection", MOCK_TEMPLATES.en)).toBe(MOCK_TEMPLATES.en.refusal);
    expect(guardRefusalMessage("injection", MOCK_TEMPLATES.ar)).toBe(MOCK_TEMPLATES.ar.refusal);
  });

  it("maps a prompt-probe verdict to the locale prompt-probe reply", () => {
    expect(guardRefusalMessage("prompt-probe", MOCK_TEMPLATES.de)).toBe(
      MOCK_TEMPLATES.de.promptProbe,
    );
  });

  it("returns null for a safe (null) verdict", () => {
    expect(guardRefusalMessage(null, MOCK_TEMPLATES.en)).toBeNull();
  });
});
