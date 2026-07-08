import { type ZoneId } from "@/lib/simulation/stadium";
import { neighborsOf, nodeById, type EdgeMode, type NavNode } from "./graph";

/**
 * Congestion-aware A* over the stadium graph.
 *
 * Edge cost = distance × (1 + congestionFactor(zone occupancy)). The straight
 * -line heuristic stays admissible because the factor is never negative, so
 * A* returns true shortest paths under the live congestion snapshot.
 */

/** Routing knobs: accessible-only and the live congestion weights. */
export interface RouteOptions {
  /** Skip stairs edges entirely; elevators/ramps keep the graph connected. */
  readonly accessible?: boolean;
  /** Live occupancy fraction (0..1) per zone; omitted zones read as free. */
  readonly congestion?: Readonly<Partial<Record<ZoneId, number>>>;
}

/** One traversed edge in a computed route. */
export interface RouteEdge {
  readonly from: string;
  readonly to: string;
  readonly distanceM: number;
  readonly mode: EdgeMode;
  readonly zone: ZoneId;
}

/** A computed route: ordered edges plus total distance and ETA. */
export interface RouteResult {
  readonly nodeIds: readonly string[];
  readonly edges: readonly RouteEdge[];
  /** Raw walking distance (meters), congestion-independent. */
  readonly distanceM: number;
  /** Congestion-adjusted estimate, including elevator dwell. */
  readonly etaMinutes: number;
}

/** Average concourse walking speed (meters/minute). */
const WALK_SPEED_M_PER_MIN = 75;
/** Fixed dwell added per elevator leg (call + ride). */
const ELEVATOR_DWELL_MIN = 0.5;
/** Cost multiplier cap: a fully-packed zone quintuples an edge. */
const MAX_CONGESTION_FACTOR = 4;

/**
 * Map zone occupancy (0..1) to an edge-cost factor. Free flow below 55%
 * occupancy, then quadratic growth to the cap — small crowds barely matter,
 * dense crowds dominate routing.
 */
export function congestionFactor(occupancyPct: number): number {
  if (occupancyPct <= 0.55) return 0;
  const normalized = (occupancyPct - 0.55) / 0.45;
  return Math.min(MAX_CONGESTION_FACTOR, normalized * normalized * MAX_CONGESTION_FACTOR);
}

function edgeCost(distanceM: number, zone: ZoneId, congestion: RouteOptions["congestion"]): number {
  const occupancy = congestion?.[zone] ?? 0;
  return distanceM * (1 + congestionFactor(occupancy));
}

function heuristic(a: NavNode, b: NavNode): number {
  return Math.hypot(a.point.x - b.point.x, a.point.y - b.point.y);
}

/** Pop the open-set node with the lowest f-score (linear scan: ~80 nodes). */
function popLowestF(open: Map<string, number>): string | null {
  let currentId: string | null = null;
  let bestF = Number.POSITIVE_INFINITY;
  for (const [id, f] of open) {
    if (f < bestF) {
      bestF = f;
      currentId = id;
    }
  }
  return currentId;
}

/** Mutable A* search state shared by the relaxation step. */
interface SearchState {
  readonly gScore: Map<string, number>;
  readonly cameFrom: Map<string, RouteEdge>;
  readonly open: Map<string, number>;
  readonly closed: Set<string>;
}

/** Relax every edge out of `currentId`, updating scores and the open set. */
function relaxNeighbors(
  currentId: string,
  goal: NavNode,
  state: SearchState,
  options: RouteOptions,
): void {
  /* v8 ignore next -- every node in open received a gScore when enqueued. */
  const currentG = state.gScore.get(currentId) ?? Number.POSITIVE_INFINITY;
  for (const edge of neighborsOf(currentId)) {
    if (options.accessible && edge.mode === "stairs") continue;
    if (state.closed.has(edge.to)) continue;
    const neighbor = nodeById(edge.to);
    /* v8 ignore next -- edges only reference known nodes (graph integrity test). */
    if (!neighbor) continue;

    const tentativeG = currentG + edgeCost(edge.distanceM, edge.zone, options.congestion);
    const knownG = state.gScore.get(edge.to) ?? Number.POSITIVE_INFINITY;
    if (tentativeG >= knownG) continue;

    state.gScore.set(edge.to, tentativeG);
    state.cameFrom.set(edge.to, {
      from: currentId,
      to: edge.to,
      distanceM: edge.distanceM,
      mode: edge.mode,
      zone: edge.zone,
    });
    state.open.set(edge.to, tentativeG + heuristic(neighbor, goal));
  }
}

/** Walk cameFrom links back from the goal into an ordered edge list. */
function reconstructPath(
  fromId: string,
  toId: string,
  cameFrom: ReadonlyMap<string, RouteEdge>,
): RouteEdge[] | null {
  const edges: RouteEdge[] = [];
  let cursor = toId;
  while (cursor !== fromId) {
    const edge = cameFrom.get(cursor);
    /* v8 ignore next -- reconstruction can't dead-end: cameFrom chains to fromId. */
    if (!edge) return null;
    edges.unshift(edge);
    cursor = edge.from;
  }
  return edges;
}

/**
 * Find the cheapest route between two nodes under the given congestion
 * snapshot. Returns null when either node is unknown or unreachable.
 */
export function findRoute(fromId: string, toId: string, options: RouteOptions): RouteResult | null {
  const start = nodeById(fromId);
  const goal = nodeById(toId);
  if (!start || !goal) return null;
  if (fromId === toId) {
    return { nodeIds: [fromId], edges: [], distanceM: 0, etaMinutes: 0 };
  }

  const state: SearchState = {
    gScore: new Map([[fromId, 0]]),
    cameFrom: new Map(),
    open: new Map([[fromId, heuristic(start, goal)]]),
    closed: new Set(),
  };

  while (state.open.size > 0) {
    const currentId = popLowestF(state.open);
    /* v8 ignore next -- open is non-empty here, the scan always yields a node. */
    if (currentId === null) break;
    if (currentId === toId) break;
    state.open.delete(currentId);
    state.closed.add(currentId);
    relaxNeighbors(currentId, goal, state, options);
  }

  /* v8 ignore next 2 -- the stadium graph is fully connected (no-islands test);
     kept for forward-compatibility with maintenance closures. */
  if (!state.cameFrom.has(toId)) return null;
  const edges = reconstructPath(fromId, toId, state.cameFrom);
  /* v8 ignore next -- see reconstructPath: chains always terminate at fromId. */
  if (!edges) return null;

  const nodeIds = [fromId, ...edges.map((edge) => edge.to)];
  const distanceM = edges.reduce((sum, edge) => sum + edge.distanceM, 0);
  const adjustedMinutes = edges.reduce((sum, edge) => {
    const dwell = edge.mode === "elevator" ? ELEVATOR_DWELL_MIN : 0;
    return (
      sum + edgeCost(edge.distanceM, edge.zone, options.congestion) / WALK_SPEED_M_PER_MIN + dwell
    );
  }, 0);

  return {
    nodeIds,
    edges,
    distanceM,
    etaMinutes: Math.round(adjustedMinutes * 10) / 10,
  };
}
