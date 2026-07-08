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
