import { GATE_POPULARITY, ZONES, type GateId, type ZoneId, type ZoneKind } from "./stadium";

/**
 * Scripted match-day timeline for the Final.
 *
 * Sim time is measured in minutes since gates open. Kickoff is at minute 180
 * (gates open three hours before kickoff, matching the knowledge base). The
 * timeline drives zone occupancy targets, gate arrival rates and the match
 * event script — the engine follows these deterministically.
 */

/** Sim-minute of kickoff — the anchor for the whole match-day arc. */
export const KICKOFF_MIN = 180;
/** 45' + 2' first-half stoppage. */
export const HALFTIME_START_MIN = KICKOFF_MIN + 47;
/** Sim-minute play resumes, driving the halftime concession spike. */
export const HALFTIME_END_MIN = HALFTIME_START_MIN + 15;
/** 45' + 4' second-half stoppage. */
export const FULL_TIME_MIN = HALFTIME_END_MIN + 49;
/** Sim-minute the day loops, so the demo can run unattended forever. */
export const SIM_END_MIN = 360;

/** Coarse match-day phase used for labels and alerting context. */
export type SimPhase =
  | "gates-open"
  | "arrival"
  | "kickoff-surge"
  | "first-half"
  | "halftime"
  | "second-half"
  | "egress"
  | "post-event";

/** Coarse phase used for labels, alerting context and the demo narration. */
export function phaseAt(minute: number): SimPhase {
  if (minute < 60) return "gates-open";
  if (minute < KICKOFF_MIN - 15) return "arrival";
  if (minute < KICKOFF_MIN + 10) return "kickoff-surge";
  if (minute < HALFTIME_START_MIN) return "first-half";
  if (minute < HALFTIME_END_MIN) return "halftime";
  if (minute < FULL_TIME_MIN) return "second-half";
  if (minute < 331) return "egress";
  return "post-event";
}

/** Scoreboard period label derived from the clock. */
export type MatchPeriod = "pre" | "1H" | "HT" | "2H" | "FT";

/** The match clock at a given sim-minute (period + display string). */
export interface MatchClock {
  readonly period: MatchPeriod;
  /** Human display: "23'", "45+1'", "HT", "FT" or "–" before kickoff. */
  readonly display: string;
}

/** Football-style clock derived from sim time. */
export function matchClockAt(minute: number): MatchClock {
  if (minute < KICKOFF_MIN) return { period: "pre", display: "–" };
  if (minute < HALFTIME_START_MIN) {
    const played = minute - KICKOFF_MIN;
    if (played <= 45) return { period: "1H", display: `${Math.max(played, 1)}'` };
    return { period: "1H", display: `45+${played - 45}'` };
  }
  if (minute < HALFTIME_END_MIN) return { period: "HT", display: "HT" };
  if (minute < FULL_TIME_MIN) {
    const played = 45 + (minute - HALFTIME_END_MIN);
    if (played <= 90) return { period: "2H", display: `${Math.max(played, 45)}'` };
    return { period: "2H", display: `90+${played - 90}'` };
  }
  return { period: "FT", display: "FT" };
}

// ---------------------------------------------------------------------------
// Occupancy targets
// ---------------------------------------------------------------------------

/** A (minute, value) point in a piecewise-linear occupancy curve. */
export type Keyframe = readonly [minute: number, value: number];

/** Linear interpolation of `minute` between two neighboring keyframes. */
function valueBetween(previous: Keyframe, current: Keyframe, minute: number): number {
  const span = current[0] - previous[0];
  const progress = span === 0 ? 0 : (minute - previous[0]) / span;
  return previous[1] + (current[1] - previous[1]) * progress;
}

