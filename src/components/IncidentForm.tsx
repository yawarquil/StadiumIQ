"use client";

import { useState } from "react";
import { formatMessage } from "@/lib/i18n";
import { INCIDENT_CATEGORIES, type IncidentCategory } from "@/lib/ai/triage";
import { type StoredIncident } from "@/lib/incidents/store";
import { ZONE_IDS } from "@/lib/simulation/stadium";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { zoneDisplayName } from "@/lib/i18n/placeNames";

/**
 * Incident report form (shared by the Ops Command Center and the Volunteer
 * Hub). Posts to /api/ai/triage and hands the triaged incident back to the
 * parent. Every failure state is labeled — no silent drops.
 */
export function IncidentForm({
  source,
  defaultZoneId,
  onTriaged,
}: {
  readonly source: "ops" | "volunteer";
  readonly defaultZoneId?: string;
  readonly onTriaged: (incident: StoredIncident) => void;
}) {
  const { dict } = useI18n();
  const [category, setCategory] = useState<IncidentCategory>("crowd");
  const [zoneId, setZoneId] = useState<string>(defaultZoneId ?? "gate-c");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const categoryLabels: Record<IncidentCategory, string> = {
    medical: dict.ops.catMedical,
    security: dict.ops.catSecurity,
    crowd: dict.ops.catCrowd,
    facility: dict.ops.catFacility,
    "lost-found": dict.ops.catLostFound,
    other: dict.ops.catOther,
  };

  const submit = async (): Promise<void> => {
    if (description.trim().length < 5 || busy) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/ai/triage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, zoneId, description: description.trim(), source }),
      });
      if (response.status === 429) {
        const retryAfter = response.headers.get("Retry-After") ?? "30";
        setError(formatMessage(dict.errors.rateLimited, { seconds: retryAfter }));
        return;
      }
      if (!response.ok) {
        setError(dict.errors.genericBody);
        return;
      }
      const body = (await response.json()) as { incident: StoredIncident };
      setDescription("");
      onTriaged(body.incident);
    } catch {
      setError(dict.errors.genericBody);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
      className="flex flex-col gap-4"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="incident-category" className="text-sm font-semibold">
            {dict.ops.category}
          </label>
          <select
            id="incident-category"
            value={category}
            onChange={(event) => {
              setCategory(event.target.value as IncidentCategory);
            }}
            className="min-h-11 rounded-lg border border-edge bg-surface px-3 text-sm text-cloud"
          >
            {INCIDENT_CATEGORIES.map((candidate) => (
              <option key={candidate} value={candidate}>
                {categoryLabels[candidate]}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="incident-zone" className="text-sm font-semibold">
            {dict.ops.zone}
          </label>
          <select
            id="incident-zone"
            value={zoneId}
            onChange={(event) => {
              setZoneId(event.target.value);
            }}
            className="min-h-11 rounded-lg border border-edge bg-surface px-3 text-sm text-cloud"
          >
            {ZONE_IDS.map((candidate) => (
              <option key={candidate} value={candidate}>
                {zoneDisplayName(dict, candidate)}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="incident-description" className="text-sm font-semibold">
          {dict.ops.description}
        </label>
        <textarea
          id="incident-description"
          value={description}
          onChange={(event) => {
            setDescription(event.target.value);
          }}
          rows={3}
          maxLength={500}
          required
          aria-invalid={error !== null}
          aria-describedby={error !== null ? "incident-error" : undefined}
          className="rounded-lg border border-edge bg-surface px-3 py-2.5 text-sm text-cloud placeholder:text-cloud-muted"
        />
      </div>
      {error !== null && (
        <p id="incident-error" role="alert" className="text-sm font-medium text-alert">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy || description.trim().length < 5}
        className="min-h-11 w-fit rounded-lg bg-live px-5 text-sm font-bold text-ink transition-opacity disabled:opacity-40"
      >
        {busy ? dict.common.loading : dict.ops.submitIncident}
      </button>
    </form>
  );
}
