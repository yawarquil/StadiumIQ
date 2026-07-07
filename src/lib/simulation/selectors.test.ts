import { describe, expect, it } from "vitest";
import { createInitialState, tick } from "./engine";
import {
  allGateSnapshots,
  allZoneSnapshots,
  busiestZones,
  concessionSnapshots,
  gateSnapshot,
  trendFor,
  zoneSnapshot,
} from "./selectors";
import { CONCESSIONS, GATE_IDS, ZONE_IDS } from "./stadium";

function stateAt(minute: number) {
  let state = createInitialState(2026);
  for (let i = 0; i < minute; i++) {
    state = tick(state);
  }
  return state;
}

describe("trendFor", () => {
  it("detects a rising series", () => {
    expect(trendFor([0.1, 0.12, 0.15, 0.3, 0.35, 0.4])).toBe("up");
  });

  it("detects a falling series", () => {
    expect(trendFor([0.5, 0.48, 0.45, 0.3, 0.25, 0.2])).toBe("down");
  });

  it("reports steady for a flat series", () => {
    expect(trendFor([0.4, 0.4, 0.401, 0.4, 0.399, 0.4])).toBe("flat");
  });

  it("reports steady when there is not enough history", () => {
    expect(trendFor([0.9])).toBe("flat");
    expect(trendFor([])).toBe("flat");
  });
});

describe("zone snapshots", () => {
  it("reports pct as a 0-100 integer consistent with occupancy", () => {
    const state = stateAt(150);
    for (const id of ZONE_IDS) {
      const snap = zoneSnapshot(state, id);
      expect(snap.pct).toBe(Math.round((snap.occupancy / snap.capacity) * 100));
      expect(snap.pct).toBeGreaterThanOrEqual(0);
      expect(snap.pct).toBeLessThanOrEqual(100);
    }
  });

  it("returns snapshots for all 16 zones", () => {
    expect(allZoneSnapshots(stateAt(60))).toHaveLength(ZONE_IDS.length);
  });

  it("orders busiestZones by pct descending", () => {
    const top = busiestZones(stateAt(200), 5);
    expect(top).toHaveLength(5);
    for (let i = 1; i < top.length; i++) {
      const current = top[i];
      const previous = top[i - 1];
      expect(current).toBeDefined();
      expect(previous).toBeDefined();
      if (current && previous) {
        expect(current.pct).toBeLessThanOrEqual(previous.pct);
      }
    }
  });
});

describe("gate snapshots", () => {
  it("derives predicted wait via Little's law and a matching status", () => {
    const state = stateAt(170);
    for (const id of GATE_IDS) {
      const snap = gateSnapshot(state, id);
      expect(snap.predictedWaitMinutes).toBeGreaterThanOrEqual(0);
      expect(["ok", "busy", "critical"]).toContain(snap.status);
      if (snap.queueLength === 0) {
        expect(snap.predictedWaitMinutes).toBe(0);
      }
    }
    expect(allGateSnapshots(state)).toHaveLength(GATE_IDS.length);
  });
});

describe("concession snapshots", () => {
  it("covers every stand with a finite wait", () => {
    const snaps = concessionSnapshots(stateAt(240));
    expect(snaps).toHaveLength(CONCESSIONS.length);
    for (const snap of snaps) {
      expect(Number.isFinite(snap.waitMinutes)).toBe(true);
      expect(snap.waitMinutes).toBeGreaterThanOrEqual(0);
    }
  });

  it("falls back to idle defaults when a stand is missing from state", () => {
    const stripped = { ...stateAt(10), concessions: {} };
    const snaps = concessionSnapshots(stripped);
    expect(snaps).toHaveLength(CONCESSIONS.length);
    for (const snap of snaps) {
      expect(snap.queueLength).toBe(0);
      expect(snap.waitMinutes).toBe(0);
    }
  });
});
