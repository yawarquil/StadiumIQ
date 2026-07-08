/**
 * Occupancy → heat bucket mapping for the density map.
 *
 * Color is never the only channel: buckets ≥60% add a dot/hatch pattern
 * overlay and every zone shows a numeric % label, so the scale stays
 * readable for color-blind users (WCAG 1.4.1).
 */

/** A density band with its color and accessible label. */
export interface HeatBucket {
  readonly id: "calm" | "moderate" | "elevated" | "high" | "severe";
  readonly minPct: number;
  readonly fill: string;
  readonly pattern: "none" | "dots" | "hatch";
  /** Range label for the legend (numeric — needs no translation). */
  readonly rangeLabel: string;
}

/** The ordered density bands for the heatmap legend. */
export const HEAT_BUCKETS: readonly HeatBucket[] = [
  { id: "calm", minPct: 0, fill: "#166534", pattern: "none", rangeLabel: "0–39%" },
  { id: "moderate", minPct: 40, fill: "#a16207", pattern: "none", rangeLabel: "40–59%" },
  { id: "elevated", minPct: 60, fill: "#c2410c", pattern: "dots", rangeLabel: "60–79%" },
  { id: "high", minPct: 80, fill: "#dc2626", pattern: "hatch", rangeLabel: "80–89%" },
  { id: "severe", minPct: 90, fill: "#7f1d1d", pattern: "hatch", rangeLabel: "90%+" },
];

/** Pick the density band an occupancy percentage falls into. */
export function bucketFor(pct: number): HeatBucket {
  let match = HEAT_BUCKETS[0];
  for (const bucket of HEAT_BUCKETS) {
    if (pct >= bucket.minPct) match = bucket;
  }
  /* v8 ignore next -- HEAT_BUCKETS is a non-empty constant. */
  if (!match) throw new Error("heat scale misconfigured");
  return match;
}
