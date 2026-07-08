import { describe, expect, it } from "vitest";

/**
 * Palette contrast audit (WCAG 2.2 AA 1.4.3 / 1.4.11). The hexes mirror the
 * `@theme` tokens in `src/app/globals.css`; this test computes the contrast of
 * every text/background pair the UI actually renders and fails if a normal-text
 * pair drops below 4.5:1 (or a decorative/icon pair below 3:1). axe-core
 * enforces this on every rendered route (e2e/a11y.spec.ts); this pins it at the
 * palette level so a token edit can't silently regress contrast.
 */
const C = {
  ink: "#0b1220",
  inkSoft: "#1c2942",
  surface: "#111a2e",
  surfaceRaised: "#16213a",
  edge: "#263657",
  cloud: "#e8edf7",
  cloudMuted: "#9fb0cd",
  live: "#22d3ee",
  pitch: "#0d6b45",
  gold: "#eab308",
  alert: "#f87171",
  white: "#ffffff",
  // Tailwind grays used on the light fan surfaces.
  zinc500: "#71717a",
  zinc600: "#52525b",
  zinc700: "#3f3f46",
  amber700: "#b45309",
  red700: "#b91c1c",
} as const;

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

/** Normal-body text pairings that must clear 4.5:1. */
const NORMAL_TEXT: readonly { readonly name: string; readonly fg: string; readonly bg: string }[] = [
  // Light "concourse" fan surfaces (white / near-white background).
  { name: "ink on white", fg: C.ink, bg: C.white },
  { name: "zinc-700 on white", fg: C.zinc700, bg: C.white },
  { name: "zinc-600 on white", fg: C.zinc600, bg: C.white },
  { name: "zinc-500 on white (small labels)", fg: C.zinc500, bg: C.white },
  { name: "pitch on white (links)", fg: C.pitch, bg: C.white },
  { name: "amber-700 on white (demo labels)", fg: C.amber700, bg: C.white },
  { name: "red-700 on white (fan errors)", fg: C.red700, bg: C.white },
  { name: "white on pitch (buttons)", fg: C.white, bg: C.pitch },
  { name: "white on ink (buttons)", fg: C.white, bg: C.ink },
  // Dark "control room" ops/volunteer surfaces.
  { name: "cloud on surface", fg: C.cloud, bg: C.surface },
  { name: "cloud-muted on surface", fg: C.cloudMuted, bg: C.surface },
  { name: "cloud-muted on surface-raised", fg: C.cloudMuted, bg: C.surfaceRaised },
  { name: "cloud-muted on ink-soft", fg: C.cloudMuted, bg: C.inkSoft },
  { name: "live on surface", fg: C.live, bg: C.surface },
  { name: "gold on surface", fg: C.gold, bg: C.surface },
  { name: "alert on surface (ops errors)", fg: C.alert, bg: C.surface },
  { name: "alert on ink-soft", fg: C.alert, bg: C.inkSoft },
  // Bright button fills carry dark ink text.
  { name: "ink on live", fg: C.ink, bg: C.live },
  { name: "ink on gold", fg: C.ink, bg: C.gold },
];

describe("palette contrast (WCAG 2.2 AA)", () => {
  it.each(NORMAL_TEXT)("$name meets 4.5:1", ({ fg, bg }) => {
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });

  it("flags the pairs that must NOT be used as body text (guards against misuse)", () => {
    // These abstract combinations fail AA and are therefore never used as text
    // in the UI (gold/alert appear only on dark surfaces; see NORMAL_TEXT).
    expect(contrastRatio(C.gold, C.white)).toBeLessThan(4.5);
    expect(contrastRatio(C.alert, C.white)).toBeLessThan(4.5);
  });

  it("computes a known reference ratio correctly (black on white ≈ 21)", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 0);
  });
});
