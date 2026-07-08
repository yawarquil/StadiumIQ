// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import { selectZoneView, useTelemetryStore } from "./store";
import { buildSnapshot } from "@/lib/telemetry/snapshot";
import { createInitialState } from "@/lib/simulation/engine";
import { type TelemetrySnapshot } from "@/lib/telemetry/types";

/**
 * Proves the render-minimization contract ZoneShape relies on: it subscribes
 * via `useShallow(selectZoneView)`, so a telemetry tick re-renders ONLY the
 * zones whose values changed. Here we assert the selector output is
 * shallow-different for the changed zone and shallow-identical for the rest —
 * which is exactly what `useShallow` uses to skip a re-render.
 */
function shallowEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  const ak = Object.keys(a);
  const bk = Object.keys(b);
  if (ak.length !== bk.length) return false;
  return ak.every(
    (k) => (a as Record<string, unknown>)[k] === (b as Record<string, unknown>)[k],
  );
}

beforeEach(() => {
  useTelemetryStore.setState({
    snapshot: null,
    alerts: [],
    selectedZoneId: null,
    connection: "connecting",
  });
});

describe("per-zone selector memoization", () => {
  it("a tick changing one zone leaves every other zone's view shallow-identical", () => {
    const s1 = buildSnapshot(createInitialState(2026, 200));
    useTelemetryStore.getState().ingest(s1);
    const changedBefore = selectZoneView(useTelemetryStore.getState(), "gate-c");
    const untouchedBefore = selectZoneView(useTelemetryStore.getState(), "bowl-n");

    // Craft the next tick: identical to s1 except gate-c moved.
    const s2: TelemetrySnapshot = {
      ...s1,
      minute: s1.minute + 1,
      zones: s1.zones.map((z) =>
        z.id === "gate-c" ? { ...z, pct: z.pct + 7, occupancy: z.occupancy + 100 } : z,
      ),
    };
    useTelemetryStore.getState().ingest(s2);
    const changedAfter = selectZoneView(useTelemetryStore.getState(), "gate-c");
    const untouchedAfter = selectZoneView(useTelemetryStore.getState(), "bowl-n");

    // gate-c changed → shallow-different → it re-renders.
    expect(shallowEqual(changedBefore, changedAfter)).toBe(false);
    // bowl-n unchanged → shallow-identical → useShallow skips its re-render.
    expect(shallowEqual(untouchedBefore, untouchedAfter)).toBe(true);
  });

  it("returns null for a zone with no data (stable neutral render)", () => {
    expect(selectZoneView(useTelemetryStore.getState(), "gate-c")).toBeNull();
  });
});
