import { describe, expect, it } from "vitest";
import { findRoute } from "./astar";
import { buildSteps, nearestPoi } from "./directions";

describe("buildSteps", () => {
  it("wraps a route in start and arrive steps", () => {
    const route = findRoute("gate-a", "section-101", {});
    expect(route).not.toBeNull();
    if (!route) return;

    const steps = buildSteps(route);
    expect(steps.length).toBe(route.edges.length + 2);
    expect(steps[0]?.kind).toBe("start");
    expect(steps[steps.length - 1]?.kind).toBe("arrive");
  });

  it("maps edge modes onto step kinds", () => {
    const route = findRoute("gate-a", "section-101", { accessible: true });
    expect(route).not.toBeNull();
    if (!route) return;

    const steps = buildSteps(route);
    expect(steps.some((step) => step.kind === "elevator")).toBe(true);
    expect(steps.every((step) => step.kind !== "stairs")).toBe(true);
  });

  it("emits a single start+arrive pair for a zero-length route", () => {
    const route = findRoute("walk-a", "walk-a", {});
    expect(route).not.toBeNull();
    if (!route) return;

    const steps = buildSteps(route);
    expect(steps.map((step) => step.kind)).toEqual(["start", "arrive"]);
  });
});

describe("nearestPoi", () => {
  it("finds the closest restroom from a northern concourse node", () => {
    const result = nearestPoi("walk-a", "restroom", {});
    expect(result).not.toBeNull();
    if (!result) return;

    expect(result.node.kind).toBe("restroom");
    expect(result.node.id.startsWith("restroom-n")).toBe(true);
  });

  it("respects the accessible flag", () => {
    const result = nearestPoi("gate-a", "prayer", { accessible: true });
    expect(result).not.toBeNull();
    if (!result) return;

    expect(result.node.kind).toBe("prayer");
    expect(result.route.edges.every((edge) => edge.mode !== "stairs")).toBe(true);
  });

  it("returns null for an unknown origin", () => {
    expect(nearestPoi("narnia", "restroom", {})).toBeNull();
  });

  it("prefers a nearer stand over a farther one", () => {
    const result = nearestPoi("walk-e", "concession", {});
    expect(result).not.toBeNull();
    if (!result) return;
    // Southern origin must resolve to a southern stand.
    expect(result.node.id.includes("-s-")).toBe(true);
  });
});
