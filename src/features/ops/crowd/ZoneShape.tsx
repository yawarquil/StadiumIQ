"use client";

import { useShallow } from "zustand/react/shallow";
import { formatMessage } from "@/lib/i18n";
import { type Point } from "@/lib/simulation/stadium";
import { useDict } from "@/components/i18n/LocaleProvider";
import { trendLabel, zoneDisplayName } from "@/lib/i18n/placeNames";
import { selectZoneView, useTelemetryStore } from "@/components/telemetry/store";
import { bucketFor } from "@/lib/heatScale";

interface ZoneShapeProps {
  readonly zoneId: string;
  readonly d: string;
  /** Where the % chip renders. */
  readonly labelAt: Point;
  /** Render the zone's name under the chip (quadrant zones). */
  readonly showName?: boolean;
}

/**
 * One interactive heat-mapped zone on the stadium plan.
 *
 * Subscribes to ITS OWN slice of the telemetry store with a shallow-compared
 * selector, so a tick only re-renders zones whose pct/trend actually changed
 * — the map chrome and untouched zones stay put.
 */
export function ZoneShape({ zoneId, d, labelAt, showName = false }: ZoneShapeProps) {
  const dict = useDict();
  const view = useTelemetryStore(useShallow((state) => selectZoneView(state, zoneId)));
  const selected = useTelemetryStore((state) => state.selectedZoneId === zoneId);
  const selectZone = useTelemetryStore((state) => state.selectZone);

  const name = zoneDisplayName(dict, zoneId);

  if (!view) {
    return (
      <g aria-hidden="true">
        <path d={d} fill="#182238" stroke="#0b1220" strokeWidth={1.2} />
      </g>
    );
  }

  const bucket = bucketFor(view.pct);
  const label = formatMessage(dict.a11y.zoneDetail, {
    zone: name,
    pct: view.pct,
    trend: trendLabel(dict, view.trend),
  });

  const activate = (): void => {
    selectZone(selected ? null : zoneId);
  };

  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={label}
      aria-pressed={selected}
      className="zone-shape cursor-pointer outline-none"
      onClick={activate}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          activate();
        }
      }}
    >
      <path
        d={d}
        className="zone-fill"
        fill={bucket.fill}
        stroke={selected ? "#22d3ee" : "#0b1220"}
        strokeWidth={selected ? 2.5 : 1.2}
        strokeLinejoin="round"
      />
      {bucket.pattern !== "none" && (
        <path d={d} fill={`url(#heat-${bucket.pattern})`} pointerEvents="none" />
      )}
      <g pointerEvents="none" transform={`translate(${labelAt.x} ${labelAt.y})`}>
        <rect x={-16} y={-9} width={32} height={18} rx={4} fill="#0b1220" fillOpacity={0.82} />
        <text
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={11}
          fontWeight={700}
          fill="#ffffff"
        >
          {view.pct}%
        </text>
        {showName && (
          <text
            y={17}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={7}
            fontWeight={600}
            fill="#e8edf7"
            stroke="#0b1220"
            strokeWidth={2.4}
            paintOrder="stroke"
          >
            {name}
          </text>
        )}
      </g>
    </g>
  );
}
