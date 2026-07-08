"use client";

import { useShallow } from "zustand/react/shallow";
import { type Point } from "@/lib/simulation/stadium";
import { selectZoneView, useTelemetryStore } from "@/components/telemetry/store";
import { bucketFor } from "@/lib/heatScale";

interface FanZoneProps {
  readonly zoneId: string;
  readonly d: string;
  /** Where the % chip renders (only drawn when `showPct`). */
  readonly labelAt?: Point;
  readonly showPct?: boolean;
}

/**
 * A live-congestion region of the fan plan (bowl quadrant or concourse arc).
 *
 * Decorative context, not a control: it subscribes to ITS OWN telemetry slice
 * so a tick only repaints zones that actually moved, and it colors by the same
 * heat scale as the ops map so "crowded" looks identical across surfaces. The
 * accessible channel for fans is the step list + congestion note, so the shape
 * itself is `aria-hidden`.
 */
export function FanZone({ zoneId, d, labelAt, showPct = false }: FanZoneProps) {
  const view = useTelemetryStore(useShallow((state) => selectZoneView(state, zoneId)));

  if (!view) {
    return (
      <path
        d={d}
        fill="var(--surface-2)"
        stroke="var(--line)"
        strokeWidth={1.25}
        aria-hidden="true"
      />
    );
  }

  const bucket = bucketFor(view.pct);
  return (
    <g aria-hidden="true">
      <path
        d={d}
        fill={bucket.fill}
        fillOpacity={0.9}
        stroke="var(--line)"
        strokeWidth={1.25}
        strokeLinejoin="round"
      />
      {bucket.pattern !== "none" && <path d={d} fill={`url(#heat-${bucket.pattern})`} />}
      {showPct && labelAt && (
        <g transform={`translate(${labelAt.x} ${labelAt.y})`}>
          <rect
            x={-15}
            y={-9}
            width={30}
            height={18}
            rx={5}
            fill="var(--surface)"
            stroke="var(--line)"
            strokeWidth={0.75}
          />
          <text
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={10.5}
            fontWeight={800}
            fill="var(--fg)"
          >
            {view.pct}%
          </text>
        </g>
      )}
    </g>
  );
}
