import { beforeEach, describe, expect, it } from "vitest";
import { addIncident, listIncidents, nextIncidentId, resetIncidentsForTest } from "./store";
import { mockTriage, type IncidentRecord } from "@/lib/ai/triage";

function makeIncident(id: string, description: string) {
  const record: IncidentRecord = {
    id,
    description,
    category: "crowd",
    zoneId: "gate-c",
    source: "ops",
    createdMinute: 250,
    status: "open",
  };
  return { ...record, triage: mockTriage(record, []) };
}

beforeEach(() => {
  resetIncidentsForTest();
});

describe("incidents store", () => {
  it("issues sequential human-readable ids", () => {
    const a = nextIncidentId();
    const b = nextIncidentId();
    expect(a).not.toBe(b);
    expect(a.startsWith("INC-")).toBe(true);
  });

  it("caps the log at 100, dropping the oldest", () => {
    for (let i = 0; i < 105; i++) {
      addIncident(makeIncident(`INC-${String(i)}`, `crowd pressure sample ${String(i)}`));
    }
    const list = listIncidents();
    expect(list).toHaveLength(100);
    expect(list[0]?.id).toBe("INC-104"); // newest first
    expect(list.some((incident) => incident.id === "INC-4")).toBe(false); // oldest evicted
  });
});
