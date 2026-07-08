import { describe, expect, it } from "vitest";
import { getDictionary } from "./index";
import { mitigationText, navNodeName, trendLabel, zoneDisplayName } from "./placeNames";

const en = getDictionary("en");
const es = getDictionary("es");

describe("zoneDisplayName", () => {
  it("names gates, concourses and bowl quadrants per locale", () => {
    expect(zoneDisplayName(en, "gate-c")).toBe("Gate C");
    expect(zoneDisplayName(es, "gate-c")).toBe("Puerta C");
    expect(zoneDisplayName(en, "concourse-n")).toBe("North Concourse");
    expect(zoneDisplayName(en, "bowl-w")).toBe("West Stand");
  });

  it("passes through unknown ids untouched", () => {
    expect(zoneDisplayName(en, "mystery-zone")).toBe("mystery-zone");
  });
});

describe("trendLabel", () => {
  it("maps all three trends", () => {
    expect(trendLabel(en, "up")).toBe("trending up");
    expect(trendLabel(en, "down")).toBe("trending down");
    expect(trendLabel(en, "flat")).toBe("steady");
  });
});

describe("mitigationText", () => {
  it("renders every suggestion kind through localized templates", () => {
    expect(
      mitigationText(en, {
        kind: "open-gate-redirect",
        zoneId: "gate-c",
        overflowGateId: "gate-d",
        viaConcourseId: "concourse-s",
        estReliefMinutes: 12,
      }),
    ).toBe("Open Gate D for overflow and route fans via the South Concourse.");

    expect(
      mitigationText(en, {
        kind: "cross-route",
        zoneId: "concourse-e",
        viaConcourseId: "concourse-w",
        estReliefMinutes: 8,
      }),
    ).toContain("West Concourse");

    expect(
      mitigationText(en, {
        kind: "stagger-egress",
        zoneId: "bowl-n",
        estReliefMinutes: 10,
      }),
    ).toContain("North Stand");
  });
});

describe("navNodeName", () => {
  it("names every nav node label variant", () => {
    expect(navNodeName(en, { type: "gate", letter: "B" })).toBe("Gate B");
    expect(navNodeName(en, { type: "concourse", direction: "east" })).toBe("East Concourse");
    expect(navNodeName(en, { type: "bowlEntry", direction: "north" })).toBe("North Stand");
    expect(navNodeName(en, { type: "section", number: "104" })).toBe("Section 104");
    expect(navNodeName(en, { type: "accessibleSeating", direction: "south" })).toBe(
      "Accessible seating (South)",
    );
    expect(navNodeName(en, { type: "restroom", direction: "west" })).toBe(
      "Restrooms (West Concourse)",
    );
    expect(navNodeName(en, { type: "concession", name: "North Grill House" })).toBe(
      "North Grill House",
    );
    expect(navNodeName(en, { type: "firstAid", direction: "north" })).toBe(
      "First aid post (North)",
    );
    expect(navNodeName(en, { type: "prayer" })).toBe("Multi-faith prayer room");
    expect(navNodeName(en, { type: "services", letter: "A" })).toBe("Guest services (Gate A)");
  });
});
