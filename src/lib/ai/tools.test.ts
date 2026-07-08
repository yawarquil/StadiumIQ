import { describe, expect, it } from "vitest";
import { createInitialState, tick } from "@/lib/simulation/engine";
import { buildSnapshot } from "@/lib/telemetry/snapshot";
import { AI_TOOL_NAMES, executeAiTool } from "./tools";

function snapshotAt(minute: number) {
  let state = createInitialState(2026);
  for (let i = 0; i < minute; i++) state = tick(state);
  return buildSnapshot(state);
}

const telemetry = snapshotAt(150);

describe("AI tool allowlist", () => {
  it("exposes exactly the allowlisted tools", () => {
    expect([...AI_TOOL_NAMES].sort()).toEqual([
      "getIncidents",
      "getQueueStats",
      "getTrend",
      "getZoneOccupancy",
    ]);
  });

  it("rejects any tool outside the allowlist in code, not prompt", () => {
    const result = executeAiTool("stealCredentials", {}, { telemetry });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe("tool-not-allowed");
  });

  it("validates arguments with zod and rejects unknown zones", () => {
    const badArgs = executeAiTool("getZoneOccupancy", { zoneId: 42 }, { telemetry });
    expect(badArgs.ok).toBe(false);

    const badZone = executeAiTool("getZoneOccupancy", { zoneId: "zone-x" }, { telemetry });
    expect(badZone.ok).toBe(false);
  });

  it("returns live occupancy for a valid zone", () => {
    const result = executeAiTool("getZoneOccupancy", { zoneId: "gate-c" }, { telemetry });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const zone = telemetry.zones.find((candidate) => candidate.id === "gate-c");
    expect(result.value).toMatchObject({ zoneId: "gate-c", pct: zone?.pct });
  });

  it("returns queue stats for all gates, or one gate when asked", () => {
    const all = executeAiTool("getQueueStats", {}, { telemetry });
    expect(all.ok).toBe(true);
    if (all.ok) {
      expect(Array.isArray(all.value)).toBe(true);
      expect((all.value as unknown[]).length).toBe(8);
    }

    const one = executeAiTool("getQueueStats", { gateId: "gate-b" }, { telemetry });
    expect(one.ok).toBe(true);
    if (one.ok) {
      expect((one.value as unknown[]).length).toBe(1);
    }
  });

  it("reports trends per zone", () => {
    const result = executeAiTool("getTrend", { zoneId: "concourse-n" }, { telemetry });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const zone = telemetry.zones.find((candidate) => candidate.id === "concourse-n");
    expect(result.value).toMatchObject({ zoneId: "concourse-n", trend: zone?.trend });
  });
});

describe("getQueueStats — unknown gate", () => {
  it("rejects gate ids outside the model", () => {
    const result = executeAiTool("getQueueStats", { gateId: "gate-z" }, { telemetry });
    expect(result.ok).toBe(false);
  });
});
