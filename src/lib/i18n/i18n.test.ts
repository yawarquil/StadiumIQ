import { describe, expect, it } from "vitest";
import { dirFor, formatMessage, getDictionary, isRtl } from "./index";
import { LOCALES, isLocale } from "./types";
import { en } from "./dictionaries/en";

interface Tree {
  [key: string]: string | Tree;
}

/** Flatten a dictionary tree into dot-separated key paths. */
function flattenKeys(tree: Tree, prefix: string[] = []): string[] {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === "string" ? [[...prefix, key].join(".")] : flattenKeys(value, [...prefix, key]),
  );
}

function leafValues(tree: Tree): string[] {
  return Object.values(tree).flatMap((value) =>
    typeof value === "string" ? [value] : leafValues(value),
  );
}

function valueAt(tree: Tree, path: string): string {
  let node: string | Tree = tree;
  for (const part of path.split(".")) {
    if (typeof node === "string") throw new Error(`Unexpected leaf at ${path}`);
    const next: string | Tree | undefined = node[part];
    if (next === undefined) throw new Error(`Missing key ${path}`);
    node = next;
  }
  if (typeof node !== "string") throw new Error(`Not a leaf: ${path}`);
  return node;
}

function placeholdersOf(value: string): string[] {
  return [...value.matchAll(/\{(\w+)\}/g)].map((match) => match[1] ?? "").sort();
}

const enKeys = flattenKeys(en).sort();

describe("locale completeness", () => {
  it.each(LOCALES)("locale %s mirrors the English key tree exactly", (locale) => {
    const dictionary = getDictionary(locale) as unknown as Tree;
    expect(flattenKeys(dictionary).sort()).toEqual(enKeys);
  });

  it.each(LOCALES)("locale %s has no empty strings", (locale) => {
    const dictionary = getDictionary(locale) as unknown as Tree;
    for (const value of leafValues(dictionary)) {
      expect(value.trim().length).toBeGreaterThan(0);
    }
  });

  it.each(LOCALES)("locale %s preserves every {placeholder}", (locale) => {
    const dictionary = getDictionary(locale) as unknown as Tree;
    for (const key of enKeys) {
      const expected = placeholdersOf(valueAt(en, key));
      const actual = placeholdersOf(valueAt(dictionary, key));
      expect(actual, `placeholders drifted in ${locale}:${key}`).toEqual(expected);
    }
  });

  it("keeps the brand name unlocalized", () => {
    for (const locale of LOCALES) {
      expect(getDictionary(locale).common.appName).toBe("StadiumIQ");
    }
  });
});

describe("direction handling", () => {
  it("marks Arabic as the only RTL locale", () => {
    expect(isRtl("ar")).toBe(true);
    expect(dirFor("ar")).toBe("rtl");
    for (const locale of LOCALES.filter((candidate) => candidate !== "ar")) {
      expect(isRtl(locale)).toBe(false);
      expect(dirFor(locale)).toBe("ltr");
    }
  });
});

describe("isLocale", () => {
  it("accepts supported locales and rejects everything else", () => {
    expect(isLocale("es")).toBe(true);
    expect(isLocale("jp")).toBe(false);
    expect(isLocale(42)).toBe(false);
    expect(isLocale(undefined)).toBe(false);
  });
});

describe("formatMessage", () => {
  it("interpolates named placeholders", () => {
    expect(formatMessage("{zone}, {pct}% capacity", { zone: "North Concourse", pct: 82 })).toBe(
      "North Concourse, 82% capacity",
    );
  });

  it("leaves unknown placeholders intact", () => {
    expect(formatMessage("Hello {name}", {})).toBe("Hello {name}");
  });

  it("repeats a placeholder used twice", () => {
    expect(formatMessage("{a} + {a}", { a: 1 })).toBe("1 + 1");
  });
});
