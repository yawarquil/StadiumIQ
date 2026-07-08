import { describe, expect, it } from "vitest";
import {
  BOWL_IDS,
  CONCESSIONS,
  CONCOURSE_IDS,
  GATE_IDS,
  SEAT_SECTIONS,
  ZONE_IDS,
  ZONES,
  concessionById,
  sectionById,
  isGateId,
} from "./stadium";

describe("stadium model", () => {
  it("defines 8 gates, 4 concourses and 4 bowl quadrants", () => {
    expect(GATE_IDS).toHaveLength(8);
    expect(CONCOURSE_IDS).toHaveLength(4);
    expect(BOWL_IDS).toHaveLength(4);
    expect(ZONE_IDS).toHaveLength(16);
  });

  it("has unique zone ids matching the ZONES record", () => {
    expect(new Set(ZONE_IDS).size).toBe(ZONE_IDS.length);
    for (const id of ZONE_IDS) {
      expect(ZONES[id].id).toBe(id);
    }
  });

  it("bowl capacity sums to the stadium capacity of 82,500", () => {
    const bowlTotal = BOWL_IDS.reduce((sum, id) => sum + ZONES[id].capacity, 0);
    expect(bowlTotal).toBe(82_500);
  });

  it("gives every zone a positive capacity and finite coordinates", () => {
    for (const id of ZONE_IDS) {
      const zone = ZONES[id];
      expect(zone.capacity).toBeGreaterThan(0);
      expect(Number.isFinite(zone.point.x)).toBe(true);
      expect(Number.isFinite(zone.point.y)).toBe(true);
    }
  });

  it("defines 24 concession stands, six per concourse", () => {
    expect(CONCESSIONS).toHaveLength(24);
    for (const concourse of CONCOURSE_IDS) {
      const stands = CONCESSIONS.filter((stand) => stand.concourse === concourse);
      expect(stands).toHaveLength(6);
    }
  });

  it("offers halal and vegetarian options in every concourse", () => {
    for (const concourse of CONCOURSE_IDS) {
      const stands = CONCESSIONS.filter((stand) => stand.concourse === concourse);
      const hasHalal = stands.some((stand) =>
        stand.menu.some((item) => item.dietary.includes("halal")),
      );
      const hasVegetarian = stands.some((stand) =>
        stand.menu.some((item) => item.dietary.includes("vegetarian")),
      );
      const hasVegan = stands.some((stand) =>
        stand.menu.some((item) => item.dietary.includes("vegan")),
      );
      expect(hasHalal).toBe(true);
      expect(hasVegetarian).toBe(true);
      expect(hasVegan).toBe(true);
    }
  });

  it("gives every stand a menu with positive prices and a service rate", () => {
    for (const stand of CONCESSIONS) {
      expect(stand.menu.length).toBeGreaterThanOrEqual(3);
      expect(stand.baseServiceRatePerMin).toBeGreaterThan(0);
      for (const item of stand.menu) {
        expect(item.priceUsd).toBeGreaterThan(0);
      }
    }
  });

  it("looks up concessions and sections by id", () => {
    const stand = CONCESSIONS[0];
    expect(stand).toBeDefined();
    if (!stand) return;
    expect(concessionById(stand.id)?.name).toBe(stand.name);
    expect(concessionById("stand-x-99")).toBeUndefined();
    expect(sectionById("101")?.bowl).toBe("bowl-n");
    expect(sectionById("999")).toBeUndefined();
  });

  it("maps 16 seat sections, four per bowl quadrant", () => {
    expect(SEAT_SECTIONS).toHaveLength(16);
    for (const bowl of BOWL_IDS) {
      expect(SEAT_SECTIONS.filter((section) => section.bowl === bowl)).toHaveLength(4);
    }
    expect(new Set(SEAT_SECTIONS.map((section) => section.id)).size).toBe(16);
  });
});

describe("isGateId", () => {
  it("accepts gates and rejects non-gate zones and junk", () => {
    expect(isGateId("gate-c")).toBe(true);
    expect(isGateId("gate-h")).toBe(true);
    expect(isGateId("concourse-e")).toBe(false); // a valid ZoneId but NOT a gate
    expect(isGateId("bowl-n")).toBe(false);
    expect(isGateId("gate-z")).toBe(false);
    expect(isGateId("")).toBe(false);
  });
});
