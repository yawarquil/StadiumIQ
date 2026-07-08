import { nextRange, seedRng, type RngState } from "./prng";
import {
  CONCESSIONS,
  GATE_IDS,
  GATE_THROUGHPUT_PER_MIN,
  ZONES,
  ZONE_IDS,
  type GateId,
  type ZoneId,
  type ZoneKind,
} from "./stadium";
import { ewma } from "./queue";
import { gateArrivalRatePerMin, zoneTargetPct } from "./timeline";

/**
 * The deterministic simulation engine.
 *
 * One tick = one simulated minute. `tick` is a pure function: it never
 * mutates its input and threads PRNG state through the returned snapshot, so
 * the same seed always produces the same telemetry (engine.test.ts asserts
 * byte-identical runs). Delivery cadence (real-time vs accelerated demo) is
 * the transport layer's concern, not the engine's.
 */

/** Occupancy-fraction samples retained per zone for trend detection. */
export const HISTORY_LENGTH = 20;

/** Mutable per-tick occupancy state for one zone. */
export interface ZoneRuntime {
  /** People currently in the zone (never exceeds capacity). */
  readonly occupancy: number;
  /** Rolling occupancy fractions, oldest first, capped at HISTORY_LENGTH. */
  readonly history: readonly number[];
}

/** Mutable per-tick queue state for one gate. */
export interface GateRuntime {
  readonly queueLength: number;
  readonly throughputPerMin: number;
  /** Smoothed arrival-rate estimate (people/min) for wait prediction. */
  readonly arrivalEwma: number;
}

/** Mutable per-tick queue state for one concession stand. */
export interface ConcessionRuntime {
  readonly queueLength: number;
  readonly serviceRatePerMin: number;
}

/** The complete deterministic simulation state threaded through tick(). */
export interface SimState {
  readonly seed: number;
  readonly rngState: RngState;
  /** Minutes since gates opened. */
  readonly minute: number;
  readonly zones: Readonly<Record<ZoneId, ZoneRuntime>>;
  readonly gates: Readonly<Record<GateId, GateRuntime>>;
  readonly concessions: Readonly<Record<string, ConcessionRuntime>>;
}

/** How aggressively occupancy chases its timeline target, per zone kind. */
const DRIFT_ALPHA: Readonly<Record<ZoneKind, number>> = {
  bowl: 0.15,
  concourse: 0.22,
  gate: 0.3,
};

/** Random-walk noise amplitude as a fraction of capacity, per zone kind. */
const NOISE_AMPLITUDE: Readonly<Record<ZoneKind, number>> = {
  bowl: 0.008,
  concourse: 0.015,
  gate: 0.02,
};

/** Concession demand follows the concourse curve (halftime spike included). */
const CONCESSION_DEMAND_BASE = 1.5;
const CONCESSION_DEMAND_SCALE = 9;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Create the state at a given start minute (default: gates opening).
 * Occupancy begins on-target so a mid-day start looks plausible immediately.
 */
export function createInitialState(seed: number, startMinute = 0): SimState {
  const zones = {} as Record<ZoneId, ZoneRuntime>;
  for (const id of ZONE_IDS) {
    const capacity = ZONES[id].capacity;
    const occupancy = Math.round(zoneTargetPct(id, startMinute) * capacity);
    zones[id] = { occupancy, history: [round2(occupancy / capacity)] };
  }

  const gates = {} as Record<GateId, GateRuntime>;
  for (const id of GATE_IDS) {
    gates[id] = {
      queueLength: 0,
      throughputPerMin: GATE_THROUGHPUT_PER_MIN[id],
      arrivalEwma: round2(gateArrivalRatePerMin(id, startMinute)),
    };
  }

  const concessions: Record<string, ConcessionRuntime> = {};
  for (const stand of CONCESSIONS) {
    concessions[stand.id] = {
      queueLength: 0,
      serviceRatePerMin: stand.baseServiceRatePerMin,
    };
  }

  return { seed, rngState: seedRng(seed), minute: startMinute, zones, gates, concessions };
}

/** Advance the simulation by one minute. Pure: returns a new state. */
export function tick(state: SimState): SimState {
  const minute = state.minute + 1;
  let rng: RngState = state.rngState;

  const zones = {} as Record<ZoneId, ZoneRuntime>;
  for (const id of ZONE_IDS) {
    const zone = ZONES[id];
    const previous = state.zones[id];
    const target = zoneTargetPct(id, minute) * zone.capacity;

    const noiseDraw = nextRange(rng, -1, 1);
    rng = noiseDraw.state;

    const drift = (target - previous.occupancy) * DRIFT_ALPHA[zone.kind];
    const jitter = noiseDraw.value * zone.capacity * NOISE_AMPLITUDE[zone.kind];
    const occupancy = Math.round(clamp(previous.occupancy + drift + jitter, 0, zone.capacity));

    const history = [...previous.history, round2(occupancy / zone.capacity)].slice(-HISTORY_LENGTH);
    zones[id] = { occupancy, history };
  }

  const gates = {} as Record<GateId, GateRuntime>;
  for (const id of GATE_IDS) {
    const previous = state.gates[id];
    const arrivalDraw = nextRange(rng, 0.85, 1.15);
    rng = arrivalDraw.state;

    const arrivals = gateArrivalRatePerMin(id, minute) * arrivalDraw.value;
    const queueLength = round2(
      Math.max(0, previous.queueLength + arrivals - previous.throughputPerMin),
    );
    gates[id] = {
      queueLength,
      throughputPerMin: previous.throughputPerMin,
      arrivalEwma: round2(ewma(previous.arrivalEwma, arrivals)),
    };
  }

  // Concession demand tracks concourse crowding (halftime spike included);
  // the north curve is representative — all concourses share one shape.
  const concourseLoad = zoneTargetPct("concourse-n", minute);
  const concessions: Record<string, ConcessionRuntime> = {};
  for (const stand of CONCESSIONS) {
    const previous = state.concessions[stand.id];
    /* v8 ignore next -- state.concessions is built from the same CONCESSIONS constant. */
    if (!previous) continue;
    const demandDraw = nextRange(rng, 0.85, 1.15);
    rng = demandDraw.state;

    const demand =
      (CONCESSION_DEMAND_BASE + concourseLoad * CONCESSION_DEMAND_SCALE) * demandDraw.value;
    const queueLength = round2(
      Math.max(0, previous.queueLength + demand - previous.serviceRatePerMin),
    );
    concessions[stand.id] = { queueLength, serviceRatePerMin: previous.serviceRatePerMin };
  }

  return { seed: state.seed, rngState: rng, minute, zones, gates, concessions };
}
