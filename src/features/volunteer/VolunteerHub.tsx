"use client";

import { useCallback, useEffect, useState } from "react";
import { ClipboardList, MapPin } from "lucide-react";
import { formatMessage } from "@/lib/i18n";
import { type StoredIncident } from "@/lib/incidents/store";
import { matchClockAt } from "@/lib/simulation/timeline";
import { GATE_LETTERS, isZoneId, type GateId } from "@/lib/simulation/stadium";
import { useI18n } from "@/features/i18n/LocaleProvider";
import { zoneDisplayName } from "@/lib/i18n/placeNames";
import { useTelemetryStore } from "@/features/telemetry/store";
import { IncidentForm } from "@/features/incidents/IncidentForm";

/**
 * Volunteer Hub: the volunteer's assigned post, that gate's live queue, the
 * current briefing, and one-tap incident reporting (the same triage pipeline
 * ops uses). Post comes from the session; default to Gate C for the demo.
 */
export function VolunteerHub({ post }: { readonly post: string }) {
  const { dict } = useI18n();
  const gateId = isZoneId(post) ? (post as GateId) : "gate-c";
  const gate = useTelemetryStore((state) =>
    state.snapshot?.gates.find((candidate) => candidate.id === gateId),
  );
  const [reports, setReports] = useState<readonly StoredIncident[]>([]);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/incidents", { cache: "no-store" });
      if (!response.ok) return;
      const body = (await response.json()) as { incidents: readonly StoredIncident[] };
      setReports(body.incidents.filter((incident) => incident.source === "volunteer").slice(0, 5));
    } catch {
      // Transient — next refresh recovers.
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time mount fetch; lands post-await
    void refresh();
  }, [refresh]);

  const postName = formatMessage(dict.places.gate, { letter: GATE_LETTERS[gateId] });

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-black tracking-tight text-cloud">{dict.volunteer.title}</h1>
        <p className="flex items-center gap-1.5 text-base text-cloud-muted">
          <MapPin size={15} aria-hidden="true" className="text-live" />
          {formatMessage(dict.volunteer.assignment, { post: postName })}
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        <section
          aria-labelledby="gate-status-heading"
          className="flex flex-col gap-3 rounded-lg border border-edge bg-surface p-5"
        >
          <h2 id="gate-status-heading" className="text-lg font-bold">
            {dict.volunteer.gateStatus}
          </h2>
          {gate ? (
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-cloud-muted">{dict.common.queueLength}</dt>
                <dd className="font-mono text-2xl font-bold tabular-nums">{gate.queueLength}</dd>
              </div>
              <div>
                <dt className="text-cloud-muted">{dict.common.predictedWait}</dt>
                <dd className="font-mono text-2xl font-bold tabular-nums">
                  {gate.predictedWaitMinutes} {dict.common.minutesShort}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="text-sm text-cloud-muted">{dict.common.loading}</p>
          )}
          <div className="rounded-md border border-edge/60 bg-ink-soft px-3 py-2 text-sm">
            <p className="font-semibold text-live">{dict.volunteer.briefingHeading}</p>
            <p className="mt-1 text-cloud-muted">
              {formatMessage(dict.alerts.mitOpenGate, {
                gate: zoneDisplayName(dict, gateId === "gate-c" ? "gate-d" : "gate-c"),
                concourse: zoneDisplayName(dict, "concourse-e"),
              })}
            </p>
          </div>
        </section>

        <section aria-labelledby="vol-report-heading" className="flex flex-col gap-3">
          <h2 id="vol-report-heading" className="text-lg font-bold">
            {dict.volunteer.reportHeading}
          </h2>
          <p className="text-sm text-cloud-muted">{dict.volunteer.seeSomething}</p>
          <IncidentForm
            source="volunteer"
            defaultZoneId={gateId}
            onTriaged={() => {
              void refresh();
            }}
          />
        </section>
      </div>

      {reports.length > 0 && (
        <section aria-labelledby="vol-recent-heading" className="flex flex-col gap-3">
          <h2 id="vol-recent-heading" className="flex items-center gap-2 text-lg font-bold">
            <ClipboardList size={17} aria-hidden="true" className="text-live" />
            {dict.volunteer.recentReports}
          </h2>
          <ul className="flex flex-col gap-2">
            {reports.map((incident) => (
              <li
                key={incident.id}
                className="flex items-center gap-3 rounded-lg border border-edge bg-surface px-4 py-2.5 text-sm"
              >
                <span className="font-mono text-xs font-bold text-live">
                  {incident.triage.severity}
                </span>
                <span className="font-mono text-xs text-cloud-muted">
                  {matchClockAt(incident.createdMinute).display}
                </span>
                <span className="flex-1">{incident.triage.summary}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
