import { findRoute, type RouteOptions, type RouteResult } from "./astar";
import { nodeById, nodesByKind, type NavNode, type NodeKind } from "./graph";

/**
 * Turn a raw route into screen-reader-friendly steps, and answer
 * "nearest X from here" questions. Step text itself is rendered by the UI
 * from dictionary templates (navigate.stepWalk etc.) so directions localize
 * into all six locales.
 */

/** Kind of turn-by-turn step (start, walk, stairs, elevator, ramp, arrive). */
export type StepKind = "start" | "walk" | "stairs" | "elevator" | "ramp" | "arrive";

/** One localized turn-by-turn direction step. */
export interface DirectionStep {
  readonly kind: StepKind;
  /** Node reached by this step (origin node for "start"). */
  readonly nodeId: string;
  readonly distanceM: number;
}

/** Wrap a route's edges in start/arrive steps, one step per edge. */
export function buildSteps(route: RouteResult): readonly DirectionStep[] {
  const first = route.nodeIds[0];
  const last = route.nodeIds[route.nodeIds.length - 1];
  /* v8 ignore next -- findRoute always returns at least one node id. */
  if (first === undefined || last === undefined) return [];

  const middle: DirectionStep[] = route.edges.map((edge) => ({
    kind: edge.mode,
    nodeId: edge.to,
    distanceM: edge.distanceM,
  }));

  return [
    { kind: "start", nodeId: first, distanceM: 0 },
    ...middle,
    { kind: "arrive", nodeId: last, distanceM: 0 },
  ];
}

/** Nearest point-of-interest plus the route that reaches it. */
export interface NearestPoiResult {
  readonly node: NavNode;
  readonly route: RouteResult;
}

/**
 * Cheapest-ETA POI of a kind from an origin node, under the given congestion
 * and accessibility options. Null when the origin is unknown or nothing of
 * that kind is reachable.
 */
export function nearestPoi(
  fromId: string,
  kind: NodeKind,
  options: RouteOptions,
): NearestPoiResult | null {
  if (!nodeById(fromId)) return null;

  let best: NearestPoiResult | null = null;
  for (const node of nodesByKind(kind)) {
    const route = findRoute(fromId, node.id, options);
    /* v8 ignore next -- every POI is reachable from every valid origin. */
    if (!route) continue;
    if (!best || route.etaMinutes < best.route.etaMinutes) {
      best = { node, route };
    }
  }
  return best;
}
