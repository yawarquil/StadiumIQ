import {
  CONCOURSE_IDS,
  GATE_IDS,
  ZONES,
  isConcourseId,
  isGateId,
  type ConcourseId,
  type GateId,
  type ZoneId,
} from "@/lib/simulation/stadium";
import { QUADRANTS } from "@/lib/nav/graph";
import { type TelemetrySnapshot } from "@/lib/telemetry/types";

/**
 * Deterministic crowd-mitigation suggester.
 *
 * This is the offline "AI" path for threshold alerts: pure rules over the
 * live snapshot, returned as structured data the UI localizes into all six
 * languages. When Gemini is configured it may rephrase the same structure,
 * but the operational logic always comes from here — suggestions must be
 * reproducible and auditable, not hallucinated.
 */

/** A structured, auditable crowd-mitigation action (never free-form text). */
export type MitigationSuggestion =
  | {
      readonly kind: "open-gate-redirect";
      readonly zoneId: ZoneId;
      readonly overflowGateId: GateId;
      readonly viaConcourseId: ConcourseId;
      readonly estReliefMinutes: number;
    }
  | {
      readonly kind: "cross-route";
      readonly zoneId: ZoneId;
      readonly viaConcourseId: ConcourseId;
      readonly estReliefMinutes: number;
    }
  | {
      readonly kind: "stagger-egress";
      readonly zoneId: ZoneId;
      readonly estReliefMinutes: number;
    };

function clampMinutes(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}

function pctOf(snapshot: TelemetrySnapshot, zoneId: string): number {
  return snapshot.zones.find((zone) => zone.id === zoneId)?.pct ?? 0;
}

/** The concourse a gate feeds into (via its walkway node). */
function concourseOfGate(gateId: GateId): ConcourseId {
  const walkId = `walk-${gateId.slice(-1)}`;
  const quadrant = QUADRANTS.find((candidate) =>
    (candidate.walkNodes as readonly string[]).includes(walkId),
  );
  /* v8 ignore next -- every gate's walkway belongs to a quadrant. */
  if (!quadrant) return "concourse-n";
  return quadrant.concourse;
}

/**
 * The candidate zone with the lowest live occupancy — the shared argmin
 * behind both overflow pickers. `fallback` wins only when `candidates` is
 * empty (an already-excluded ring, never the normal case).
 */
function quietestOf<Id extends ZoneId>(
  snapshot: TelemetrySnapshot,
  candidates: readonly Id[],
  fallback: Id,
): Id {
  let best = fallback;
  let bestPct = Number.POSITIVE_INFINITY;
  for (const id of candidates) {
    const pct = pctOf(snapshot, id);
    if (pct < bestPct) {
      bestPct = pct;
      best = id;
    }
  }
  return best;
}

/** Quietest concourse other than the excluded one. */
function calmestConcourse(snapshot: TelemetrySnapshot, exclude?: ConcourseId): ConcourseId {
  const candidates = CONCOURSE_IDS.filter((id) => id !== exclude);
  return quietestOf(snapshot, candidates, CONCOURSE_IDS[0]);
}

/** Ring-adjacent overflow gate with the lowest plaza occupancy. */
function quietestNearbyGate(snapshot: TelemetrySnapshot, gateId: GateId): GateId {
  const index = GATE_IDS.indexOf(gateId);
  const candidates: GateId[] = [];
  for (const offset of [1, -1, 2, -2]) {
    const candidate = GATE_IDS[(index + offset + GATE_IDS.length) % GATE_IDS.length];
    /* v8 ignore next -- modular index stays inside the fixed-length array. */
    if (candidate) candidates.push(candidate);
  }
  return quietestOf(snapshot, candidates, gateId);
}

/** Produce a structured mitigation suggestion for an over-threshold zone. */
export function suggestMitigation(
  zoneId: ZoneId,
  snapshot: TelemetrySnapshot,
): MitigationSuggestion {
  const zone = ZONES[zoneId];
  const pct = pctOf(snapshot, zoneId);

  // Proof-carrying narrowing: the type guards replace `zone.kind` + `as`
  // casts, so each branch's id type is verified, not asserted.
  if (isGateId(zoneId)) {
    const overflowGateId = quietestNearbyGate(snapshot, zoneId);
    const viaConcourseId = calmestConcourse(snapshot, concourseOfGate(zoneId));
    const excessPeople = Math.max(0, ((pct - 70) / 100) * zone.capacity);
    const overflowThroughput =
      snapshot.gates.find((gate) => gate.id === overflowGateId)?.throughputPerMin ?? 55;
    return {
      kind: "open-gate-redirect",
      zoneId,
      overflowGateId,
      viaConcourseId,
      estReliefMinutes: clampMinutes(excessPeople / overflowThroughput + 8, 2, 45),
    };
  }

  if (isConcourseId(zoneId)) {
    return {
      kind: "cross-route",
      zoneId,
      viaConcourseId: calmestConcourse(snapshot, zoneId),
      estReliefMinutes: clampMinutes((pct - 55) / 3, 3, 30),
    };
  }

  return {
    kind: "stagger-egress",
    zoneId,
    estReliefMinutes: clampMinutes(8 + pct / 10, 8, 25),
  };
}
