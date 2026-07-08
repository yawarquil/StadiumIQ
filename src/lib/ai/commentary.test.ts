import { describe, expect, it } from "vitest";
import { MATCH_EVENTS } from "@/lib/simulation/timeline";
import { commentaryTemplateFor, hasCommentary, type CommentaryPersona } from "./commentary";

const PERSONAS: readonly CommentaryPersona[] = ["neutral", "hype", "tactical"];

describe("match commentary", () => {
  it("has a template for every scripted event except gate-surge", () => {
    for (const event of MATCH_EVENTS) {
      if (event.type === "gate-surge") {
        expect(hasCommentary(event.type)).toBe(false);
      } else {
        expect(hasCommentary(event.type), `missing commentary for ${event.type}`).toBe(true);
      }
    }
  });

  it("returns a persona-specific template with team and player for goals", () => {
    const goal = MATCH_EVENTS.find((event) => event.type === "goal" && event.player === "Silva");
    expect(goal).toBeDefined();
    if (!goal) return;

    for (const persona of PERSONAS) {
      const result = commentaryTemplateFor(goal, persona);
      expect(result).not.toBeNull();
      expect(result?.team).toBe("blue");
      expect(result?.player).toBe("Silva");
      expect(result?.template).toContain("{player}");
    }
  });

  it("distinguishes the three persona voices for the same event", () => {
    const goal = MATCH_EVENTS.find((event) => event.type === "goal");
    expect(goal).toBeDefined();
    if (!goal) return;
    const [neutral, hype, tactical] = PERSONAS.map(
      (persona) => commentaryTemplateFor(goal, persona)?.template,
    );
    expect(new Set([neutral, hype, tactical]).size).toBe(3);
    expect(hype).toContain("!");
  });

  it("returns null for events with no commentary", () => {
    const surge = MATCH_EVENTS.find((event) => event.type === "gate-surge");
    expect(surge).toBeDefined();
    if (!surge) return;
    expect(commentaryTemplateFor(surge, "neutral")).toBeNull();
  });
});
