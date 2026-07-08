"use client";

import { GATE_IDS, GATE_LETTERS } from "@/lib/simulation/stadium";
import { nodeById } from "@/lib/nav/graph";
import { type RouteResult } from "@/lib/nav/astar";
import { useDict } from "@/features/i18n/LocaleProvider";
import {
  BOWL_RADII,
  CONCOURSE_RADII,
  MAP_VIEWBOX,
  QUADRANT_GEOMETRY,
  gateCenter,
  gatePath,
  sectorPath,
} from "@/features/crowd/mapGeometry";

/**
 * Light-register stadium plan for fans: neutral zones with the suggested
 * route drawn as a highlighted polyline (start dot → destination ring).
 * Purely visual — the accessible channel is the textual step list beside it.
 */
export function FanMap({ route }: { readonly route: RouteResult | null }) {
  const dict = useDict();
  const points = (route?.nodeIds ?? [])
    .map((id) => nodeById(id)?.point)
    .filter((point): point is NonNullable<typeof point> => point !== undefined);
  const start = points[0];
  const end = points[points.length - 1];

  return (
    <svg
      viewBox={MAP_VIEWBOX}
      role="img"
      aria-label={route ? dict.a11y.routeOnMap : dict.a11y.stadiumMap}
      className="h-auto w-full max-w-xl"
    >
      <g aria-hidden="true">
        <rect x={-52} y={-33} width={104} height={66} rx={4} fill="#d7e5dd" stroke="#9dbfae" />
        <line x1={0} y1={-33} x2={0} y2={33} stroke="#9dbfae" strokeWidth={1} />
        <circle r={11} fill="none" stroke="#9dbfae" strokeWidth={1} />

        {QUADRANT_GEOMETRY.map((quadrant) => (
          <g key={quadrant.direction}>
            <path
              d={sectorPath(BOWL_RADII.inner, BOWL_RADII.outer, quadrant.startDeg, quadrant.endDeg)}
              fill="#e8eaef"
              stroke="#ffffff"
              strokeWidth={1.5}
            />
            <path
              d={sectorPath(
                CONCOURSE_RADII.inner,
                CONCOURSE_RADII.outer,
                quadrant.startDeg,
                quadrant.endDeg,
              )}
              fill="#f1f2f5"
              stroke="#ffffff"
              strokeWidth={1.5}
            />
          </g>
        ))}

        {GATE_IDS.map((gateId) => (
          <g key={gateId}>
            <path d={gatePath(gateId)} fill="#0b1220" strokeLinejoin="round" />
            <text
              x={gateCenter(gateId).x}
              y={gateCenter(gateId).y}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={10}
              fontWeight={800}
              fill="#ffffff"
            >
              {GATE_LETTERS[gateId]}
            </text>
          </g>
        ))}

        {points.length > 1 && (
          <polyline
            points={points.map((point) => `${point.x},${point.y}`).join(" ")}
            fill="none"
            stroke="#0e7a4e"
            strokeWidth={5}
            strokeLinejoin="round"
            strokeLinecap="round"
            opacity={0.9}
          />
        )}
        {start && <circle cx={start.x} cy={start.y} r={6} fill="#0e7a4e" />}
        {end && (
          <circle cx={end.x} cy={end.y} r={7} fill="#ffffff" stroke="#0e7a4e" strokeWidth={3.5} />
        )}
      </g>
    </svg>
  );
}
