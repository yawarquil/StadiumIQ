"use client";

import { useDict } from "@/components/i18n/LocaleProvider";
import { HEAT_BUCKETS } from "@/lib/heatScale";

/**
 * Compact crowd-level key for the fan plan: every band shows its color, its
 * pattern overlay AND a numeric range, so the zone tints are never read by
 * color alone (WCAG 1.4.1). Ranges are numeric and need no translation.
 */
export function FanMapLegend() {
  const dict = useDict();
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-fg-muted">
      <span className="font-semibold uppercase tracking-wider text-fg-subtle">
        {dict.navigate.crowdLegend}
      </span>
      {HEAT_BUCKETS.map((bucket) => (
        <span key={bucket.id} className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="h-3 w-4 shrink-0 rounded-[3px]"
            style={{ background: bucket.fill }}
          />
          <span className="font-mono">{bucket.rangeLabel}</span>
        </span>
      ))}
    </div>
  );
}
