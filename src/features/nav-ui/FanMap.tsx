"use client";

import { memo } from "react";
import { GATE_IDS, type GateId, polarPoint } from "@/lib/simulation/stadium";
import { type RouteResult } from "@/lib/nav/astar";
import { useDict } from "@/components/i18n/LocaleProvider";
import {
  BOWL_LABEL_RADIUS,
  BOWL_RADII,
  CONCOURSE_LABEL_RADIUS,
  CONCOURSE_RADII,
  MAP_VIEWBOX,
  QUADRANT_GEOMETRY,
  sectorPath,
} from "@/lib/mapGeometry";
import { FanZone } from "./FanZone";
import { FanGate } from "./FanGate";
import { RouteTrace } from "./RouteTrace";
import { FanMapLegend } from "./FanMapLegend";

interface FanMapProps {
  readonly route: RouteResult | null;
  /** Current origin; the matching gate renders as selected. */
  readonly fromId: string;
  /** Tapping a gate on the map sets it as the route origin. */
  readonly onPickStart: (gateId: GateId) => void;
}

/**
 * Interactive, theme-aware fan wayfinding plan. Zones tint to the LIVE crowd
 * level, gates are tap-to-set origin pickers, and the suggested route is drawn
 * on top. All colors are semantic tokens, so it renders correctly in both the
 * light and broadcast-night themes; the ordered step list beside it carries the
 * same information for assistive tech.
 */
export function FanMap({ route, fromId, onPickStart }: FanMapProps) {
  const dict = useDict();

  return (
    <div className="flex w-full max-w-xl flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-sm">
      <svg
        viewBox={MAP_VIEWBOX}
        role="group"
        aria-label={route ? dict.a11y.routeOnMap : dict.a11y.stadiumMap}
        className="h-auto w-full"
      >
        <defs>
          <pattern id="heat-dots" width={6} height={6} patternUnits="userSpaceOnUse">
            <circle cx={3} cy={3} r={0.9} fill="#ffffff" fillOpacity={0.35} />
          </pattern>
          <pattern
            id="heat-hatch"
            width={7}
            height={7}
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <line
              x1={0}
              y1={0}
              x2={0}
              y2={7}
              stroke="#ffffff"
              strokeOpacity={0.4}
              strokeWidth={1.6}
            />
          </pattern>
        </defs>

        <PitchChrome />

        {QUADRANT_GEOMETRY.map((quadrant) => (
          <FanZone
            key={quadrant.bowlId}
            zoneId={quadrant.bowlId}
            d={sectorPath(BOWL_RADII.inner, BOWL_RADII.outer, quadrant.startDeg, quadrant.endDeg)}
            labelAt={polarPoint(BOWL_LABEL_RADIUS, quadrant.labelAngle)}
            showPct
          />
        ))}
        {QUADRANT_GEOMETRY.map((quadrant) => (
          <FanZone
            key={quadrant.concourseId}
            zoneId={quadrant.concourseId}
            d={sectorPath(
              CONCOURSE_RADII.inner,
              CONCOURSE_RADII.outer,
              quadrant.startDeg,
              quadrant.endDeg,
            )}
            labelAt={polarPoint(CONCOURSE_LABEL_RADIUS, quadrant.labelAngle)}
          />
        ))}

        {GATE_IDS.map((gateId) => (
          <FanGate key={gateId} gateId={gateId} selected={fromId === gateId} onPick={onPickStart} />
        ))}

        <RouteTrace route={route} />
      </svg>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-fg-subtle">{dict.navigate.mapHint}</p>
        <FanMapLegend />
      </div>
    </div>
  );
}

/** Pitch, markings and guide ring — theme-aware chrome, rendered once. */
const PitchChrome = memo(function PitchChrome() {
  return (
    <g aria-hidden="true">
      <circle
        r={170}
        fill="none"
        stroke="var(--line)"
        strokeWidth={0.8}
        strokeDasharray="3 6"
        opacity={0.7}
      />
      <circle r={144} fill="none" stroke="var(--line)" strokeWidth={0.6} opacity={0.4} />
      <rect
        x={-52}
        y={-33}
        width={104}
        height={66}
        rx={4}
        fill="var(--brand)"
        stroke="#ffffff"
        strokeOpacity={0.25}
        strokeWidth={1}
      />
      <g stroke="#ffffff" strokeOpacity={0.5} strokeWidth={1} fill="none">
        <line x1={0} y1={-33} x2={0} y2={33} />
        <circle r={11} />
        <rect x={-52} y={-19} width={15} height={38} />
        <rect x={37} y={-19} width={15} height={38} />
      </g>
      <circle r={1.5} fill="#ffffff" fillOpacity={0.6} />
    </g>
  );
});
