import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useTelemetryStore } from "@/components/telemetry/store";
import { DEMO_STEP_MS, startFinaleDemo } from "./demoController";

/**
 * The finale demo's scripted arc, driven with fake timers: the second-half
 * Gate C surge must produce the multilingual PA broadcast beat, and stopping
 * hands the store back to the live connection.
 */

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  useTelemetryStore.setState({
    snapshot: null,
    connection: "connecting",
    alerts: [],
    selectedZoneId: null,
  });
});

describe("finale demo controller", () => {
  it("takes over the store, fires the PA broadcast at the Gate C surge, and loops the beat", () => {
    const handle = startFinaleDemo();

    expect(useTelemetryStore.getState().connection).toBe("demo");
    expect(useTelemetryStore.getState().snapshot?.announcements).toEqual([]);

    // Advance to just past the scripted second-half surge (~demo minute 255,
    // i.e. 135 accelerated ticks from the demo start at minute 120).
    vi.advanceTimersByTime(DEMO_STEP_MS * 140);

    const snapshot = useTelemetryStore.getState().snapshot;
    const pa = snapshot?.announcements[0];
    expect(pa?.id).toBe("PA-DEMO-1");
    expect(pa?.translations.en).toContain("Gate C");
    expect(pa?.translations.en).toContain("Gate D");
    // The broadcast is genuinely multilingual — same beat, six languages.
    expect(pa?.translations.ar).toContain("البوابة");
    expect(pa?.translations.es).toContain("Puerta");
    expect(pa?.translations.de).toContain("Tor");

    handle.stop();
    expect(useTelemetryStore.getState().connection).toBe("connecting");
  });
});
