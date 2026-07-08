"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertOctagon, CopyCheck, Sparkles } from "lucide-react";
import { formatMessage } from "@/lib/i18n";
import { type StoredIncident } from "@/lib/incidents/store";
import { matchClockAt } from "@/lib/simulation/timeline";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { zoneDisplayName } from "@/lib/i18n/placeNames";
import { IncidentForm } from "@/components/IncidentForm";

/** Ops incidents: report form + AI triage results + live log. */
export function IncidentsPanel() {
  const { dict } = useI18n();
  const [incidents, setIncidents] = useState<readonly StoredIncident[]>([]);
  const [lastTriaged, setLastTriaged] = useState<StoredIncident | null>(null);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/incidents", { cache: "no-store" });
      if (!response.ok) return;
      const body = (await response.json()) as { incidents: readonly StoredIncident[] };
      setIncidents(body.incidents);
    } catch {
      // Transient — the next refresh will catch up.
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time mount fetch; state lands post-await, never synchronously
    void refresh();
  }, [refresh]);

  const onTriaged = (incident: StoredIncident): void => {
    setLastTriaged(incident);
    void refresh();
  };

  return (
    <div className="mx-auto grid w-full max-w-7xl gap-10 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
      <section aria-labelledby="report-heading" className="flex flex-col gap-4">
        <h1 id="report-heading" className="text-2xl font-black tracking-tight">
          {dict.ops.reportIncident}
        </h1>
        <IncidentForm source="ops" onTriaged={onTriaged} />
        {lastTriaged && (
          <div
            role="status"
            className="flex flex-col gap-2 rounded-lg border border-live/40 bg-surface px-4 py-3"
          >
            <p className="font-semibold">
              {formatMessage(dict.ops.incidentSubmitted, { id: lastTriaged.id })}
            </p>
            {lastTriaged.triage.duplicateOf !== null && (
              <p className="flex items-center gap-2 text-sm text-gold">
                <CopyCheck size={15} aria-hidden="true" />
                {formatMessage(dict.ops.possibleDuplicate, {
                  id: lastTriaged.triage.duplicateOf,
                })}
              </p>
            )}
          </div>
        )}
      </section>

      <section aria-labelledby="incidents-heading" className="flex flex-col gap-4">
        <h2 id="incidents-heading" className="text-lg font-bold tracking-tight">
          {dict.ops.incidentsTitle}
        </h2>
        {incidents.length === 0 ? (
          <p className="rounded-lg border border-edge bg-surface px-4 py-8 text-center text-sm text-cloud-muted">
            {dict.common.empty}
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {incidents.map((incident) => (
              <IncidentCard key={incident.id} incident={incident} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

const SEVERITY_STYLES: Record<string, string> = {
  P1: "border-red-700 bg-red-950 text-red-200",
  P2: "border-orange-700 bg-orange-950 text-orange-200",
  P3: "border-amber-700 bg-amber-950 text-amber-200",
  P4: "border-edge bg-ink-soft text-cloud-muted",
};

function IncidentCard({ incident }: { readonly incident: StoredIncident }) {
  const { dict } = useI18n();
  const categoryLabels: Record<string, string> = {
    medical: dict.ops.catMedical,
    security: dict.ops.catSecurity,
    crowd: dict.ops.catCrowd,
    facility: dict.ops.catFacility,
    "lost-found": dict.ops.catLostFound,
    other: dict.ops.catOther,
  };

  return (
    <li className="rounded-lg border border-edge bg-surface px-4 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-xs font-bold ${SEVERITY_STYLES[incident.triage.severity] ?? SEVERITY_STYLES.P4 ?? ""}`}
        >
          <AlertOctagon size={12} aria-hidden="true" />
          {incident.triage.severity}
        </span>
        <span className="text-sm font-semibold">{incident.id}</span>
        <span className="text-sm text-cloud-muted">
          {categoryLabels[incident.triage.category]} · {zoneDisplayName(dict, incident.zoneId)} ·{" "}
          {matchClockAt(incident.createdMinute).display}
        </span>
      </div>
      <p className="mt-2 text-sm">{incident.triage.summary}</p>
      <div className="mt-2 flex items-start gap-2 text-sm text-cloud-muted">
        <Sparkles size={14} aria-hidden="true" className="mt-0.5 shrink-0 text-live" />
        <div>
          <p className="sr-only">{dict.ops.suggestedActions}:</p>
          <ul className="list-inside list-disc">
            {incident.triage.actions.map((action) => (
              <li key={action}>{action}</li>
            ))}
          </ul>
        </div>
      </div>
      {incident.triage.duplicateOf !== null && (
        <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-gold">
          <CopyCheck size={13} aria-hidden="true" />
          {formatMessage(dict.ops.possibleDuplicate, { id: incident.triage.duplicateOf })}
        </p>
      )}
    </li>
  );
}
