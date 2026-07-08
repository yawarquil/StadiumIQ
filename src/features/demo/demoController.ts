import { createInitialState, tick, type SimState } from "@/lib/simulation/engine";
import { buildSnapshot } from "@/lib/telemetry/snapshot";
import { LIVE_SEED } from "@/lib/telemetry/host";
import { KICKOFF_MIN } from "@/lib/simulation/timeline";
import { useTelemetryStore } from "@/features/telemetry/store";

/**
 * Client-side finale demo. Instead of the shared SSE stream, it runs the SAME
 * deterministic engine locally at an accelerated pace and feeds the store's
 * `ingest` — so every surface reacts exactly as it does live, but the
 * evaluator sees the whole match-day arc (gates → kickoff surge → 52' Gate C
 * surge + alert + mitigation → halftime spike → egress) in about a minute.
 */

/** The scripted tour starts an hour before kickoff so the ramp is visible. */
const DEMO_START_MINUTE = KICKOFF_MIN - 60;
const DEMO_END_MINUTE = 320;
/** One sim-minute every 350ms → the full tour in ~90s. */
export const DEMO_STEP_MS = 350;

export interface DemoHandle {
  readonly stop: () => void;
}

/** Start the accelerated demo. Returns a handle to stop it. */
export function startFinaleDemo(): DemoHandle {
  const store = useTelemetryStore.getState();
  store.setConnection("demo");

  let state: SimState = createInitialState(LIVE_SEED, DEMO_START_MINUTE);
  store.ingest(buildSnapshot(state));

  const timer = setInterval(() => {
    state =
      state.minute >= DEMO_END_MINUTE
        ? createInitialState(LIVE_SEED, DEMO_START_MINUTE)
        : tick(state);
    useTelemetryStore.getState().ingest(buildSnapshot(state));
  }, DEMO_STEP_MS);

  return {
    stop: () => {
      clearInterval(timer);
      // Hand control back to the live stream connection status.
      useTelemetryStore.getState().setConnection("connecting");
    },
  };
}
