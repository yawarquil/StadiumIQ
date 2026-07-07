import { describe, expect, it } from "vitest";
import { HISTORY_LENGTH, createInitialState, tick, type SimState } from "./engine";
import { FULL_TIME_MIN, HALFTIME_START_MIN, KICKOFF_MIN, SIM_END_MIN } from "./timeline";
import { BOWL_IDS, CONCOURSE_IDS, GATE_IDS, ZONE_IDS, ZONES } from "./stadium";

/** Advance a state n ticks. */
function run(state: SimState, ticks: number): SimState {
  let current = state;
  for (let i = 0; i < ticks; i++) {
    current = tick(current);
  }
  return current;
}

function averagePct(state: SimState, ids: readonly (keyof SimState["zones"])[]): number {
  const total = ids.reduce((sum, id) => sum + state.zones[id].occupancy / ZONES[id].capacity, 0);
  return total / ids.length;
}

describe("simulation engine determinism", () => {
  it("produces byte-identical state for the same seed", () => {
    const a = run(createInitialState(2026), 300);
    const b = run(createInitialState(2026), 300);

    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it("diverges for different seeds", () => {
    const a = run(createInitialState(2026), 120);
    const b = run(createInitialState(9999), 120);

    expect(JSON.stringify(a.zones)).not.toBe(JSON.stringify(b.zones));
  });

  it("does not mutate the input state (tick is pure)", () => {
    const initial = createInitialState(2026);
    const snapshot = JSON.stringify(initial);

    const next = tick(initial);

    expect(JSON.stringify(initial)).toBe(snapshot);
    expect(next).not.toBe(initial);
    expect(next.minute).toBe(initial.minute + 1);
  });
});

describe("simulation engine bounds", () => {
  it("never exceeds zone capacity nor drops below zero across the full day", () => {
    let state = createInitialState(2026);
    for (let minute = 0; minute <= SIM_END_MIN; minute++) {
      state = tick(state);
      for (const id of ZONE_IDS) {
        const occupancy = state.zones[id].occupancy;
        expect(occupancy).toBeGreaterThanOrEqual(0);
        expect(occupancy).toBeLessThanOrEqual(ZONES[id].capacity);
      }
      for (const id of GATE_IDS) {
        expect(state.gates[id].queueLength).toBeGreaterThanOrEqual(0);
        expect(Number.isFinite(state.gates[id].queueLength)).toBe(true);
      }
      for (const stand of Object.values(state.concessions)) {
        expect(stand.queueLength).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("caps zone history at HISTORY_LENGTH samples", () => {
    const state = run(createInitialState(2026), HISTORY_LENGTH * 2);
    for (const id of ZONE_IDS) {
      expect(state.zones[id].history.length).toBeLessThanOrEqual(HISTORY_LENGTH);
      expect(state.zones[id].history.length).toBeGreaterThan(0);
    }
  });
});

describe("simulation engine follows the match-day timeline", () => {
  it("fills the bowl by kickoff", () => {
    const state = run(createInitialState(2026), KICKOFF_MIN);
    expect(averagePct(state, BOWL_IDS)).toBeGreaterThan(0.75);
  });

  it("spikes concourses at halftime versus mid first half", () => {
    const firstHalf = run(createInitialState(2026), KICKOFF_MIN + 25);
    const halftime = run(firstHalf, HALFTIME_START_MIN + 10 - (KICKOFF_MIN + 25));

    expect(averagePct(halftime, CONCOURSE_IDS)).toBeGreaterThan(
      averagePct(firstHalf, CONCOURSE_IDS) * 1.2,
    );
  });

  it("pushes Gate C above the 80% alert threshold during the scripted surge", () => {
    const duringSurge = run(createInitialState(2026), 258);
    const gateC = duringSurge.zones["gate-c"];
    expect(gateC.occupancy / ZONES["gate-c"].capacity).toBeGreaterThan(0.8);
  });

  it("drains the bowl during egress", () => {
    const atFullTime = run(createInitialState(2026), FULL_TIME_MIN);
    const later = run(atFullTime, 40);

    expect(averagePct(later, BOWL_IDS)).toBeLessThan(averagePct(atFullTime, BOWL_IDS) * 0.7);
  });

  it("builds real gate queues during the arrival crunch", () => {
    const crunch = run(createInitialState(2026), KICKOFF_MIN - 15);
    const totalQueue = GATE_IDS.reduce((sum, id) => sum + crunch.gates[id].queueLength, 0);
    expect(totalQueue).toBeGreaterThan(200);
  });
});
