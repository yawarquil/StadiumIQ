import { describe, expect, it } from "vitest";
import { createInitialState, tick } from "@/lib/simulation/engine";
import { CONCESSIONS, GATE_IDS, ZONE_IDS } from "@/lib/simulation/stadium";
import { KICKOFF_MIN } from "@/lib/simulation/timeline";
import { buildSnapshot, telemetrySnapshotSchema } from "./snapshot";

function stateAt(minute: number) {
  let state = createInitialState(2026);
  for (let i = 0; i < minute; i++) state = tick(state);
  return state;
}

describe("buildSnapshot", () => {
  it("packages zones, gates, concessions, clock and phase", () => {
    const snapshot = buildSnapshot(stateAt(KICKOFF_MIN + 15));

    expect(snapshot.minute).toBe(KICKOFF_MIN + 15);
    expect(snapshot.phase).toBe("first-half");
    expect(snapshot.clock.period).toBe("1H");
    expect(snapshot.zones).toHaveLength(ZONE_IDS.length);
    expect(snapshot.gates).toHaveLength(GATE_IDS.length);
    expect(snapshot.concessions).toHaveLength(CONCESSIONS.length);
    expect(snapshot.events.some((event) => event.type === "kickoff")).toBe(true);
    expect(snapshot.dataVersion).toBe(KICKOFF_MIN + 15);
  });

  it("round-trips through its zod schema (SSE payload contract)", () => {
    const snapshot = buildSnapshot(stateAt(60));
    const parsed = telemetrySnapshotSchema.parse(JSON.parse(JSON.stringify(snapshot)));

    expect(parsed.minute).toBe(snapshot.minute);
    expect(parsed.zones).toHaveLength(snapshot.zones.length);
  });

  it("rejects malformed payloads", () => {
    expect(() => telemetrySnapshotSchema.parse({ minute: "nope" })).toThrow();
  });
});
