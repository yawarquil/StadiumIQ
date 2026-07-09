import { describe, expect, it } from "vitest";
import { localeStringRecord, mapLocales } from "./localeSchema";
import { LOCALES } from "./types";

const complete = { en: "a", es: "b", fr: "c", ar: "d", pt: "e", de: "f" };

describe("localeStringRecord", () => {
  it("accepts a complete six-locale record", () => {
    expect(localeStringRecord().safeParse(complete).success).toBe(true);
  });

  it("rejects a record missing any locale", () => {
    for (const locale of LOCALES) {
      const partial = Object.fromEntries(
        Object.entries(complete).filter(([key]) => key !== locale),
      );
      expect(localeStringRecord().safeParse(partial).success).toBe(false);
    }
  });

  it("rejects unknown keys (strict object)", () => {
    const parsed = localeStringRecord().safeParse({ ...complete, xx: "extra" });
    expect(parsed.success).toBe(false);
  });

  it("applies shared min/max bounds to every locale's string", () => {
    const bounded = localeStringRecord({ min: 2, max: 3 });
    expect(bounded.safeParse(mapLocales(() => "ok")).success).toBe(true);
    expect(bounded.safeParse({ ...complete, de: "x" }).success).toBe(false);
    expect(bounded.safeParse({ ...complete, en: "toolong" }).success).toBe(false);
  });
});

describe("mapLocales", () => {
  it("builds one entry per supported locale, in LOCALES order", () => {
    const record = mapLocales((locale) => locale.toUpperCase());
    expect(Object.keys(record)).toEqual([...LOCALES]);
    expect(record.en).toBe("EN");
    expect(record.ar).toBe("AR");
  });
});
