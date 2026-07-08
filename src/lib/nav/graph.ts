import {
  CONCESSIONS,
  DIRECTIONS,
  GATE_ANGLES,
  GATE_IDS,
  GATE_LETTERS,
  SEAT_SECTIONS,
  polarPoint,
  type ConcourseId,
  type Direction,
  type GateId,
  type Point,
  type ZoneId,
} from "@/lib/simulation/stadium";

/**
 * Walkable graph of the venue for congestion-aware routing.
 *
 * Topology: 8 gates → 8 concourse walkway nodes forming a ring → per-quadrant
 * bowl entries (stairs, plus one elevator at the quadrant's primary walkway
 * node) → seat sections. POIs (restrooms, stands, first aid, prayer room,
 * guest services, accessible seating) hang off the walkway ring. Every edge
 * carries the zone whose live occupancy congests it.
 *
 * Pure data + lookups; routing lives in ./astar.ts.
 */

/** What a nav-graph node represents (gate, walkway, POI, seat…). */
export type NodeKind =
  | "gate"
  | "walk"
  | "bowl-entry"
  | "section"
  | "accessible-seating"
  | "restroom"
  | "concession"
  | "first-aid"
  | "prayer"
  | "services";

/** Localizable label data for a node, resolved to text at render time. */
export type NodeLabel =
  | { readonly type: "gate"; readonly letter: string }
  | { readonly type: "concourse"; readonly direction: Direction }
  | { readonly type: "bowlEntry"; readonly direction: Direction }
  | { readonly type: "section"; readonly number: string }
  | { readonly type: "accessibleSeating"; readonly direction: Direction }
  | { readonly type: "restroom"; readonly direction: Direction }
  | { readonly type: "concession"; readonly name: string }
  | { readonly type: "firstAid"; readonly direction: Direction }
  | { readonly type: "prayer" }
  | { readonly type: "services"; readonly letter: string };

/** A point in the walkable graph with its congesting zone. */
export interface NavNode {
  readonly id: string;
  readonly kind: NodeKind;
  readonly point: Point;
  /** Zone whose occupancy describes crowding around this node (if any). */
  readonly zone: ZoneId | null;
  readonly label: NodeLabel;
}

/** How an edge is traversed — walk, stairs, elevator or ramp. */
export type EdgeMode = "walk" | "stairs" | "elevator" | "ramp";

/** A walkable connection weighted by the live occupancy of its zone. */
export interface NavEdge {
  readonly from: string;
  readonly to: string;
  readonly distanceM: number;
  readonly mode: EdgeMode;
  /** Zone whose live occupancy congests this edge. */
  readonly zone: ZoneId;
}

interface QuadrantLayout {
  readonly direction: Direction;
  readonly concourse: ConcourseId;
  readonly bowl: ZoneId;
  /** The two walkway ring nodes inside this quadrant, clockwise. */
  readonly walkNodes: readonly [string, string];
  /** Walkway node with the elevator, first aid post and services access. */
  readonly primary: string;
}

/** Clockwise gate order used to lay the concourse ring. */
const GATE_SEQUENCE: readonly GateId[] = GATE_IDS;

function walkIdFor(gate: GateId): string {
  return `walk-${gate.slice(-1)}`;
}

/** The four-quadrant layout the whole graph is generated from. */
export const QUADRANTS: readonly QuadrantLayout[] = [
  {
    direction: "north",
    concourse: "concourse-n",
    bowl: "bowl-n",
    walkNodes: ["walk-h", "walk-a"],
    primary: "walk-a",
  },
  {
    direction: "east",
    concourse: "concourse-e",
    bowl: "bowl-e",
    walkNodes: ["walk-b", "walk-c"],
    primary: "walk-c",
  },
  {
    direction: "south",
    concourse: "concourse-s",
    bowl: "bowl-s",
    walkNodes: ["walk-d", "walk-e"],
    primary: "walk-e",
  },
  {
    direction: "west",
    concourse: "concourse-w",
    bowl: "bowl-w",
    walkNodes: ["walk-f", "walk-g"],
    primary: "walk-g",
  },
];

