import {
  GATE_ANGLES,
  polarPoint,
  type Direction,
  type GateId,
  type Point,
  type ZoneId,
} from "@/lib/simulation/stadium";

/**
 * Pure geometry for the hand-drawn SVG stadium plan.
 * Coordinates are meters (same space as the simulation model and nav graph);
 * the SVG viewBox maps meters 1:1.
 */

/** SVG viewBox for the whole stadium plan. */
export const MAP_VIEWBOX = "-238 -226 476 452";

/** Precomputed arc geometry for drawing one quadrant. */
export interface QuadrantGeometry {
  readonly direction: Direction;
  readonly bowlId: ZoneId;
  readonly concourseId: ZoneId;
  readonly startDeg: number;
  readonly endDeg: number;
  readonly labelAngle: number;
}

/** Quadrant sectors: 80° arcs with 10° gaps at the diagonal gates. */
export const QUADRANT_GEOMETRY: readonly QuadrantGeometry[] = [
  {
    direction: "north",
    bowlId: "bowl-n",
    concourseId: "concourse-n",
    startDeg: 50,
    endDeg: 130,
    labelAngle: 90,
  },
  {
    direction: "east",
    bowlId: "bowl-e",
    concourseId: "concourse-e",
    startDeg: -40,
    endDeg: 40,
    labelAngle: 0,
  },
  {
    direction: "south",
    bowlId: "bowl-s",
    concourseId: "concourse-s",
    startDeg: -130,
    endDeg: -50,
    labelAngle: -90,
  },
  {
    direction: "west",
    bowlId: "bowl-w",
    concourseId: "concourse-w",
    startDeg: 140,
    endDeg: 220,
    labelAngle: 180,
  },
];

/** Inner/outer radii of the seating-bowl ring. */
export const BOWL_RADII = { inner: 62, outer: 128 } as const;
/** Inner/outer radii of the concourse ring. */
export const CONCOURSE_RADII = { inner: 136, outer: 166 } as const;
/** Radius at which bowl labels are placed. */
export const BOWL_LABEL_RADIUS = 95;
/** Radius at which concourse labels are placed. */
export const CONCOURSE_LABEL_RADIUS = 151;
/** Radius at which gate markers sit. */
export const GATE_RADIUS = 184;
/** Radius at which gate labels are placed. */
export const GATE_LABEL_RADIUS = 208;

/** Annular sector path (used for bowl quadrants and concourse segments). */
export function sectorPath(
  rInner: number,
  rOuter: number,
  startDeg: number,
  endDeg: number,
): string {
  const outerStart = polarPoint(rOuter, startDeg);
  const outerEnd = polarPoint(rOuter, endDeg);
  const innerEnd = polarPoint(rInner, endDeg);
  const innerStart = polarPoint(rInner, startDeg);
  const largeArc = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${rOuter} ${rOuter} 0 ${largeArc} 0 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerEnd.x} ${innerEnd.y}`,
    `A ${rInner} ${rInner} 0 ${largeArc} 1 ${innerStart.x} ${innerStart.y}`,
    "Z",
  ].join(" ");
}

/** Rotated rectangle path for a gate pavilion, long axis tangent to the ring. */
export function gatePath(gateId: GateId): string {
  const angle = GATE_ANGLES[gateId];
  const center = polarPoint(GATE_RADIUS, angle);
  const radians = (angle * Math.PI) / 180;
  // Screen-space unit vectors (y is flipped in plan view).
  const radial = { x: Math.cos(radians), y: -Math.sin(radians) };
  const tangent = { x: -Math.sin(radians), y: -Math.cos(radians) };
  const halfLength = 13;
  const halfDepth = 8;

  const corner = (t: number, r: number): Point => ({
    x: Math.round((center.x + tangent.x * t + radial.x * r) * 10) / 10,
    y: Math.round((center.y + tangent.y * t + radial.y * r) * 10) / 10,
  });

  const c1 = corner(-halfLength, -halfDepth);
  const c2 = corner(halfLength, -halfDepth);
  const c3 = corner(halfLength, halfDepth);
  const c4 = corner(-halfLength, halfDepth);
  return `M ${c1.x} ${c1.y} L ${c2.x} ${c2.y} L ${c3.x} ${c3.y} L ${c4.x} ${c4.y} Z`;
}

/** Center point of a gate pavilion (for its letter). */
export function gateCenter(gateId: GateId): Point {
  return polarPoint(GATE_RADIUS, GATE_ANGLES[gateId]);
}

/** Position of a gate's occupancy chip, just outside the pavilion. */
export function gateLabelPoint(gateId: GateId): Point {
  return polarPoint(GATE_LABEL_RADIUS, GATE_ANGLES[gateId]);
}
