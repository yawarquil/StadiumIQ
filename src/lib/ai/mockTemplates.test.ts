import { describe, expect, it } from "vitest";
import { LOCALES, type Locale } from "@/lib/i18n/types";
import { MOCK_TEMPLATES } from "./mockTemplates";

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
