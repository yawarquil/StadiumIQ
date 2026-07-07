import { type SimState } from "./engine";
import { gateStatusFor, littlesLawWaitMinutes, type GateStatus } from "./queue";
import {
  CONCESSIONS,
  GATE_IDS,
  ZONES,
  ZONE_IDS,
  type ConcourseId,
  type GateId,
  type ZoneId,
  type ZoneKind,
} from "./stadium";

/**
 * Read-model selectors over SimState. The UI (and the Ops Copilot tool layer)
 * consume these snapshots instead of poking at raw engine state.
 */

export type Trend = "up" | "down" | "flat";

/** Compare recent vs prior occupancy samples; ±2pp counts as movement. */
export function trendFor(history: readonly number[]): Trend {
  if (history.length < 6) return "flat";
  const recent = history.slice(-3);
  const prior = history.slice(-6, -3);
  const mean = (values: readonly number[]): number =>
    values.reduce((sum, value) => sum + value, 0) / values.length;
  const delta = mean(recent) - mean(prior);
  if (delta > 0.02) return "up";
  if (delta < -0.02) return "down";
  return "flat";
}

export interface ZoneSnapshot {
  readonly id: ZoneId;
  readonly kind: ZoneKind;
  readonly capacity: number;
  readonly occupancy: number;
  /** Occupancy percentage, 0–100 integer. */
  readonly pct: number;
  readonly trend: Trend;
}

export function zoneSnapshot(state: SimState, id: ZoneId): ZoneSnapshot {
  const zone = ZONES[id];
  const runtime = state.zones[id];
  return {
    id,
    kind: zone.kind,
    capacity: zone.capacity,
    occupancy: runtime.occupancy,
    pct: Math.round((runtime.occupancy / zone.capacity) * 100),
    trend: trendFor(runtime.history),
  };
}

export function allZoneSnapshots(state: SimState): readonly ZoneSnapshot[] {
  return ZONE_IDS.map((id) => zoneSnapshot(state, id));
}

/** Zones ordered by occupancy percentage, busiest first. */
export function busiestZones(state: SimState, count: number): readonly ZoneSnapshot[] {
  return [...allZoneSnapshots(state)].sort((a, b) => b.pct - a.pct).slice(0, count);
}

export interface GateSnapshot {
  readonly id: GateId;
  readonly queueLength: number;
  readonly throughputPerMin: number;
  readonly arrivalPerMin: number;
  readonly predictedWaitMinutes: number;
  readonly status: GateStatus;
}

export function gateSnapshot(state: SimState, id: GateId): GateSnapshot {
  const gate = state.gates[id];
  const wait = littlesLawWaitMinutes(gate.queueLength, gate.throughputPerMin);
  return {
    id,
    queueLength: Math.round(gate.queueLength),
    throughputPerMin: gate.throughputPerMin,
    arrivalPerMin: Math.round(gate.arrivalEwma * 10) / 10,
    predictedWaitMinutes: Math.round(wait * 10) / 10,
    status: gateStatusFor(wait),
  };
}

export function allGateSnapshots(state: SimState): readonly GateSnapshot[] {
  return GATE_IDS.map((id) => gateSnapshot(state, id));
}

export interface ConcessionSnapshot {
  readonly id: string;
  readonly name: string;
  readonly concourse: ConcourseId;
  readonly queueLength: number;
  readonly waitMinutes: number;
}

export function concessionSnapshots(state: SimState): readonly ConcessionSnapshot[] {
  return CONCESSIONS.map((stand) => {
    const runtime = state.concessions[stand.id];
    const queueLength = runtime ? Math.round(runtime.queueLength) : 0;
    const rate = runtime?.serviceRatePerMin ?? stand.baseServiceRatePerMin;
    return {
      id: stand.id,
      name: stand.name,
      concourse: stand.concourse,
      queueLength,
      waitMinutes: Math.round(littlesLawWaitMinutes(queueLength, rate) * 10) / 10,
    };
  });
}
