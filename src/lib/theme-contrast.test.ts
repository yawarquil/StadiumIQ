import { describe, expect, it } from "vitest";

/**
 * Palette contrast audit (WCAG 2.2 AA 1.4.3). The hexes mirror the light and
 * dark ("Premium Broadcast Night") token sets in `src/app/globals.css`; this
 * test computes the contrast of every text/background pair the UI actually
 * renders — in BOTH themes — and fails if a normal-text pair drops below
 * 4.5:1. axe-core enforces this on the rendered routes (e2e/a11y.spec.ts);
 * this pins it at the palette level so a token edit can't silently regress.
 */
interface Theme {
  readonly bg: string;
  readonly surface: string;
  readonly surface2: string;
  readonly fg: string;
  readonly fgMuted: string;
  readonly fgSubtle: string;
  readonly accent: string;
  readonly accentFg: string;
  readonly brand: string;
  readonly brandFg: string;
  readonly pitch: string;
  readonly gold: string;
  readonly goldFg: string;
  readonly warn: string;
  readonly alert: string;
  readonly alertFg: string;
}

const LIGHT: Theme = {
  bg: "#eef2f7",
  surface: "#ffffff",
  surface2: "#f2f5fb",
  fg: "#0b1220",
  fgMuted: "#46546d",
  fgSubtle: "#5b6a82",
  accent: "#0e7490",
  accentFg: "#ffffff",
  brand: "#0d6b45",
  brandFg: "#ffffff",
  pitch: "#0d6b45",
  gold: "#eab308",
  goldFg: "#0b1220",
  warn: "#8f5606",
  alert: "#b91c1c",
  alertFg: "#ffffff",
};

const DARK: Theme = {
  bg: "#060a12",
  surface: "#0d1526",
  surface2: "#152134",
  fg: "#eef3fb",
  fgMuted: "#a6b7d4",
  fgSubtle: "#8698b7",
  accent: "#22d3ee",
  accentFg: "#041520",
  brand: "#0d6b45",
  brandFg: "#ffffff",
  pitch: "#34d399",
  gold: "#eab308",
  goldFg: "#0b1220",
  warn: "#f5c518",
  alert: "#fb7185",
  alertFg: "#12040a",
};

function relativeLuminance(hex: string): number {
  const v = hex.replace("#", "");
  const channel = (i: number): number => {
    const s = parseInt(v.slice(i, i + 2), 16) / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4);
}

/** WCAG contrast ratio between two hex colors (1–21). */
function contrastRatio(a: string, b: string): number {
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

/** The text/background pairings the chrome actually renders. */
function pairs(
  t: Theme,
): readonly { readonly name: string; readonly fg: string; readonly bg: string }[] {
  return [
    { name: "fg on surface", fg: t.fg, bg: t.surface },
    { name: "fg on bg", fg: t.fg, bg: t.bg },
    { name: "fg on surface-2", fg: t.fg, bg: t.surface2 },
    { name: "fg-muted on surface", fg: t.fgMuted, bg: t.surface },
    { name: "fg-muted on bg", fg: t.fgMuted, bg: t.bg },
    { name: "fg-muted on surface-2", fg: t.fgMuted, bg: t.surface2 },
    { name: "fg-subtle on surface", fg: t.fgSubtle, bg: t.surface },
    { name: "fg-subtle on bg", fg: t.fgSubtle, bg: t.bg },
    { name: "accent on surface", fg: t.accent, bg: t.surface },
    { name: "accent on bg", fg: t.accent, bg: t.bg },
    { name: "accent-fg on accent (fill)", fg: t.accentFg, bg: t.accent },
    { name: "pitch on surface", fg: t.pitch, bg: t.surface },
    { name: "brand-fg on brand (fill)", fg: t.brandFg, bg: t.brand },
    { name: "gold-fg on gold (fill)", fg: t.goldFg, bg: t.gold },
    { name: "warn on surface", fg: t.warn, bg: t.surface },
    { name: "warn on bg", fg: t.warn, bg: t.bg },
    { name: "alert on surface", fg: t.alert, bg: t.surface },
    { name: "alert on bg", fg: t.alert, bg: t.bg },
    { name: "alert-fg on alert (fill)", fg: t.alertFg, bg: t.alert },
    { name: "bg on fg (inverted button)", fg: t.bg, bg: t.fg },
  ];
}

describe.each([
  ["light", LIGHT],
  ["dark", DARK],
])("palette contrast — %s theme (WCAG 2.2 AA)", (_label, theme) => {
  it.each(pairs(theme))("$name meets 4.5:1", ({ fg, bg }) => {
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });
});

describe("contrast helper sanity", () => {
  it("computes black on white ≈ 21", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 0);
  });
});
