"use client";

import { BellRing, Check, Sparkles } from "lucide-react";
import { formatMessage } from "@/lib/i18n";
import { matchClockAt } from "@/lib/simulation/timeline";
import { useDict } from "@/features/i18n/LocaleProvider";
import { mitigationText, zoneDisplayName } from "@/features/i18n/placeNames";
import { useTelemetryStore } from "@/features/telemetry/store";

/**
 * Operations alert feed. New-alert announcements for screen readers are
 * handled by the throttled <LiveAnnouncer> (max one per 30s); the feed
 * itself is a plain list so re-renders never spam assistive tech.
 */
export function AlertFeed() {
  const dict = useDict();
  const alerts = useTelemetryStore((state) => state.alerts);
  const acknowledgeAlert = useTelemetryStore((state) => state.acknowledgeAlert);

  return (
    <section aria-labelledby="alerts-heading" className="flex min-h-0 flex-col gap-3">
      <h2 id="alerts-heading" className="text-lg font-bold tracking-tight">
        {dict.ops.alertsHeading}
      </h2>
      {alerts.length === 0 ? (
        <p className="rounded-lg border border-edge bg-surface px-4 py-6 text-center text-sm text-cloud-muted">
          {dict.alerts.noAlerts}
        </p>
      ) : (
        <ul aria-label={dict.a11y.alertFeed} className="flex flex-col gap-3">
          {alerts.map((alert) => (
            <li
              key={alert.id}
              className={`rounded-lg border px-4 py-3 ${
                alert.resolved
                  ? "border-edge/60 bg-surface opacity-60"
                  : "border-red-900 bg-surface"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <p className="flex items-center gap-2 font-semibold">
                  <BellRing size={15} aria-hidden="true" className="shrink-0 text-alert" />
                  {formatMessage(dict.alerts.overCapacity, {
                    zone: zoneDisplayName(dict, alert.zoneId),
                    pct: alert.latestPct,
                  })}
                </p>
                <span className="shrink-0 font-mono text-xs text-cloud-muted">
                  {matchClockAt(alert.startedMinute).display}
                </span>
              </div>
              {alert.mitigation && (
                <div className="mt-2 flex items-start gap-2 text-sm text-cloud-muted">
                  <Sparkles size={14} aria-hidden="true" className="mt-0.5 shrink-0 text-live" />
                  <p>
                    <span className="sr-only">{dict.ops.mitigation}: </span>
                    {mitigationText(dict, alert.mitigation)}{" "}
                    <span className="text-cloud">
                      {formatMessage(dict.ops.estimatedRelief, {
                        minutes: alert.mitigation.estReliefMinutes,
                      })}
                    </span>
                  </p>
                </div>
              )}
              <div className="mt-2">
                {alert.acknowledged ? (
                  <span className="inline-flex min-h-6 items-center gap-1.5 text-sm font-medium text-emerald-300">
                    <Check size={14} aria-hidden="true" />
                    {dict.ops.acknowledged}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      acknowledgeAlert(alert.id);
                    }}
                    className="min-h-11 rounded-md border border-edge bg-ink-soft px-3 text-sm font-medium text-cloud transition-colors hover:border-live hover:text-live"
                  >
                    {dict.ops.acknowledge}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
