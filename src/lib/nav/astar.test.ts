import { describe, expect, it } from "vitest";
import { congestionFactor, findRoute } from "./astar";
import { NAV_EDGES, NAV_NODES, nodeById } from "./graph";

describe("nav graph integrity", () => {
  it("references only existing nodes from edges", () => {
    const ids = new Set(NAV_NODES.map((node) => node.id));
    for (const edge of NAV_EDGES) {
      expect(ids.has(edge.from)).toBe(true);
      expect(ids.has(edge.to)).toBe(true);
    }
  });

  it("has unique node ids", () => {
    expect(new Set(NAV_NODES.map((node) => node.id)).size).toBe(NAV_NODES.length);
  });

  it("connects every node to the graph (no islands)", () => {
    const adjacency = new Map<string, string[]>();
    for (const edge of NAV_EDGES) {
      adjacency.set(edge.from, [...(adjacency.get(edge.from) ?? []), edge.to]);
      adjacency.set(edge.to, [...(adjacency.get(edge.to) ?? []), edge.from]);
    }
    const start = NAV_NODES[0];
    expect(start).toBeDefined();
    if (!start) return;
    const seen = new Set<string>([start.id]);
    const queue = [start.id];
    while (queue.length > 0) {
      const current = queue.pop();
      if (current === undefined) break;
      for (const next of adjacency.get(current) ?? []) {
        if (!seen.has(next)) {
          seen.add(next);
          queue.push(next);
        }
      }
    }
    expect(seen.size).toBe(NAV_NODES.length);
  });
});

describe("congestionFactor", () => {
  it("is zero for comfortable occupancy and grows toward a cap", () => {
    expect(congestionFactor(0)).toBe(0);
    expect(congestionFactor(0.5)).toBe(0);
    expect(congestionFactor(0.7)).toBeGreaterThan(0);
    expect(congestionFactor(1)).toBeGreaterThan(congestionFactor(0.8));
    expect(congestionFactor(1)).toBeLessThanOrEqual(4);
  });

  it("is monotonic in occupancy", () => {
    let previous = -1;
    for (let pct = 0; pct <= 1.001; pct += 0.05) {
      const factor = congestionFactor(pct);
      expect(factor).toBeGreaterThanOrEqual(previous);
      previous = factor;
    }
  });
});

describe("findRoute", () => {
  it("routes from a gate to a seat section", () => {
    const route = findRoute("gate-a", "section-101", {});
    expect(route).not.toBeNull();
    if (!route) return;
    expect(route.nodeIds[0]).toBe("gate-a");
    expect(route.nodeIds[route.nodeIds.length - 1]).toBe("section-101");
    expect(route.distanceM).toBeGreaterThan(0);
    expect(route.etaMinutes).toBeGreaterThan(0);
  });

  it("returns a zero-length route when origin equals destination", () => {
    const route = findRoute("walk-a", "walk-a", {});
    expect(route).not.toBeNull();
    expect(route?.nodeIds).toEqual(["walk-a"]);
    expect(route?.distanceM).toBe(0);
  });

  it("returns null for unknown nodes", () => {
    expect(findRoute("gate-a", "narnia", {})).toBeNull();
    expect(findRoute("narnia", "gate-a", {})).toBeNull();
  });

  it("detours around a congested concourse", () => {
    const direct = findRoute("gate-h", "gate-b", {});
    expect(direct).not.toBeNull();
    expect(direct?.nodeIds).toContain("walk-a");

    const congested = findRoute("gate-h", "gate-b", {
      congestion: { "concourse-n": 1 },
    });
    expect(congested).not.toBeNull();
    if (!congested) return;
    expect(congested.nodeIds).not.toContain("walk-a");
    expect(congested.distanceM).toBeGreaterThan(direct?.distanceM ?? 0);
  });

  it("charges congested edges more time for the same path", () => {
    const calm = findRoute("gate-a", "section-101", {});
    const busy = findRoute("gate-a", "section-101", {
      congestion: { "concourse-n": 0.95, "bowl-n": 0.95, "gate-a": 0.95 },
    });
    expect(calm).not.toBeNull();
    expect(busy).not.toBeNull();
    if (!calm || !busy) return;
    expect(busy.etaMinutes).toBeGreaterThan(calm.etaMinutes);
  });

  it("produces a step-free route when accessible is set", () => {
    const normal = findRoute("gate-a", "section-101", {});
    const accessible = findRoute("gate-a", "section-101", { accessible: true });

    expect(normal).not.toBeNull();
    expect(accessible).not.toBeNull();
    if (!normal || !accessible) return;

    expect(normal.edges.some((edge) => edge.mode === "stairs")).toBe(true);
    expect(accessible.edges.some((edge) => edge.mode === "stairs")).toBe(false);
    expect(accessible.edges.some((edge) => edge.mode === "elevator")).toBe(true);
    expect(accessible.etaMinutes).toBeGreaterThanOrEqual(normal.etaMinutes);
  });

  it("reaches accessible seating without any stairs even without the toggle", () => {
    const route = findRoute("gate-a", "access-n", { accessible: true });
    expect(route).not.toBeNull();
    expect(route?.edges.every((edge) => edge.mode !== "stairs")).toBe(true);
  });

  it("exposes node metadata for every route node", () => {
    const route = findRoute("gate-a", "section-101", {});
    expect(route).not.toBeNull();
    for (const id of route?.nodeIds ?? []) {
      expect(nodeById(id)).toBeDefined();
    }
  });
});