/** Piecewise-linear interpolation over sorted keyframes, clamped at the ends. */
export function interpolateKeyframes(frames: readonly Keyframe[], minute: number): number {
  if (frames.length === 0) return 0;
  const first = frames[0];
  const last = frames[frames.length - 1];
  /* v8 ignore next -- non-empty array checked above; guard satisfies indexed access. */
  if (!first || !last) return 0;
  if (minute <= first[0]) return first[1];
  if (minute >= last[0]) return last[1];
  for (let i = 1; i < frames.length; i++) {
    const previous = frames[i - 1];
    const current = frames[i];
    /* v8 ignore next -- loop indices stay inside the array. */
    if (!previous || !current) break;
    if (minute <= current[0]) return valueBetween(previous, current, minute);
  }
  /* v8 ignore next -- unreachable: minute < last keyframe is handled in the loop. */
  return last[1];
}

/** Occupancy-fraction targets per zone kind across the day. */
const TARGET_CURVES: Readonly<Record<ZoneKind, readonly Keyframe[]>> = {
  bowl: [
    [0, 0],
    [60, 0.08],
    [120, 0.3],
    [150, 0.55],
    [165, 0.72],
    [180, 0.92],
    [190, 0.95],
    [227, 0.96],
    [242, 0.96],
    [288, 0.95],
    [291, 0.88],
    [300, 0.6],
    [315, 0.35],
    [331, 0.12],
    [345, 0.05],
    [360, 0.02],
  ],
  concourse: [
    [0, 0.02],
    [60, 0.18],
    [120, 0.42],
    [165, 0.55],
    [180, 0.42],
    [200, 0.3],
    [224, 0.32],
    [227, 0.45],
    [230, 0.8],
    [239, 0.82],
    [242, 0.5],
    [252, 0.3],
    [280, 0.32],
    [291, 0.85],
    [310, 0.7],
    [330, 0.3],
    [345, 0.12],
    [360, 0.05],
  ],
  gate: [
    [0, 0.05],
    [30, 0.2],
    [60, 0.3],
    [90, 0.45],
    [120, 0.6],
    [150, 0.78],
    [168, 0.85],
    [180, 0.5],
    [195, 0.2],
    [210, 0.1],
    [288, 0.08],
    [291, 0.7],
    [295, 0.85],
    [310, 0.75],
    [330, 0.4],
    [345, 0.15],
    [360, 0.05],
  ],
};

interface SurgeWindow {
  readonly zoneId: ZoneId;
  readonly from: number;
  readonly to: number;
  readonly targetPct: number;
}

/**
 * Scripted disruptions layered over the base curves. The 52' Gate C surge is
 * the finale demo's centerpiece: a transit disruption floods the East plaza.
 */
export const SURGE_WINDOWS: readonly SurgeWindow[] = [
  { zoneId: "gate-c", from: HALFTIME_END_MIN + 7, to: HALFTIME_END_MIN + 20, targetPct: 0.92 },
  { zoneId: "concourse-e", from: HALFTIME_END_MIN + 7, to: HALFTIME_END_MIN + 22, targetPct: 0.72 },
];

/** Target occupancy fraction (0..1) for a zone at a sim minute. */
export function zoneTargetPct(zoneId: ZoneId, minute: number): number {
  for (const surge of SURGE_WINDOWS) {
    if (surge.zoneId === zoneId && minute >= surge.from && minute <= surge.to) {
      return surge.targetPct;
    }
  }
  const zone = ZONES[zoneId];
  const base = interpolateKeyframes(TARGET_CURVES[zone.kind], minute);
  if (zone.kind === "gate") {
    const popularity = GATE_POPULARITY[zoneId as GateId];
    // Popularity sways plaza crowding at half strength, capped below 1.
    return Math.min(0.97, base * (1 + (popularity - 1) * 0.5));
  }
  return Math.min(1, base);
}

// ---------------------------------------------------------------------------
// Gate arrivals
// ---------------------------------------------------------------------------

/** Total arrivals across all gates (people/min). */
const TOTAL_ARRIVAL_CURVE: readonly Keyframe[] = [
  [0, 40],
  [30, 120],
  [60, 220],
  [90, 320],
  [120, 480],
  [150, 640],
  [168, 720],
  [180, 420],
  [195, 160],
  [210, 60],
  [240, 20],
  [288, 10],
  [291, 0],
  [360, 0],
];

