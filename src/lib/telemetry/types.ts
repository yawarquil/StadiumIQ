/**
 * Pure telemetry types — no runtime dependencies (no zod).
 *
 * Kept separate from snapshot.ts so type-only consumers (the Zustand store,
 * mitigation rules, UI components) never drag the zod schema into their
 * bundle. The zod schema in snapshot.ts is the runtime validation boundary
 * and is imported only where validation actually happens (SSE transport,
 * route handlers) — see PERFORMANCE.md.
 */

/** Direction a metric is moving (mirrors the simulation Trend on the wire). */
export type Trend = "up" | "down" | "flat";

/** One zone as broadcast to clients: occupancy, percent, trend. */
export interface TelemetryZone {
  readonly id: string;
  readonly kind: "gate" | "concourse" | "bowl";
  readonly capacity: number;
  readonly occupancy: number;
  readonly pct: number;
  readonly trend: Trend;
}

/** One gate as broadcast to clients: queue length and predicted wait. */
export interface TelemetryGate {
  readonly id: string;
  readonly queueLength: number;
  readonly throughputPerMin: number;
  readonly arrivalPerMin: number;
  readonly predictedWaitMinutes: number;
  readonly status: "ok" | "busy" | "critical";
}

/** One concession stand as broadcast: wait time and status. */
export interface TelemetryConcession {
  readonly id: string;
  readonly name: string;
  readonly concourse: string;
  readonly queueLength: number;
  readonly waitMinutes: number;
}

/** A match event as broadcast to the fan match view. */
export interface TelemetryMatchEvent {
  readonly simMinute: number;
  readonly type:
    | "kickoff"
    | "goal"
    | "yellow-card"
    | "substitution"
    | "halftime"
    | "second-half-kickoff"
    | "gate-surge"
    | "full-time";
  readonly matchClock: string;
  readonly team?: "blue" | "gold";
  readonly player?: string;
  readonly description: string;
}

/** A broadcast PA announcement carried inside the snapshot. */
export interface TelemetryAnnouncement {
  readonly id: string;
  readonly simMinute: number;
  readonly translations: Readonly<Record<"en" | "es" | "fr" | "ar" | "pt" | "de", string>>;
}

/** The single frame every surface renders — the whole live view at one tick. */
export interface TelemetrySnapshot {
  readonly minute: number;
  readonly phase:
    | "gates-open"
    | "arrival"
    | "kickoff-surge"
    | "first-half"
    | "halftime"
    | "second-half"
    | "egress"
    | "post-event";
  readonly clock: {
    readonly period: "pre" | "1H" | "HT" | "2H" | "FT";
    readonly display: string;
  };
  readonly zones: readonly TelemetryZone[];
  readonly gates: readonly TelemetryGate[];
  readonly concessions: readonly TelemetryConcession[];
  readonly events: readonly TelemetryMatchEvent[];
  readonly dataVersion: number;
  readonly announcements: readonly TelemetryAnnouncement[];
}
