import { describe, expect, it } from "vitest";
import {
  FULL_TIME_MIN,
  HALFTIME_END_MIN,
  HALFTIME_START_MIN,
  KICKOFF_MIN,
  MATCH_EVENTS,
  SIM_END_MIN,
  eventsUpTo,
  gateArrivalRatePerMin,
  interpolateKeyframes,
  matchClockAt,
  phaseAt,
  zoneTargetPct,
} from "./timeline";
import { ZONE_IDS } from "./stadium";

describe("interpolateKeyframes", () => {
  const frames = [
    [0, 0],
    [10, 1],
    [20, 0.5],
  ] as const;

  it("hits keyframe values exactly", () => {
    expect(interpolateKeyframes(frames, 0)).toBe(0);
    expect(interpolateKeyframes(frames, 10)).toBe(1);
    expect(interpolateKeyframes(frames, 20)).toBe(0.5);
  });

  it("interpolates linearly between keyframes", () => {
    expect(interpolateKeyframes(frames, 5)).toBeCloseTo(0.5);
    expect(interpolateKeyframes(frames, 15)).toBeCloseTo(0.75);
  });

  it("clamps outside the keyframe range", () => {
    expect(interpolateKeyframes(frames, -5)).toBe(0);
    expect(interpolateKeyframes(frames, 99)).toBe(0.5);
  });

  it("returns zero for an empty keyframe list", () => {
    expect(interpolateKeyframes([], 10)).toBe(0);
  });
});

describe("phaseAt", () => {
  it("walks through the full match-day arc in order", () => {
    expect(phaseAt(0)).toBe("gates-open");
    expect(phaseAt(90)).toBe("arrival");
    expect(phaseAt(KICKOFF_MIN - 10)).toBe("kickoff-surge");
    expect(phaseAt(KICKOFF_MIN + 15)).toBe("first-half");
    expect(phaseAt(HALFTIME_START_MIN)).toBe("halftime");
    expect(phaseAt(HALFTIME_END_MIN)).toBe("second-half");
    expect(phaseAt(FULL_TIME_MIN)).toBe("egress");
    expect(phaseAt(SIM_END_MIN)).toBe("post-event");
  });
});

describe("matchClockAt", () => {
  it("reports pre-match before kickoff", () => {
    expect(matchClockAt(100).period).toBe("pre");
  });

  it("shows first-half minutes", () => {
    const clock = matchClockAt(KICKOFF_MIN + 23);
    expect(clock.period).toBe("1H");
    expect(clock.display).toBe("23'");
  });

  it("shows first-half stoppage time as 45+n", () => {
    const clock = matchClockAt(KICKOFF_MIN + 46);
    expect(clock.period).toBe("1H");
    expect(clock.display).toBe("45+1'");
  });

  it("shows halftime", () => {
    expect(matchClockAt(HALFTIME_START_MIN + 5).display).toBe("HT");
  });

  it("maps the 52nd minute to the scripted surge window", () => {
    const clock = matchClockAt(HALFTIME_END_MIN + 7);
    expect(clock.period).toBe("2H");
    expect(clock.display).toBe("52'");
  });

  it("shows second-half stoppage time as 90+n", () => {
    const clock = matchClockAt(FULL_TIME_MIN - 2);
    expect(clock.period).toBe("2H");
    expect(clock.display).toBe("90+2'");
  });

  it("shows full time after the final whistle", () => {
    expect(matchClockAt(FULL_TIME_MIN).display).toBe("FT");
    expect(matchClockAt(FULL_TIME_MIN + 30).display).toBe("FT");
  });
});

describe("zoneTargetPct", () => {
  it("stays within [0, 1] for every zone across the whole day", () => {
    for (const zone of ZONE_IDS) {
      for (let minute = 0; minute <= SIM_END_MIN; minute += 5) {
        const target = zoneTargetPct(zone, minute);
        expect(target).toBeGreaterThanOrEqual(0);
        expect(target).toBeLessThanOrEqual(1);
      }
    }
  });

  it("spikes concourse load at halftime versus mid first half", () => {
    const firstHalf = zoneTargetPct("concourse-n", KICKOFF_MIN + 25);
    const halftime = zoneTargetPct("concourse-n", HALFTIME_START_MIN + 8);
    expect(halftime).toBeGreaterThan(firstHalf * 1.3);
  });

  it("drives the scripted Gate C surge at the 52nd minute", () => {
    const surgeMinute = HALFTIME_END_MIN + 8;
    expect(zoneTargetPct("gate-c", surgeMinute)).toBeCloseTo(0.92, 2);
    expect(zoneTargetPct("gate-d", surgeMinute)).toBeLessThan(0.5);
  });

  it("fills the bowl toward kickoff and empties it after full time", () => {
    expect(zoneTargetPct("bowl-n", KICKOFF_MIN)).toBeGreaterThan(0.85);
    expect(zoneTargetPct("bowl-n", FULL_TIME_MIN + 40)).toBeLessThan(
      zoneTargetPct("bowl-n", FULL_TIME_MIN),
    );
  });
});

describe("gateArrivalRatePerMin", () => {
  it("peaks in the pre-kickoff crunch versus the early-doors hour", () => {
    const early = gateArrivalRatePerMin("gate-a", 45);
    const crunch = gateArrivalRatePerMin("gate-a", KICKOFF_MIN - 20);
    expect(crunch).toBeGreaterThan(early);
  });

  it("is never negative", () => {
    for (let minute = 0; minute <= SIM_END_MIN; minute += 10) {
      expect(gateArrivalRatePerMin("gate-c", minute)).toBeGreaterThanOrEqual(0);
    }
  });

  it("loads the transit-adjacent Gate C more heavily than a quiet gate", () => {
    const minute = KICKOFF_MIN - 30;
    expect(gateArrivalRatePerMin("gate-c", minute)).toBeGreaterThan(
      gateArrivalRatePerMin("gate-f", minute),
    );
  });
});

describe("match events", () => {
  it("is sorted by sim minute and spans kickoff to full time", () => {
    const minutes = MATCH_EVENTS.map((event) => event.simMinute);
    expect([...minutes].sort((a, b) => a - b)).toEqual(minutes);
    expect(MATCH_EVENTS.some((event) => event.type === "kickoff")).toBe(true);
    expect(MATCH_EVENTS.some((event) => event.type === "full-time")).toBe(true);
  });

  it("scripts the 52' goal alongside the Gate C surge", () => {
    const surge = MATCH_EVENTS.find((event) => event.type === "gate-surge");
    const goal = MATCH_EVENTS.find((event) => event.type === "goal" && event.matchClock === "52'");
    expect(surge).toBeDefined();
    expect(goal).toBeDefined();
    expect(surge?.simMinute).toBe(goal?.simMinute);
  });

  it("eventsUpTo filters inclusively without mutating the source", () => {
    const beforeKickoff = eventsUpTo(KICKOFF_MIN - 1);
    expect(beforeKickoff.some((event) => event.type === "kickoff")).toBe(false);

    const atKickoff = eventsUpTo(KICKOFF_MIN);
    expect(atKickoff.some((event) => event.type === "kickoff")).toBe(true);
    expect(atKickoff.length).toBeLessThan(MATCH_EVENTS.length);
  });

  it("ends with Blue 2, Gold 1", () => {
    const goals = MATCH_EVENTS.filter((event) => event.type === "goal");
    expect(goals).toHaveLength(3);
    expect(goals.filter((goal) => goal.team === "blue")).toHaveLength(2);
    expect(goals.filter((goal) => goal.team === "gold")).toHaveLength(1);
  });
});
