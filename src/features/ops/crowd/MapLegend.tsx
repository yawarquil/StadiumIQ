"use client";

import { useDict } from "@/components/i18n/LocaleProvider";
import { HEAT_BUCKETS } from "@/lib/heatScale";

/** Heat-scale legend: every bucket pairs color + pattern + numeric range. */
export function MapLegend() {
  const dict = useDict();

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-cloud-muted">
      <span className="font-semibold uppercase tracking-wider">{dict.ops.heatmapLegend}</span>
      {HEAT_BUCKETS.map((bucket) => (
        <span key={bucket.id} className="inline-flex items-center gap-1.5">
          <svg width={18} height={14} aria-hidden="true" className="shrink-0 rounded-[3px]">
            <defs>
              <pattern
                id={`legend-dots-${bucket.id}`}
                width={5}
                height={5}
                patternUnits="userSpaceOnUse"
              >
                <circle cx={2.5} cy={2.5} r={0.8} fill="#ffffff" fillOpacity={0.4} />
              </pattern>
              <pattern
                id={`legend-hatch-${bucket.id}`}
                width={5}
                height={5}
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(45)"
              >
                <line
                  x1={0}
                  y1={0}
                  x2={0}
                  y2={5}
                  stroke="#ffffff"
                  strokeOpacity={0.45}
                  strokeWidth={1.3}
                />
              </pattern>
            </defs>
            <rect width={18} height={14} rx={3} fill={bucket.fill} />
            {bucket.pattern !== "none" && (
              <rect
                width={18}
                height={14}
                rx={3}
                fill={`url(#legend-${bucket.pattern}-${bucket.id})`}
              />
            )}
          </svg>
          <span className="font-mono">{bucket.rangeLabel}</span>
        </span>
      ))}
    </div>
  );
}
