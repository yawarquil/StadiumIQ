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

export const LIVE_SEED = 2026;
export const LIVE_TICK_MS = 3000;
/** The live loop starts mid-arrival so dashboards are interesting instantly. */
const LOOP_START_MINUTE = 120;

type Listener = (snapshot: TelemetrySnapshot) => void;

export interface TelemetryHub {
  readonly current: () => TelemetrySnapshot;
  readonly subscribe: (listener: Listener) => () => void;
}

function createHub(): TelemetryHub {
  let state: SimState = createInitialState(LIVE_SEED, LOOP_START_MINUTE);
  let snapshot = buildSnapshot(state);
  const listeners = new Set<Listener>();

  const timer = setInterval(() => {
    state =
      state.minute >= SIM_END_MIN ? createInitialState(LIVE_SEED, LOOP_START_MINUTE) : tick(state);
    snapshot = buildSnapshot(state);
    for (const listener of listeners) {
      listener(snapshot);
    }
  }, LIVE_TICK_MS);
  // Never block process shutdown on the sim loop.
  if (typeof timer === "object") timer.unref();

  return {
    current: () => snapshot,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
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
