import { formatMessage, getDictionary } from "@/lib/i18n";
import { type Locale } from "@/lib/i18n/types";
import { type StoredIncident } from "@/lib/incidents/store";
import { zoneDisplayName } from "@/lib/i18n/placeNames";
import { MOCK_TEMPLATES } from "./mockTemplates";

/**
 * Shift-handover briefing: a structured digest of the last two simulated
 * hours (occupancy peaks, threshold breaches, incidents) plus one
 * recommendation. Structured so the UI renders it fully localized.
 */

/** One occupancy sample the handover briefing summarizes. */
export interface HistorySample {
  readonly minute: number;
  readonly zonesPct: Readonly<Record<string, number>>;
}

/** The shift-handover briefing: peaks, incidents and a recommendation. */
export interface HandoverBriefing {
  readonly fromMinute: number;
  readonly toMinute: number;
  readonly peaks: readonly {
    readonly zoneId: string;
    readonly pct: number;
    readonly minute: number;
  }[];
  readonly breachedZones: readonly string[];
  readonly incidents: readonly {
    readonly id: string;
    readonly severity: string;
    readonly summary: string;
  }[];
  readonly recommendation: string;
}

const BREACH_PCT = 80;

/** Build the briefing from hub history + the incident log. */
export function buildHandover(
  history: readonly HistorySample[],
  incidents: readonly StoredIncident[],
  locale: Locale,
): HandoverBriefing {
  const first = history[0];
  const last = history[history.length - 1];
  const fromMinute = first?.minute ?? 0;
  const toMinute = last?.minute ?? 0;

  const peakByZone = new Map<string, { pct: number; minute: number }>();
  for (const sample of history) {
    for (const [zoneId, pct] of Object.entries(sample.zonesPct)) {
      const current = peakByZone.get(zoneId);
      if (!current || pct > current.pct) {
        peakByZone.set(zoneId, { pct, minute: sample.minute });
      }
    }
  }

  const peaks = [...peakByZone.entries()]
    .map(([zoneId, peak]) => ({ zoneId, pct: peak.pct, minute: peak.minute }))
    .sort((a, b) => b.pct - a.pct)
    .slice(0, 3);

  const breachedZones = [...peakByZone.entries()]
    .filter(([, peak]) => peak.pct >= BREACH_PCT)
    .map(([zoneId]) => zoneId);

  const topPeak = peaks[0];
  const dict = getDictionary(locale);
  const recommendation = topPeak
    ? formatMessage(MOCK_TEMPLATES[locale].handoverRecommendation, {
        zone: zoneDisplayName(dict, topPeak.zoneId),
        pct: topPeak.pct,
      })
    : MOCK_TEMPLATES[locale].askFallback;

  return {
    fromMinute,
    toMinute,
    peaks,
    breachedZones,
    incidents: incidents.slice(0, 5).map((incident) => ({
      id: incident.id,
      severity: incident.triage.severity,
      summary: incident.triage.summary,
    })),
    recommendation,
  };
}
