import { describe, expect, it } from "vitest";
import {
  isDuplicateIncident,
  mockTriage,
  tokenOverlap,
  triageResultSchema,
  type IncidentRecord,
} from "./triage";

function incident(overrides: Partial<IncidentRecord>): IncidentRecord {
  return {
    id: "inc-1",
    category: "crowd",
    zoneId: "gate-c",
    description: "Large crowd pushing at the east gate, people getting squeezed",
    createdMinute: 250,
    source: "ops",
    status: "open",
    ...overrides,
  };
}

describe("tokenOverlap", () => {
  it("is 1 for identical descriptions and 0 for disjoint ones", () => {
    expect(tokenOverlap("crowd pushing at gate", "crowd pushing at gate")).toBe(1);
    expect(tokenOverlap("spilled drink", "medical emergency bowl")).toBe(0);
  });

  it("scores partial overlap between the two", () => {
    const score = tokenOverlap(
      "large crowd pushing at the east gate",
      "crowd pushing near east gate entrance",
    );
    expect(score).toBeGreaterThan(0.3);
    expect(score).toBeLessThan(1);
  });

  it("ignores stopwords so filler words don't inflate similarity", () => {
    expect(tokenOverlap("the a of and", "the of and a")).toBe(0);
  });
});

describe("isDuplicateIncident", () => {
  const existing = incident({ id: "inc-original", createdMinute: 250 });

  it("flags a same-zone, similar, recent report as duplicate", () => {
    const candidate = incident({
      id: "inc-2",
      description: "crowd pushing badly near the east gate",
      createdMinute: 255,
    });
    expect(isDuplicateIncident(candidate, [existing])).toBe("inc-original");
  });

  it("does not flag reports in different zones", () => {
    const candidate = incident({
      id: "inc-2",
      zoneId: "gate-f",
      description: "crowd pushing badly near the gate",
      createdMinute: 255,
    });
    expect(isDuplicateIncident(candidate, [existing])).toBeNull();
  });

  it("does not flag old episodes (outside the 15-minute window)", () => {
    const candidate = incident({
      id: "inc-2",
      description: "crowd pushing badly near the east gate",
      createdMinute: 275,
    });
    expect(isDuplicateIncident(candidate, [existing])).toBeNull();
  });

  it("does not flag dissimilar descriptions in the same zone", () => {
    const candidate = incident({
      id: "inc-2",
      description: "broken faucet flooding the restroom floor",
      createdMinute: 252,
    });
    expect(isDuplicateIncident(candidate, [existing])).toBeNull();
  });
});

describe("mockTriage", () => {
  it("escalates life-threat keywords to P1 with medical category", () => {
    const result = mockTriage(
      incident({
        category: "other",
        description: "A man collapsed unconscious near the stairs, not breathing",
      }),
      [],
    );
    expect(result.severity).toBe("P1");
    expect(result.category).toBe("medical");
    expect(result.actions.length).toBeGreaterThanOrEqual(2);
    expect(result.actions.length).toBeLessThanOrEqual(3);
  });

  it("treats lost property as P4", () => {
    const result = mockTriage(
      incident({ category: "lost-found", description: "Fan lost a black wallet near stand" }),
      [],
    );
    expect(result.severity).toBe("P4");
  });

  it("keeps a plausible category and marks duplicates", () => {
    const original = incident({ id: "inc-original" });
    const result = mockTriage(
      incident({ id: "inc-2", description: "crowd pushing hard at the east gate again" }),
      [original],
    );
    expect(result.category).toBe("crowd");
    expect(result.duplicateOf).toBe("inc-original");
  });

  it("produces a short single-line summary", () => {
    const result = mockTriage(incident({}), []);
    expect(result.summary.length).toBeGreaterThan(10);
    expect(result.summary.length).toBeLessThanOrEqual(140);
    expect(result.summary).not.toContain("\n");
  });

  it("round-trips through the zod schema (structured-output contract)", () => {
    const result = mockTriage(incident({}), []);
    expect(() => triageResultSchema.parse(JSON.parse(JSON.stringify(result)))).not.toThrow();
  });

  it("rejects malformed structured output", () => {
    expect(triageResultSchema.safeParse({ severity: "P9" }).success).toBe(false);
  });

  it("is deterministic", () => {
    expect(mockTriage(incident({}), [])).toEqual(mockTriage(incident({}), []));
  });
});
