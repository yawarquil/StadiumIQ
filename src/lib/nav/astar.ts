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

  const congestion = options.congestion;
  const gScore = new Map<string, number>([[fromId, 0]]);
  const cameFrom = new Map<string, RouteEdge>();
  const open = new Map<string, number>([[fromId, heuristic(start, goal)]]);
  const closed = new Set<string>();

  while (open.size > 0) {
    // Extract the open node with the lowest f-score (graph is small: 80-ish
    // nodes, so a linear scan beats heap bookkeeping).
    let currentId: string | null = null;
    let bestF = Number.POSITIVE_INFINITY;
    for (const [id, f] of open) {
      if (f < bestF) {
        bestF = f;
        currentId = id;
      }
    }
    /* v8 ignore next -- open is non-empty here, the scan always yields a node. */
    if (currentId === null) break;
    if (currentId === toId) break;

    open.delete(currentId);
    closed.add(currentId);
    /* v8 ignore next -- every node in open received a gScore when enqueued. */
    const currentG = gScore.get(currentId) ?? Number.POSITIVE_INFINITY;

    for (const edge of neighborsOf(currentId)) {
      if (options.accessible && edge.mode === "stairs") continue;
      if (closed.has(edge.to)) continue;
      const neighbor = nodeById(edge.to);
      /* v8 ignore next -- edges only reference known nodes (graph integrity test). */
      if (!neighbor) continue;

      const tentativeG = currentG + edgeCost(edge.distanceM, edge.zone, congestion);
      const knownG = gScore.get(edge.to) ?? Number.POSITIVE_INFINITY;
      if (tentativeG >= knownG) continue;

      gScore.set(edge.to, tentativeG);
      cameFrom.set(edge.to, {
        from: currentId,
        to: edge.to,
        distanceM: edge.distanceM,
        mode: edge.mode,
        zone: edge.zone,
      });
      open.set(edge.to, tentativeG + heuristic(neighbor, goal));
    }
  }

  /* v8 ignore next 2 -- the stadium graph is fully connected (no-islands test);
     kept for forward-compatibility with maintenance closures. */
  if (!cameFrom.has(toId)) return null;

  const edges: RouteEdge[] = [];
  let cursor = toId;
  while (cursor !== fromId) {
    const edge = cameFrom.get(cursor);
    /* v8 ignore next -- reconstruction can't dead-end: cameFrom chains to fromId. */
    if (!edge) return null;
    edges.unshift(edge);
    cursor = edge.from;
  }

  const nodeIds = [fromId, ...edges.map((edge) => edge.to)];
  const distanceM = edges.reduce((sum, edge) => sum + edge.distanceM, 0);
  const adjustedMinutes = edges.reduce((sum, edge) => {
    const dwell = edge.mode === "elevator" ? ELEVATOR_DWELL_MIN : 0;
    return sum + edgeCost(edge.distanceM, edge.zone, congestion) / WALK_SPEED_M_PER_MIN + dwell;
  }, 0);

  return {
    nodeIds,
    edges,
    distanceM,
    etaMinutes: Math.round(adjustedMinutes * 10) / 10,
  };
}
