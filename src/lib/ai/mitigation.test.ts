import { describe, expect, it } from "vitest";
import { createInitialState, tick } from "@/lib/simulation/engine";
import { buildSnapshot } from "@/lib/telemetry/snapshot";
import { HALFTIME_END_MIN } from "@/lib/simulation/timeline";
import { suggestMitigation } from "./mitigation";

function snapshotAt(minute: number) {
  let state = createInitialState(2026);
  for (let i = 0; i < minute; i++) state = tick(state);
  return buildSnapshot(state);
}

describe("suggestMitigation", () => {
  it("suggests opening a quieter neighbor gate during the Gate C surge", () => {
    const snapshot = snapshotAt(HALFTIME_END_MIN + 14); // deep in the scripted surge
    const suggestion = suggestMitigation("gate-c", snapshot);

    expect(suggestion.kind).toBe("open-gate-redirect");
    if (suggestion.kind !== "open-gate-redirect") return;
    // The overflow gate must be a different, quieter gate.
    expect(suggestion.overflowGateId).not.toBe("gate-c");
    const overflow = snapshot.zones.find((zone) => zone.id === suggestion.overflowGateId);
    const gateC = snapshot.zones.find((zone) => zone.id === "gate-c");
    expect(overflow).toBeDefined();
    expect(gateC).toBeDefined();
    if (overflow && gateC) expect(overflow.pct).toBeLessThan(gateC.pct);
    expect(suggestion.estReliefMinutes).toBeGreaterThan(0);
    expect(suggestion.estReliefMinutes).toBeLessThan(60);
  });

  it("routes concourse pressure toward the calmest other concourse", () => {
    const snapshot = snapshotAt(HALFTIME_END_MIN + 14);
    const suggestion = suggestMitigation("concourse-e", snapshot);

    expect(suggestion.kind).toBe("cross-route");
    if (suggestion.kind !== "cross-route") return;
    expect(suggestion.viaConcourseId).not.toBe("concourse-e");
    expect(suggestion.viaConcourseId.startsWith("concourse-")).toBe(true);
  });

  it("staggers egress for bowl pressure", () => {
    const snapshot = snapshotAt(295);
    const suggestion = suggestMitigation("bowl-n", snapshot);

    expect(suggestion.kind).toBe("stagger-egress");
  });

  it("is deterministic for identical input", () => {
    const snapshot = snapshotAt(HALFTIME_END_MIN + 14);
    expect(suggestMitigation("gate-c", snapshot)).toEqual(suggestMitigation("gate-c", snapshot));
  });
});
