import { createInitialState, tick, type SimState } from "@/lib/simulation/engine";
import { buildSnapshot } from "@/lib/telemetry/snapshot";
import { type TelemetrySnapshot } from "@/lib/telemetry/types";
import { LIVE_SEED } from "@/lib/telemetry/host";
import { KICKOFF_MIN } from "@/lib/simulation/timeline";
import { mockAnnounce } from "@/lib/ai/announce";
import { type Announcement } from "@/lib/announcements/store";
import { useTelemetryStore } from "@/components/telemetry/store";

/**
 * Client-side finale demo. Instead of the shared SSE stream, it runs the SAME
 * deterministic engine locally at an accelerated pace and feeds the store's
 * `ingest` — so every surface reacts exactly as it does live, but the
 * evaluator sees the whole match-day arc (gates → kickoff surge → 52' Gate C
 * surge + alert + mitigation + multilingual PA broadcast → halftime spike →
 * egress) in about a minute.
 */

/** The scripted tour starts an hour before kickoff so the ramp is visible. */
const DEMO_START_MINUTE = KICKOFF_MIN - 60;
const DEMO_END_MINUTE = 320;
/** One sim-minute every 350ms → the full tour in ~90s. */
export const DEMO_STEP_MS = 350;

/** Gate C occupancy that triggers the scripted PA broadcast beat. */
const PA_TRIGGER_PCT = 85;

/** Handle to stop the running finale demo. */
export interface DemoHandle {
  readonly stop: () => void;
}

/**
 * The demo's PA beat: when the scripted second-half Gate C surge crosses the
 * threshold, the control room "broadcasts" the congestion announcement — via
 * the exact template pipeline the real PA Studio uses — and it lands on fan
 * surfaces in the viewer's language, exactly like a live broadcast would.
 */
function withDemoPa(
  snapshot: TelemetrySnapshot,
  existing: Announcement | null,
): { snapshot: TelemetrySnapshot; pa: Announcement | null } {
  let pa = existing;
  if (!pa && snapshot.phase === "second-half") {
    const gateC = snapshot.zones.find((zone) => zone.id === "gate-c");
    if (gateC && gateC.pct >= PA_TRIGGER_PCT) {
      pa = {
        id: "PA-DEMO-1",
        simMinute: snapshot.minute,
        translations: mockAnnounce(
          "Gate C is currently congested. For faster entry, please use Gate D.",
        ).translations,
      };
    }
  }
  return pa ? { snapshot: { ...snapshot, announcements: [pa] }, pa } : { snapshot, pa };
}

/** Start the accelerated demo. Returns a handle to stop it. */
export function startFinaleDemo(): DemoHandle {
  const store = useTelemetryStore.getState();
  store.setConnection("demo");

  let state: SimState = createInitialState(LIVE_SEED, DEMO_START_MINUTE);
  let pa: Announcement | null = null;
  store.ingest(buildSnapshot(state));

  const timer = setInterval(() => {
    if (state.minute >= DEMO_END_MINUTE) {
      state = createInitialState(LIVE_SEED, DEMO_START_MINUTE);
      pa = null; // The loop restarts the story, PA beat included.
    } else {
      state = tick(state);
    }
    const merged = withDemoPa(buildSnapshot(state), pa);
    pa = merged.pa;
    useTelemetryStore.getState().ingest(merged.snapshot);
  }, DEMO_STEP_MS);

  return {
    stop: () => {
      clearInterval(timer);
      // Hand control back to the live stream connection status.
      useTelemetryStore.getState().setConnection("connecting");
    },
  };
}
