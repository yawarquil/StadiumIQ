"use client";

import { useMemo, useState } from "react";
import { findRoute, type RouteResult } from "@/lib/nav/astar";
import { nearestPoi } from "@/lib/nav/directions";
import { type NodeKind } from "@/lib/nav/graph";
import { isZoneId, type ZoneId } from "@/lib/simulation/stadium";
import { useTelemetryStore } from "@/components/telemetry/store";

/** Where the fan wants to go: a category of POI, or a specific seat section. */
export type RouteTarget =
  | { readonly kind: "poi"; readonly poiKind: NodeKind }
  | { readonly kind: "section"; readonly sectionId: string };

/** Routing state + the live-congestion-weighted result, kept out of the view. */
export interface RoutePlanner {
  readonly fromId: string;
  readonly setFromId: (id: string) => void;
  readonly accessible: boolean;
  readonly toggleAccessible: () => void;
  readonly target: RouteTarget | null;
  readonly setTarget: (target: RouteTarget) => void;
  readonly route: RouteResult | null;
  readonly routeUsesCongestedZone: boolean;
}

/**
 * Congestion-aware routing state machine, extracted from the planner view so
 * the A*-over-live-occupancy computation (and its memoization) is isolated and
 * the component is pure JSX over `route`.
 */
export function useRoutePlanner(): RoutePlanner {
  const snapshot = useTelemetryStore((state) => state.snapshot);
  const [fromId, setFromId] = useState("gate-c");
  const [accessible, setAccessible] = useState(false);
  const [target, setTarget] = useState<RouteTarget | null>(null);

  const congestion = useMemo(() => {
    const map: Partial<Record<ZoneId, number>> = {};
    for (const zone of snapshot?.zones ?? []) {
      if (isZoneId(zone.id)) map[zone.id] = zone.pct / 100;
    }
    return map;
  }, [snapshot?.zones]);

  const options = useMemo(() => ({ accessible, congestion }), [accessible, congestion]);

  const route = useMemo<RouteResult | null>(() => {
    if (!target) return null;
    if (target.kind === "section") return findRoute(fromId, `section-${target.sectionId}`, options);
    return nearestPoi(fromId, target.poiKind, options)?.route ?? null;
  }, [fromId, target, options]);

  const routeUsesCongestedZone = useMemo(
    () => (route ? route.edges.some((edge) => (congestion[edge.zone] ?? 0) > 0.55) : false),
    [route, congestion],
  );

  return {
    fromId,
    setFromId,
    accessible,
    toggleAccessible: () => {
      setAccessible((current) => !current);
    },
    target,
    setTarget,
    route,
    routeUsesCongestedZone,
  };
}