const DIRECTION_ANGLE: Readonly<Record<Direction, number>> = {
  north: 90,
  east: 0,
  south: -90,
  west: 180,
};

function euclid(a: Point, b: Point): number {
  return Math.round(Math.hypot(a.x - b.x, a.y - b.y));
}

/** Which concourse zone a walkway ring node sits in (built once from QUADRANTS). */
const WALK_CONCOURSE: ReadonlyMap<string, ConcourseId> = new Map(
  QUADRANTS.flatMap((q) => q.walkNodes.map((walkId) => [walkId, q.concourse] as const)),
);
/** Which compass direction a walkway ring node faces (built once from QUADRANTS). */
const WALK_DIRECTION: ReadonlyMap<string, Direction> = new Map(
  QUADRANTS.flatMap((q) => q.walkNodes.map((walkId) => [walkId, q.direction] as const)),
);

/**
 * Mutable accumulator handed to each construction phase so the phases stay
 * small, independently readable functions instead of one 200-line builder.
 */
interface GraphBuilder {
  readonly addNode: (node: NavNode) => void;
  readonly addEdge: (
    from: string,
    to: string,
    distanceM: number,
    mode: EdgeMode,
    zone: ZoneId,
  ) => void;
  readonly pointOf: (id: string) => Point;
}

/** Gates and their at-grade walkway ring nodes, joined by ramps. */
function addGatesAndWalkways(b: GraphBuilder): void {
  for (const gate of GATE_SEQUENCE) {
    const walkId = walkIdFor(gate);
    const concourse = WALK_CONCOURSE.get(walkId);
    const direction = WALK_DIRECTION.get(walkId);
    /* v8 ignore next -- QUADRANTS covers all eight walkway nodes. */
    if (!concourse || !direction) throw new Error(`nav graph: unmapped walkway ${walkId}`);
    const angle = GATE_ANGLES[gate];
    b.addNode({
      id: gate,
      kind: "gate",
      point: polarPoint(180, angle),
      zone: gate,
      label: { type: "gate", letter: GATE_LETTERS[gate] },
    });
    b.addNode({
      id: walkId,
      kind: "walk",
      point: polarPoint(150, angle),
      zone: concourse,
      label: { type: "concourse", direction },
    });
    b.addEdge(gate, walkId, 30, "ramp", gate);
  }
}

const circularDistance = (a: number, b: number): number => Math.abs(((a - b + 540) % 360) - 180);

/** Nearest quadrant (by compass angle) that owns a concourse-ring edge midpoint. */
function ringEdgeOwner(midAngle: number): QuadrantLayout {
  let owner: QuadrantLayout | null = null;
  for (const quadrant of QUADRANTS) {
    if (
      owner === null ||
      circularDistance(midAngle, DIRECTION_ANGLE[quadrant.direction]) <
        circularDistance(midAngle, DIRECTION_ANGLE[owner.direction])
    ) {
      owner = quadrant;
    }
  }
  /* v8 ignore next -- QUADRANTS is a non-empty constant, the loop always picks one. */
  if (owner === null) throw new Error(`nav graph: no owner for ring edge at ${midAngle}`);
  return owner;
}

/**
 * The concourse ring. Each edge is congested by the quadrant its midpoint
 * physically crosses, so a quadrant owns the two edges meeting at its center
 * and boundary nodes always have an escape through the neighboring quadrant.
 */
function addConcourseRing(b: GraphBuilder): void {
  for (let i = 0; i < GATE_SEQUENCE.length; i++) {
    const currentGate = GATE_SEQUENCE[i];
    const nextGate = GATE_SEQUENCE[(i + 1) % GATE_SEQUENCE.length];
    /* v8 ignore next -- index arithmetic stays inside the fixed-length array. */
    if (!currentGate || !nextGate) continue;
    let angleA = GATE_ANGLES[currentGate];
    let angleB = GATE_ANGLES[nextGate];
    if (Math.abs(angleA - angleB) > 180) {
      if (angleA < angleB) angleA += 360;
      else angleB += 360;
    }
    const owner = ringEdgeOwner((angleA + angleB) / 2);
    b.addEdge(walkIdFor(currentGate), walkIdFor(nextGate), 115, "walk", owner.concourse);
  }
}

