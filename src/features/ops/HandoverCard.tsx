"use client";

import { useState } from "react";
import { ClipboardList, Sparkles } from "lucide-react";
import { type HandoverBriefing } from "@/lib/ai/handover";
import { matchClockAt } from "@/lib/simulation/timeline";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { zoneDisplayName } from "@/lib/i18n/placeNames";

/** One-click AI shift-handover briefing for the incoming crew. */
export function HandoverCard() {
  const { dict, locale } = useI18n();
  const [briefing, setBriefing] = useState<HandoverBriefing | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = async (): Promise<void> => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/ai/handover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale }),
      });
      if (!response.ok) {
        setError(dict.errors.aiUnavailable);
        return;
      }
      const body = (await response.json()) as { briefing: HandoverBriefing };
      setBriefing(body.briefing);
    } catch {
      setError(dict.errors.aiUnavailable);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="handover-heading" className="flex flex-col gap-3">
      <h2 id="handover-heading" className="text-lg font-bold tracking-tight">
        {dict.ops.handoverTitle}
      </h2>
      <p className="text-sm text-cloud-muted">{dict.ops.handoverScope}</p>
      <button
        type="button"
        onClick={() => {
          void generate();
        }}
        disabled={busy}
        className="flex min-h-11 w-fit items-center gap-2 rounded-lg border border-edge bg-ink-soft px-4 text-sm font-semibold text-cloud transition-colors hover:border-live hover:text-live disabled:opacity-40"
      >
        <ClipboardList size={16} aria-hidden="true" />
        {busy ? dict.common.loading : dict.ops.generateHandover}
      </button>
      {error !== null && (
        <p role="alert" className="text-sm font-medium text-alert">
          {error}
        </p>
      )}
      {briefing && (
        <div className="flex flex-col gap-3 rounded-lg border border-edge bg-surface px-4 py-3 text-sm">
          <p className="font-mono text-xs text-cloud-muted">
            {matchClockAt(briefing.fromMinute).display} → {matchClockAt(briefing.toMinute).display}
          </p>
          <div>
            <h3 className="font-semibold">{dict.ops.handoverPeaks}</h3>
            <ul className="mt-1 flex flex-col gap-0.5">
              {briefing.peaks.map((peak) => (
                <li key={peak.zoneId} className="flex justify-between gap-3">
                  <span>{zoneDisplayName(dict, peak.zoneId)}</span>
                  <span className="font-mono tabular-nums">
                    {peak.pct}% · {matchClockAt(peak.minute).display}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-semibold">{dict.ops.incidentsTitle}</h3>
            {briefing.incidents.length === 0 ? (
              <p className="mt-1 text-cloud-muted">{dict.common.empty}</p>
            ) : (
              <ul className="mt-1 flex flex-col gap-0.5">
                {briefing.incidents.map((incident) => (
                  <li key={incident.id}>
                    <span className="font-mono text-xs">{incident.severity}</span> —{" "}
                    {incident.summary}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <p className="flex items-start gap-2 border-t border-edge/60 pt-2 text-cloud">
            <Sparkles size={14} aria-hidden="true" className="mt-0.5 shrink-0 text-live" />
            {briefing.recommendation}
          </p>
        </div>
      )}
    </section>
  );
}
