"use client";

import { nodeById } from "@/lib/nav/graph";
import { type RouteResult } from "@/lib/nav/astar";

/**
 * The suggested path drawn over the plan: a soft halo, an animated flow line
 * (motion collapses under `prefers-reduced-motion`), a start dot and a pulsing
 * destination ring. Purely visual — `aria-hidden`; the ordered step list beside
 * the map is the equivalent accessible channel.
 */
export function RouteTrace({ route }: { readonly route: RouteResult | null }) {
  const points = (route?.nodeIds ?? [])
    .map((id) => nodeById(id)?.point)
    .filter((point): point is NonNullable<typeof point> => point !== undefined);
  if (points.length < 2) return null;

  const line = points.map((point) => `${point.x},${point.y}`).join(" ");
  const start = points[0];
  const end = points[points.length - 1];

  return (
    <g aria-hidden="true">
      <polyline
        points={line}
        fill="none"
        stroke="var(--accent)"
        strokeOpacity={0.22}
        strokeWidth={11}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <polyline
        className="route-flow"
        points={line}
        fill="none"
        stroke="var(--accent)"
        strokeWidth={4}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {start && (
        <circle
          cx={start.x}
          cy={start.y}
          r={5.5}
          fill="var(--accent)"
          stroke="var(--surface)"
          strokeWidth={2}
        />
      )}
      {end && (
        <g transform={`translate(${end.x} ${end.y})`}>
          <circle className="dest-pulse" r={6} fill="none" stroke="var(--gold)" strokeWidth={2} />
          <circle r={5} fill="var(--gold)" stroke="var(--surface)" strokeWidth={1.5} />
        </g>
      )}
    </g>
  );
}