/** Per-quadrant bowl entry, elevator, accessible-seating node, restrooms and first-aid post. */
function addQuadrantFeatures(b: GraphBuilder): void {
  for (const quadrant of QUADRANTS) {
    const angle = DIRECTION_ANGLE[quadrant.direction];
    const entryId = `entry-${quadrant.concourse.slice(-1)}`;
    b.addNode({
      id: entryId,
      kind: "bowl-entry",
      point: polarPoint(120, angle),
      zone: quadrant.bowl,
      label: { type: "bowlEntry", direction: quadrant.direction },
    });

    for (const walkId of quadrant.walkNodes) {
      b.addEdge(
        walkId,
        entryId,
        euclid(b.pointOf(walkId), b.pointOf(entryId)),
        "stairs",
        quadrant.bowl,
      );
    }
    b.addEdge(
      quadrant.primary,
      entryId,
      euclid(b.pointOf(quadrant.primary), b.pointOf(entryId)) + 25,
      "elevator",
      quadrant.bowl,
    );

    const accessId = `access-${quadrant.concourse.slice(-1)}`;
    b.addNode({
      id: accessId,
      kind: "accessible-seating",
      point: polarPoint(110, angle + 12),
      zone: quadrant.bowl,
      label: { type: "accessibleSeating", direction: quadrant.direction },
    });
    b.addEdge(quadrant.primary, accessId, 60, "ramp", quadrant.concourse);

    quadrant.walkNodes.forEach((walkId, index) => {
      const restroomId = `restroom-${quadrant.concourse.slice(-1)}-${index + 1}`;
      b.addNode({
        id: restroomId,
        kind: "restroom",
        point: polarPoint(158, angle + (index === 0 ? -18 : 18)),
        zone: quadrant.concourse,
        label: { type: "restroom", direction: quadrant.direction },
      });
      b.addEdge(walkId, restroomId, 15, "walk", quadrant.concourse);
    });

    const aidId = `aid-${quadrant.concourse.slice(-1)}`;
    b.addNode({
      id: aidId,
      kind: "first-aid",
      point: polarPoint(160, angle + 6),
      zone: quadrant.concourse,
      label: { type: "firstAid", direction: quadrant.direction },
    });
    b.addEdge(quadrant.primary, aidId, 18, "walk", quadrant.concourse);
  }
}

/** Seat sections, each hanging off its quadrant's bowl entry. */
function addSeatSections(b: GraphBuilder): void {
  for (const section of SEAT_SECTIONS) {
    const quadrant = QUADRANTS.find((candidate) => candidate.bowl === section.bowl);
    /* v8 ignore next -- every section's bowl id maps to a quadrant. */
    if (!quadrant) throw new Error(`nav graph: no quadrant for section ${section.id}`);
    const nodeId = `section-${section.id}`;
    b.addNode({
      id: nodeId,
      kind: "section",
      point: section.point,
      zone: section.bowl,
      label: { type: "section", number: section.id },
    });
    b.addEdge(
      `entry-${quadrant.concourse.slice(-1)}`,
      nodeId,
      section.entryDistanceM,
      "walk",
      section.bowl,
    );
  }
}

/** Concession stands: slots 0-2 attach to a quadrant's first walkway node, 3-5 to the second. */
function addConcessions(b: GraphBuilder): void {
  for (const stand of CONCESSIONS) {
    const quadrant = QUADRANTS.find((candidate) => candidate.concourse === stand.concourse);
    /* v8 ignore next -- every stand's concourse id maps to a quadrant. */
    if (!quadrant) throw new Error(`nav graph: no quadrant for stand ${stand.id}`);
    const walkId = stand.quadrantSlot < 3 ? quadrant.walkNodes[0] : quadrant.walkNodes[1];
    b.addNode({
      id: stand.id,
      kind: "concession",
      point: stand.point,
      zone: stand.concourse,
      label: { type: "concession", name: stand.name },
    });
    b.addEdge(walkId, stand.id, 12 + (stand.quadrantSlot % 3) * 4, "walk", stand.concourse);
  }
}

