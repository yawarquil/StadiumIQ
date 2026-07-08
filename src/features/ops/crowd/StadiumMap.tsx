"use client";

import { memo } from "react";
import { GATE_IDS, GATE_LETTERS } from "@/lib/simulation/stadium";
import { NAV_NODES } from "@/lib/nav/graph";
import { useDict } from "@/components/i18n/LocaleProvider";
import {
  BOWL_LABEL_RADIUS,
  BOWL_RADII,
  CONCOURSE_LABEL_RADIUS,
  CONCOURSE_RADII,
  MAP_VIEWBOX,
  QUADRANT_GEOMETRY,
  gateCenter,
  gateLabelPoint,
  gatePath,
  sectorPath,
} from "@/lib/mapGeometry";
import { ZoneShape } from "./ZoneShape";
import { polarPoint } from "@/lib/simulation/stadium";

/**
 * The hand-drawn SVG stadium plan: pitch, seating bowl quadrants, concourse
 * ring, eight gate pavilions and the amenity layer. Every occupancy zone is
 * a keyboard-operable ZoneShape; the static chrome renders once.
 */
export function StadiumMap() {
  const dict = useDict();

  return (
    <svg
      viewBox={MAP_VIEWBOX}
      role="group"
      aria-label={dict.a11y.stadiumMap}
      className="h-auto w-full max-w-3xl"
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

      <StaticChrome />

      {QUADRANT_GEOMETRY.map((quadrant) => (
        <ZoneShape
          key={quadrant.bowlId}
          zoneId={quadrant.bowlId}
          d={sectorPath(BOWL_RADII.inner, BOWL_RADII.outer, quadrant.startDeg, quadrant.endDeg)}
          labelAt={polarPoint(BOWL_LABEL_RADIUS, quadrant.labelAngle)}
        />
      ))}

      {QUADRANT_GEOMETRY.map((quadrant) => (
        <ZoneShape
          key={quadrant.concourseId}
          zoneId={quadrant.concourseId}
          d={sectorPath(
            CONCOURSE_RADII.inner,
            CONCOURSE_RADII.outer,
            quadrant.startDeg,
            quadrant.endDeg,
          )}
          labelAt={polarPoint(CONCOURSE_LABEL_RADIUS, quadrant.labelAngle)}
          showName
        />
      ))}

      {GATE_IDS.map((gateId) => (
        <g key={gateId}>
          <ZoneShape zoneId={gateId} d={gatePath(gateId)} labelAt={gateLabelPoint(gateId)} />
          <text
            x={gateCenter(gateId).x}
            y={gateCenter(gateId).y}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={10}
            fontWeight={800}
            fill="#ffffff"
            pointerEvents="none"
          >
            {GATE_LETTERS[gateId]}
          </text>
        </g>
      ))}

      <AmenityLayer />
    </svg>
  );
}

/** Pitch + guide rings — decorative, renders once. */
const StaticChrome = memo(function StaticChrome() {
  return (
    <g aria-hidden="true">
      <circle r={170} fill="none" stroke="#233150" strokeWidth={0.6} strokeDasharray="3 5" />
      <rect x={-52} y={-33} width={104} height={66} rx={4} fill="#0d3b2e" stroke="#1f6b4e" />
      <line x1={0} y1={-33} x2={0} y2={33} stroke="#1f6b4e" strokeWidth={1} />
      <circle r={11} fill="none" stroke="#1f6b4e" strokeWidth={1} />
      <circle r={1.6} fill="#1f6b4e" />
    </g>
  );
});

/** Restrooms, first aid, prayer room, accessible platforms, stands. */
const AmenityLayer = memo(function AmenityLayer() {
  const amenities = NAV_NODES.filter((node) =>
    ["restroom", "first-aid", "prayer", "accessible-seating", "concession"].includes(node.kind),
  );
  return (
    <g aria-hidden="true" opacity={0.9}>
      {amenities.map((node) => {
        if (node.kind === "first-aid") {
          return (
            <g key={node.id} transform={`translate(${node.point.x} ${node.point.y})`}>
              <circle r={3.4} fill="#dc2626" stroke="#ffffff" strokeWidth={0.7} />
              <path d="M -1.6 0 H 1.6 M 0 -1.6 V 1.6" stroke="#ffffff" strokeWidth={1.1} />
            </g>
          );
        }
        if (node.kind === "prayer") {
          return (
            <circle
              key={node.id}
              cx={node.point.x}
              cy={node.point.y}
              r={3}
              fill="#7c3aed"
              stroke="#ffffff"
              strokeWidth={0.7}
            />
          );
        }
        if (node.kind === "accessible-seating") {
          return (
            <rect
              key={node.id}
              x={node.point.x - 2.6}
              y={node.point.y - 2.6}
              width={5.2}
              height={5.2}
              rx={1.4}
              fill="#2563eb"
              stroke="#ffffff"
              strokeWidth={0.7}
            />
          );
        }
        if (node.kind === "concession") {
          return (
            <rect
              key={node.id}
              x={node.point.x - 1.7}
              y={node.point.y - 1.7}
              width={3.4}
              height={3.4}
              fill="#f59e0b"
              opacity={0.85}
            />
          );
        }
        return (
          <circle
            key={node.id}
            cx={node.point.x}
            cy={node.point.y}
            r={2}
            fill="#38bdf8"
            opacity={0.9}
          />
        );
      })}
    </g>
  );
});