const POPULARITY_SUM = Object.values(GATE_POPULARITY).reduce((sum, value) => sum + value, 0);

/** Expected arrivals at one gate (people/min) at a sim minute. */
export function gateArrivalRatePerMin(gateId: GateId, minute: number): number {
  const total = interpolateKeyframes(TOTAL_ARRIVAL_CURVE, minute);
  return (total * GATE_POPULARITY[gateId]) / POPULARITY_SUM;
}

// ---------------------------------------------------------------------------
// Match events
// ---------------------------------------------------------------------------

/** One of the two fictional finalists (no real match data claimed). */
export type MatchTeam = "blue" | "gold";

/** Kind of scripted match event (goal, card, substitution…). */
export type MatchEventType =
  | "kickoff"
  | "goal"
  | "yellow-card"
  | "substitution"
  | "halftime"
  | "second-half-kickoff"
  | "gate-surge"
  | "full-time";

/** A scripted match event pinned to a sim-minute and clock. */
export interface MatchEvent {
  readonly simMinute: number;
  readonly type: MatchEventType;
  readonly matchClock: string;
  readonly team?: MatchTeam;
  readonly player?: string;
  /** Neutral factual description; commentary personas restyle it. */
  readonly description: string;
}

/** The scripted Final: Blue 2–1 Gold, with the 52' surge at Gate C. */
export const MATCH_EVENTS: readonly MatchEvent[] = [
  {
    simMinute: KICKOFF_MIN,
    type: "kickoff",
    matchClock: "1'",
    description: "Kickoff at the Final — Blue get us underway.",
  },
  {
    simMinute: KICKOFF_MIN + 12,
    type: "yellow-card",
    matchClock: "12'",
    team: "blue",
    player: "Moreno",
    description: "Moreno goes into the book for a late challenge in midfield.",
  },
  {
    simMinute: KICKOFF_MIN + 23,
    type: "goal",
    matchClock: "23'",
    team: "blue",
    player: "Silva",
    description: "Silva sweeps in a low cross at the near post. Blue lead.",
  },
  {
    simMinute: KICKOFF_MIN + 38,
    type: "yellow-card",
    matchClock: "38'",
    team: "gold",
    player: "Keller",
    description: "Keller cautioned for dragging back the runner.",
  },
  {
    simMinute: HALFTIME_START_MIN,
    type: "halftime",
    matchClock: "HT",
    description: "Halftime: Blue 1–0 Gold.",
  },
  {
    simMinute: HALFTIME_END_MIN,
    type: "second-half-kickoff",
    matchClock: "45'",
    description: "The second half is underway.",
  },
  {
    simMinute: HALFTIME_END_MIN + 7,
    type: "goal",
    matchClock: "52'",
    team: "gold",
    player: "Okafor",
    description: "Okafor thumps a header off the crossbar and in. Level.",
  },
  {
    simMinute: HALFTIME_END_MIN + 7,
    type: "gate-surge",
    matchClock: "52'",
    description: "Transit disruption at the East rail line — Gate C plaza filling fast.",
  },
  {
    simMinute: HALFTIME_END_MIN + 13,
    type: "substitution",
    matchClock: "58'",
    team: "blue",
    description: "Double change for Blue: fresh legs on both wings.",
  },
  {
    simMinute: HALFTIME_END_MIN + 27,
    type: "goal",
    matchClock: "72'",
    team: "blue",
    player: "Silva",
    description: "Silva again — a brace in the Final. Blue back in front.",
  },
  {
    simMinute: FULL_TIME_MIN,
    type: "full-time",
    matchClock: "FT",
    description: "Full time: Blue 2–1 Gold. Blue are world champions.",
  },
];

/** Events that have happened by (and including) a sim minute. */
export function eventsUpTo(minute: number): readonly MatchEvent[] {
  return MATCH_EVENTS.filter((event) => event.simMinute <= minute);
}