/** Prayer room and guest-services posts hanging off the walkway ring. */
function addAmenities(b: GraphBuilder): void {
  // Prayer room (West Concourse, by Gate G — mirrored in the knowledge base).
  b.addNode({
    id: "prayer-w",
    kind: "prayer",
    point: polarPoint(162, 172),
    zone: "concourse-w",
    label: { type: "prayer" },
  });
  b.addEdge("walk-g", "prayer-w", 20, "walk", "concourse-w");

  // Guest services beside Gates A, C, E and G (wheelchair loan, lost & found…).
  for (const gate of ["gate-a", "gate-c", "gate-e", "gate-g"] as const) {
    const walkId = walkIdFor(gate);
    const concourse = WALK_CONCOURSE.get(walkId);
    /* v8 ignore next -- QUADRANTS covers all eight walkway nodes. */
    if (!concourse) throw new Error(`nav graph: unmapped walkway ${walkId}`);
    b.addNode({
      id: `services-${gate.slice(-1)}`,
      kind: "services",
      point: polarPoint(168, GATE_ANGLES[gate] - 8),
      zone: concourse,
      label: { type: "services", letter: GATE_LETTERS[gate] },
    });
    b.addEdge(walkId, `services-${gate.slice(-1)}`, 12, "walk", concourse);
  }
}

/** Assemble the full venue graph by running each construction phase in dependency order. */
function buildGraph(): { nodes: readonly NavNode[]; edges: readonly NavEdge[] } {
  const nodes: NavNode[] = [];
  const edges: NavEdge[] = [];
  const nodeIndex = new Map<string, NavNode>();
  const builder: GraphBuilder = {
    addNode: (node) => {
      nodes.push(node);
      nodeIndex.set(node.id, node);
    },
    addEdge: (from, to, distanceM, mode, zone) => {
      edges.push({ from, to, distanceM, mode, zone });
    },
    pointOf: (id) => {
      const node = nodeIndex.get(id);
      /* v8 ignore next -- construction order guarantees nodes exist before use. */
      if (!node) throw new Error(`nav graph: unknown node ${id}`);
      return node.point;
    },
  };

  // Order matters: later phases read points/nodes the earlier phases added.
  addGatesAndWalkways(builder);
  addConcourseRing(builder);
  addQuadrantFeatures(builder);
  addSeatSections(builder);
  addConcessions(builder);
  addAmenities(builder);

  return { nodes, edges };
}

const graph = buildGraph();

/** Every node in the assembled venue graph. */
export const NAV_NODES: readonly NavNode[] = graph.nodes;
/** Every undirected edge in the assembled venue graph. */
export const NAV_EDGES: readonly NavEdge[] = graph.edges;

const NODE_BY_ID = new Map(NAV_NODES.map((node) => [node.id, node]));

/** Look up a graph node by id (undefined if unknown). */
export function nodeById(id: string): NavNode | undefined {
  return NODE_BY_ID.get(id);
}

/** All graph nodes of a given kind (e.g. every restroom). */
export function nodesByKind(kind: NodeKind): readonly NavNode[] {
  return NAV_NODES.filter((node) => node.kind === kind);
}

/** Directed adjacency (both directions of every undirected edge). */
export interface DirectedEdge {
  readonly to: string;
  readonly distanceM: number;
  readonly mode: EdgeMode;
  readonly zone: ZoneId;
}

const ADJACENCY: ReadonlyMap<string, readonly DirectedEdge[]> = (() => {
  const map = new Map<string, DirectedEdge[]>();
  const push = (from: string, edge: DirectedEdge): void => {
    const list = map.get(from);
    if (list) list.push(edge);
    else map.set(from, [edge]);
  };
  for (const edge of NAV_EDGES) {
    push(edge.from, { to: edge.to, distanceM: edge.distanceM, mode: edge.mode, zone: edge.zone });
    push(edge.to, { to: edge.from, distanceM: edge.distanceM, mode: edge.mode, zone: edge.zone });
  }
  return map;
})();

/** Directed adjacency for A* — both directions of each edge. */
export function neighborsOf(id: string): readonly DirectedEdge[] {
  return ADJACENCY.get(id) ?? [];
}

export { DIRECTIONS };
