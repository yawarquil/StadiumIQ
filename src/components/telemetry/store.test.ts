import { beforeEach, describe, expect, it } from "vitest";
import { createInitialState, tick } from "@/lib/simulation/engine";
import { buildSnapshot, type TelemetrySnapshot } from "@/lib/telemetry/snapshot";
import { HALFTIME_END_MIN } from "@/lib/simulation/timeline";
import { ALERT_RESOLVE_PCT, ALERT_THRESHOLD_PCT, useTelemetryStore } from "./store";

function snapshotAt(minute: number): TelemetrySnapshot {
  let state = createInitialState(2026);
  for (let i = 0; i < minute; i++) state = tick(state);
  return buildSnapshot(state);
}

/** Force one zone's pct in an otherwise-real snapshot. */
function withZonePct(snapshot: TelemetrySnapshot, zoneId: string, pct: number): TelemetrySnapshot {
  return {
    ...snapshot,
    zones: snapshot.zones.map((zone) =>
      zone.id === zoneId
        ? { ...zone, pct, occupancy: Math.round((pct / 100) * zone.capacity) }
        : zone,
    ),
  };
}

beforeEach(() => {
  window.sessionStorage.clear();
  useTelemetryStore.setState({
    snapshot: null,
    connection: "connecting",
    alerts: [],
    selectedZoneId: null,
  });
});

describe("telemetry store alerts", () => {
  it("raises an alert with a mitigation when a zone crosses the threshold", () => {
    const surge = snapshotAt(HALFTIME_END_MIN + 14); // scripted Gate C surge
    useTelemetryStore.getState().ingest(surge);

    const alerts = useTelemetryStore.getState().alerts;
    const gateC = alerts.find((alert) => alert.zoneId === "gate-c");
    expect(gateC).toBeDefined();
    expect(gateC?.latestPct).toBeGreaterThanOrEqual(ALERT_THRESHOLD_PCT);
    expect(gateC?.mitigation?.kind).toBe("open-gate-redirect");
    expect(gateC?.acknowledged).toBe(false);
  });

  it("does not duplicate an alert while the episode continues", () => {
    const base = snapshotAt(HALFTIME_END_MIN + 14);
    useTelemetryStore.getState().ingest(base);
    useTelemetryStore.getState().ingest(withZonePct(base, "gate-c", 88));

    const gateCAlerts = useTelemetryStore
      .getState()
      .alerts.filter((alert) => alert.zoneId === "gate-c" && !alert.resolved);
    expect(gateCAlerts).toHaveLength(1);
    expect(gateCAlerts[0]?.latestPct).toBe(88);
  });

  it("resolves the episode when occupancy falls below the hysteresis floor", () => {
    const base = snapshotAt(HALFTIME_END_MIN + 14);
    useTelemetryStore.getState().ingest(base);
    useTelemetryStore.getState().ingest(withZonePct(base, "gate-c", ALERT_RESOLVE_PCT - 5));

    const gateC = useTelemetryStore.getState().alerts.find((alert) => alert.zoneId === "gate-c");
    expect(gateC?.resolved).toBe(true);
  });

  it("persists acknowledgements in sessionStorage for the session", () => {
    const surge = snapshotAt(HALFTIME_END_MIN + 14);
    useTelemetryStore.getState().ingest(surge);
    const alert = useTelemetryStore.getState().alerts.find((entry) => entry.zoneId === "gate-c");
    expect(alert).toBeDefined();
    if (!alert) return;

    useTelemetryStore.getState().acknowledgeAlert(alert.id);

    expect(
      useTelemetryStore.getState().alerts.find((entry) => entry.id === alert.id)?.acknowledged,
    ).toBe(true);
    const stored = window.sessionStorage.getItem("stadiumiq.ackedAlerts.v1") ?? "[]";
    expect(JSON.parse(stored)).toContain(alert.id);

    // A later snapshot keeps the acknowledgement.
    useTelemetryStore.getState().ingest(withZonePct(surge, "gate-c", 90));
    expect(
      useTelemetryStore.getState().alerts.find((entry) => entry.id === alert.id)?.acknowledged,
    ).toBe(true);
  });
});
