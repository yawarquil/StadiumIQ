// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LIVE_TICK_MS, getTelemetryHub } from "./host";

interface HubGlobal {
  __stadiumiqTelemetryHub?: unknown;
}

beforeEach(() => {
  vi.useFakeTimers();
  (globalThis as HubGlobal).__stadiumiqTelemetryHub = undefined;
});

afterEach(() => {
  (globalThis as HubGlobal).__stadiumiqTelemetryHub = undefined;
  vi.useRealTimers();
});

describe("telemetry hub", () => {
  it("advances one sim-minute per tick and notifies subscribers", () => {
    const hub = getTelemetryHub();
    const start = hub.current().minute;
    const seen: number[] = [];
    const unsubscribe = hub.subscribe((snapshot) => seen.push(snapshot.minute));

    vi.advanceTimersByTime(LIVE_TICK_MS * 3);

    expect(seen).toEqual([start + 1, start + 2, start + 3]);
    expect(hub.current().minute).toBe(start + 3);

    unsubscribe();
    vi.advanceTimersByTime(LIVE_TICK_MS);
    expect(seen).toHaveLength(3);
  });

  it("is a process-wide singleton", () => {
    expect(getTelemetryHub()).toBe(getTelemetryHub());
  });

  it("loops back to the pre-match window at day end and caps history at 24 samples", () => {
    const hub = getTelemetryHub();
    const start = hub.current().minute; // 120
    // Drive past SIM_END_MIN (360): the sim restarts its day instead of running off the clock.
    vi.advanceTimersByTime(LIVE_TICK_MS * (360 - start + 5));
    expect(hub.current().minute).toBeLessThan(360);
    expect(hub.current().minute).toBeGreaterThanOrEqual(120);
    // Rolling history stays bounded no matter how long the process lives.
    expect(hub.history().length).toBeLessThanOrEqual(24);
  });

  it("keeps a rolling occupancy history sampled every five sim-minutes", () => {
    const hub = getTelemetryHub();
    expect(hub.history()).toHaveLength(1); // start minute is divisible by 5

    vi.advanceTimersByTime(LIVE_TICK_MS * 10); // +10 minutes → 2 more samples
    const history = hub.history();
    expect(history).toHaveLength(3);
    const first = history[0];
    const last = history[history.length - 1];
    expect((last?.minute ?? 0) - (first?.minute ?? 0)).toBe(10);
    expect(Object.keys(first?.zonesPct ?? {})).toContain("gate-c");
  });
});
