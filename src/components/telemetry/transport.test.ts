// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { connectTelemetry } from "./transport";
import { useTelemetryStore } from "./store";
import { buildSnapshot } from "@/lib/telemetry/snapshot";
import { createInitialState } from "@/lib/simulation/engine";

/** Minimal EventSource stand-in that records every instance created. */
class MockEventSource {
  static instances: MockEventSource[] = [];
  onopen: (() => void) | null = null;
  onmessage: ((e: MessageEvent<string>) => void) | null = null;
  onerror: (() => void) | null = null;
  closed = false;
  constructor(readonly url: string) {
    MockEventSource.instances.push(this);
  }
  close(): void {
    this.closed = true;
  }
}

beforeEach(() => {
  MockEventSource.instances = [];
  vi.stubGlobal("EventSource", MockEventSource);
  useTelemetryStore.setState({
    snapshot: null,
    alerts: [],
    selectedZoneId: null,
    connection: "connecting",
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("connectTelemetry — exactly one shared SSE connection", () => {
  it("opens a single EventSource to the stream and closes it on dispose", () => {
    const dispose = connectTelemetry();
    expect(MockEventSource.instances).toHaveLength(1);
    expect(MockEventSource.instances[0]?.url).toBe("/api/telemetry/stream");
    dispose();
    expect(MockEventSource.instances[0]?.closed).toBe(true);
  });

  it("feeds validated frames into the shared store and ignores malformed ones", () => {
    const dispose = connectTelemetry();
    const es = MockEventSource.instances[0];
    expect(es).toBeDefined();
    const snap = buildSnapshot(createInitialState(2026, 200));

    es?.onmessage?.({ data: JSON.stringify(snap) } as MessageEvent<string>);
    expect(useTelemetryStore.getState().snapshot?.minute).toBe(snap.minute);

    es?.onmessage?.({ data: "{ not json" } as MessageEvent<string>);
    // Malformed frame is dropped — the last good snapshot stands.
    expect(useTelemetryStore.getState().snapshot?.minute).toBe(snap.minute);
    dispose();
  });
});
