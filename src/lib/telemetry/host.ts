import { createInitialState, tick, type SimState } from "@/lib/simulation/engine";
import { SIM_END_MIN } from "@/lib/simulation/timeline";
import { buildSnapshot, type TelemetrySnapshot } from "./snapshot";

/**
 * Server-side telemetry hub: ONE simulation instance per server process,
 * shared by every SSE subscriber and the polling endpoint.
 *
 * Live pacing: one simulated minute every 3 seconds (a full match day plays
 * out in ~12 real minutes — honest, labeled acceleration). The day loops so
 * the demo is always mid-story. The instance is stashed on globalThis to
 * survive dev-server hot reloads.
 */

/** Fixed seed so the live server and the demo tell the identical story. */
export const LIVE_SEED = 2026;
/** Wall-clock interval between live simulation ticks. */
export const LIVE_TICK_MS = 3000;
/** The live loop starts mid-arrival so dashboards are interesting instantly. */
const LOOP_START_MINUTE = 120;

type Listener = (snapshot: TelemetrySnapshot) => void;

/** One rolling occupancy sample kept for the handover briefing. */
export interface HubHistorySample {
  readonly minute: number;
  readonly zonesPct: Readonly<Record<string, number>>;
}

/** Process-wide simulation loop that fans one snapshot out to all subscribers. */
export interface TelemetryHub {
  readonly current: () => TelemetrySnapshot;
  readonly subscribe: (listener: Listener) => () => void;
  /** Rolling ~2 sim-hours of occupancy samples (one every 5 sim-minutes). */
  readonly history: () => readonly HubHistorySample[];
}

function createHub(): TelemetryHub {
  let state: SimState = createInitialState(LIVE_SEED, LOOP_START_MINUTE);
  let snapshot = buildSnapshot(state);
  const listeners = new Set<Listener>();
  const historySamples: HubHistorySample[] = [];

  const sampleHistory = (): void => {
    if (snapshot.minute % 5 !== 0) return;
    const zonesPct: Record<string, number> = {};
    for (const zone of snapshot.zones) zonesPct[zone.id] = zone.pct;
    historySamples.push({ minute: snapshot.minute, zonesPct });
    if (historySamples.length > 24) historySamples.shift();
  };
  sampleHistory();

  const timer = setInterval(() => {
    state =
      state.minute >= SIM_END_MIN ? createInitialState(LIVE_SEED, LOOP_START_MINUTE) : tick(state);
    snapshot = buildSnapshot(state);
    sampleHistory();
    for (const listener of listeners) {
      listener(snapshot);
    }
  }, LIVE_TICK_MS);
  // Never block process shutdown on the sim loop.
  /* v8 ignore next -- false side only exists in browser-typed setInterval (returns a number) */
  if (typeof timer === "object") timer.unref();

  return {
    current: () => snapshot,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    history: () => historySamples,
  };
}

interface HubGlobal {
  __stadiumiqTelemetryHub?: TelemetryHub;
}

/** Get (or lazily create) the process-wide hub. */
export function getTelemetryHub(): TelemetryHub {
  const store = globalThis as HubGlobal;
  store.__stadiumiqTelemetryHub ??= createHub();
  return store.__stadiumiqTelemetryHub;
}
