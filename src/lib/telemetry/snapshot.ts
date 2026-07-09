import { z } from "zod";
import { type SimState } from "@/lib/simulation/engine";
import { type TelemetrySnapshot } from "./types";
import {
  allGateSnapshots,
  allZoneSnapshots,
  concessionSnapshots,
} from "@/lib/simulation/selectors";
import { eventsUpTo, matchClockAt, phaseAt } from "@/lib/simulation/timeline";

/**
 * The wire format streamed to every client (SSE + polling fallback).
 *
 * The zod schema IS the contract: the server builds snapshots from engine
 * state, the client validates every received payload against this schema
 * before it touches any store. snapshot.test.ts pins the round-trip.
 */

const trendSchema = z.enum(["up", "down", "flat"]);

const zoneSnapshotSchema = z.object({
  id: z.string(),
  kind: z.enum(["gate", "concourse", "bowl"]),
  capacity: z.number().int().positive(),
  occupancy: z.number().int().nonnegative(),
  pct: z.number().int().min(0).max(100),
  trend: trendSchema,
});

const gateSnapshotSchema = z.object({
  id: z.string(),
  queueLength: z.number().nonnegative(),
  throughputPerMin: z.number().positive(),
  arrivalPerMin: z.number().nonnegative(),
  predictedWaitMinutes: z.number().nonnegative(),
  status: z.enum(["ok", "busy", "critical"]),
});

const concessionSnapshotSchema = z.object({
  id: z.string(),
  name: z.string(),
  concourse: z.string(),
  queueLength: z.number().nonnegative(),
  waitMinutes: z.number().nonnegative(),
});

const matchEventSchema = z.object({
  simMinute: z.number().int().nonnegative(),
  type: z.enum([
    "kickoff",
    "goal",
    "yellow-card",
    "substitution",
    "halftime",
    "second-half-kickoff",
    "gate-surge",
    "full-time",
  ]),
  matchClock: z.string(),
  team: z.enum(["blue", "gold"]).optional(),
  player: z.string().optional(),
  description: z.string(),
});

/** Runtime zod guard for snapshots crossing the SSE boundary. */
export const telemetrySnapshotSchema = z.object({
  minute: z.number().int().nonnegative(),
  phase: z.enum([
    "gates-open",
    "arrival",
    "kickoff-surge",
    "first-half",
    "halftime",
    "second-half",
    "egress",
    "post-event",
  ]),
  clock: z.object({
    period: z.enum(["pre", "1H", "HT", "2H", "FT"]),
    display: z.string(),
  }),
  zones: z.array(zoneSnapshotSchema),
  gates: z.array(gateSnapshotSchema),
  concessions: z.array(concessionSnapshotSchema),
  events: z.array(matchEventSchema),
  /** Cache key component for AI answers over live data. */
  dataVersion: z.number().int().nonnegative(),
  /** PA broadcasts merged in by the stream route (empty from the engine). */
  announcements: z
    .array(
      z.strictObject({
        id: z.string(),
        simMinute: z.number().int().nonnegative(),
        // Deliberately inlined (not the shared localeStringRecord() factory):
        // this schema ships in the client bundle for SSE validation, and the
        // fan home sits at the edge of the 250 KB first-load budget
        // (e2e/perf-measure.spec.ts). Server-side payloads use the factory.
        translations: z.strictObject({
          en: z.string(),
          es: z.string(),
          fr: z.string(),
          ar: z.string(),
          pt: z.string(),
          de: z.string(),
        }),
      }),
    )
    .default([]),
});

// Types live in ./types (zod-free) so type-only consumers don't bundle zod.
// The schema above validates against those exact shapes; re-exported here
// for convenience.
export type { TelemetrySnapshot, TelemetryZone, TelemetryGate, TelemetryConcession } from "./types";

/** Project engine state into the client-facing snapshot. */
export function buildSnapshot(state: SimState): TelemetrySnapshot {
  return {
    minute: state.minute,
    phase: phaseAt(state.minute),
    clock: matchClockAt(state.minute),
    zones: [...allZoneSnapshots(state)],
    gates: [...allGateSnapshots(state)],
    concessions: [...concessionSnapshots(state)],
    events: [...eventsUpTo(state.minute)],
    dataVersion: state.minute,
    announcements: [],
  };
}
