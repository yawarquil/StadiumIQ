import { create } from "zustand";
import { suggestMitigation, type MitigationSuggestion } from "@/lib/ai/mitigation";
import { isZoneId } from "@/lib/simulation/stadium";
import { type TelemetrySnapshot } from "@/lib/telemetry/types";

/**
 * App-wide telemetry store (one instance, one upstream connection).
 *
 * `ingest` is transport-agnostic: the SSE client, the polling fallback and
 * the client-side finale demo all feed the same action, so every surface
 * reacts identically regardless of where telemetry comes from.
 */

/** Health of the live telemetry link (live, polling, demo, offline…). */
export type ConnectionStatus = "connecting" | "live" | "polling" | "offline" | "demo";

/** A threshold breach surfaced to ops, with its ack state. */
export interface CrowdAlert {
  readonly id: string;
  readonly zoneId: string;
  readonly startedMinute: number;
  readonly latestPct: number;
  readonly trend: "up" | "down" | "flat";
  readonly mitigation: MitigationSuggestion | null;
  readonly acknowledged: boolean;
  readonly resolved: boolean;
}

/** Zones alert when they cross this occupancy percentage. */
export const ALERT_THRESHOLD_PCT = 80;
/** Alerts resolve below this percentage (hysteresis avoids flapping). */
export const ALERT_RESOLVE_PCT = 75;
const MAX_ALERTS = 20;

const ACK_STORAGE_KEY = "stadiumiq.ackedAlerts.v1";

function readAckedIds(): readonly string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.sessionStorage.getItem(ACK_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

function persistAckedIds(ids: readonly string[]): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(ACK_STORAGE_KEY, JSON.stringify(ids.slice(-50)));
  } catch {
    // Session storage unavailable (private mode etc.) — acks stay in memory.
  }
}

interface TelemetryState {
  readonly snapshot: TelemetrySnapshot | null;
  readonly connection: ConnectionStatus;
  readonly alerts: readonly CrowdAlert[];
  readonly selectedZoneId: string | null;
  readonly ingest: (snapshot: TelemetrySnapshot) => void;
  readonly setConnection: (status: ConnectionStatus) => void;
  readonly acknowledgeAlert: (id: string) => void;
  readonly acknowledgeAll: () => void;
  readonly selectZone: (zoneId: string | null) => void;
}

/** Derive the next alert list from the previous one plus a fresh snapshot. */
function deriveAlerts(
  previous: readonly CrowdAlert[],
  snapshot: TelemetrySnapshot,
  ackedIds: readonly string[],
): readonly CrowdAlert[] {
  const next: CrowdAlert[] = [];

  for (const alert of previous) {
    const zone = snapshot.zones.find((candidate) => candidate.id === alert.zoneId);
    if (!zone) {
      next.push(alert);
      continue;
    }
    if (alert.resolved) {
      next.push(alert);
      continue;
    }
    next.push({
      ...alert,
      latestPct: zone.pct,
      trend: zone.trend,
      resolved: zone.pct < ALERT_RESOLVE_PCT,
      acknowledged: alert.acknowledged || ackedIds.includes(alert.id),
    });
  }

  for (const zone of snapshot.zones) {
    if (zone.pct < ALERT_THRESHOLD_PCT) continue;
    const active = next.some((alert) => alert.zoneId === zone.id && !alert.resolved);
    if (active) continue;
    const id = `${zone.id}-${snapshot.minute}`;
    next.push({
      id,
      zoneId: zone.id,
      startedMinute: snapshot.minute,
      latestPct: zone.pct,
      trend: zone.trend,
      mitigation: isZoneId(zone.id) ? suggestMitigation(zone.id, snapshot) : null,
      acknowledged: ackedIds.includes(id),
      resolved: false,
    });
  }

  // Newest first, bounded.
  return next.sort((a, b) => b.startedMinute - a.startedMinute).slice(0, MAX_ALERTS);
}

/** Zustand store holding the latest snapshot, derived alerts and connection state. */
export const useTelemetryStore = create<TelemetryState>()((set, get) => ({
  snapshot: null,
  connection: "connecting",
  alerts: [],
  selectedZoneId: null,

  ingest: (snapshot) => {
    const acked = readAckedIds();
    set({ snapshot, alerts: deriveAlerts(get().alerts, snapshot, acked) });
  },

  setConnection: (connection) => {
    set({ connection });
  },

  acknowledgeAlert: (id) => {
    const acked = [...readAckedIds(), id];
    persistAckedIds(acked);
    set({
      alerts: get().alerts.map((alert) =>
        alert.id === id ? { ...alert, acknowledged: true } : alert,
      ),
    });
  },

  acknowledgeAll: () => {
    const ids = get().alerts.map((alert) => alert.id);
    persistAckedIds([...readAckedIds(), ...ids]);
    set({ alerts: get().alerts.map((alert) => ({ ...alert, acknowledged: true })) });
  },

  selectZone: (selectedZoneId) => {
    set({ selectedZoneId });
  },
}));

/** Stable per-zone selector used by map shapes (re-render only on change). */
export function selectZoneView(state: TelemetryState, zoneId: string) {
  const zone = state.snapshot?.zones.find((candidate) => candidate.id === zoneId);
  if (!zone) return null;
  return { pct: zone.pct, trend: zone.trend, occupancy: zone.occupancy, capacity: zone.capacity };
}
