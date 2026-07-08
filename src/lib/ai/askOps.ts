import { formatMessage, getDictionary } from "@/lib/i18n";
import { type Locale } from "@/lib/i18n/types";
import { type StoredIncident } from "@/lib/incidents/store";
import { zoneDisplayName } from "@/lib/i18n/placeNames";
import { MOCK_TEMPLATES } from "./mockTemplates";
import { executeAiTool, type AiToolContext } from "./tools";

/**
 * Ops Copilot ("Ask Ops") — deterministic natural-language answers over live
 * telemetry and the incident log. Every data access goes through the
 * allowlisted tool layer (tools.ts); the model may ONLY see what those four
 * tools return. Numeric answers include chart data for the inline bar chart.
 */

export interface AskOpsChart {
  readonly title: string;
  readonly bars: readonly { readonly label: string; readonly value: number }[];
}

export interface AskOpsAnswer {
  readonly answer: string;
  readonly chart?: AskOpsChart;
}

// Accepts the ASCII "%" and the Arabic "٪" percent signs.
const OVER_PATTERN =
  /(?:over|above|más de|encima del?|superan?(?: el)?|dépassent|au-dessus de|über|acima de|فوق)\s*(\d{1,3})\s*[%٪]|(\d{1,3})\s*[%٪]\s*(?:or more|\+)/i;
const COMPARE_PATTERN = /compar|vergleich|versus|\bvs\b|مقارنة|قارن/i;
const CONCESSION_PATTERN = /concession|food|stand|puesto|comida|barraca|imbiss|stand|أكشاك|طعام/i;
const BUSIEST_PATTERN =
  /busiest|most crowded|más concurrid|plus fréquent|am vollsten|mais cheio|الأكثر ازدحام/i;
const INCIDENT_PATTERN = /incident|incidencia|ocorrênc|vorf[aä]ll|بلاغ/i;
const QUEUE_PATTERN = /queue|gate|wait|fila|puerta|porte|attente|tor|schlange|portão|طابور|بوابة/i;

function zonesFromTool(context: AiToolContext): readonly { id: string; pct: number }[] {
  return context.telemetry.zones.map((zone) => ({ id: zone.id, pct: zone.pct }));
}

function listZones(locale: Locale, zones: readonly { id: string; pct: number }[]): string {
  const dict = getDictionary(locale);
  return zones.map((zone) => `${zoneDisplayName(dict, zone.id)} ${zone.pct}%`).join(" · ");
}

/** Deterministic Ask Ops brain (mock mode). */
export function buildAskOpsAnswer(
  question: string,
  locale: Locale,
  context: AiToolContext,
): AskOpsAnswer {
  const templates = MOCK_TEMPLATES[locale];
  const dict = getDictionary(locale);
  const text = question.toLowerCase();

  const overMatch = OVER_PATTERN.exec(question);
  if (overMatch) {
    const threshold = Number(overMatch[1] ?? overMatch[2] ?? 80);
    const hot = zonesFromTool(context)
      .filter((zone) => zone.pct >= threshold)
      .sort((a, b) => b.pct - a.pct);
    if (hot.length === 0) {
      return { answer: formatMessage(templates.askNoneOver, { pct: threshold }) };
    }
    return {
      answer: formatMessage(templates.askOver, {
        pct: threshold,
        list: listZones(locale, hot.slice(0, 6)),
      }),
      chart: {
        title: `> ${threshold}%`,
        bars: hot.slice(0, 8).map((zone) => ({
          label: zoneDisplayName(dict, zone.id),
          value: zone.pct,
        })),
      },
    };
  }

  if (COMPARE_PATTERN.test(text) && CONCESSION_PATTERN.test(text)) {
    const east = context.telemetry.concessions.filter((stand) => stand.concourse === "concourse-e");
    const west = context.telemetry.concessions.filter((stand) => stand.concourse === "concourse-w");
    const average = (waits: readonly { waitMinutes: number }[]): number =>
      waits.length === 0
        ? 0
        : Math.round(
            (waits.reduce((sum, stand) => sum + stand.waitMinutes, 0) / waits.length) * 10,
          ) / 10;
    const eastName = zoneDisplayName(dict, "concourse-e");
    const westName = zoneDisplayName(dict, "concourse-w");
    return {
      answer: formatMessage(templates.askCompare, {
        a: eastName,
        aMin: average(east),
        b: westName,
        bMin: average(west),
      }),
      chart: {
        title: "min",
        bars: [
          { label: eastName, value: average(east) },
          { label: westName, value: average(west) },
        ],
      },
    };
  }

  if (BUSIEST_PATTERN.test(text)) {
    const top = [...zonesFromTool(context)].sort((a, b) => b.pct - a.pct).slice(0, 5);
    return {
      answer: formatMessage(templates.askBusiest, { list: listZones(locale, top) }),
      chart: {
        title: "%",
        bars: top.map((zone) => ({ label: zoneDisplayName(dict, zone.id), value: zone.pct })),
      },
    };
  }

  if (INCIDENT_PATTERN.test(text)) {
    const result = executeAiTool("getIncidents", { limit: 5 }, context);
    const incidents = result.ok && Array.isArray(result.value) ? result.value : [];
    if (incidents.length === 0) {
      return { answer: templates.askIncidentsNone };
    }
    const latest = incidents[0] as { id: string; severity: string; summary: string };
    return {
      answer: formatMessage(templates.askIncidents, {
        count: incidents.length,
        latest: `${latest.id} · ${latest.severity} — ${latest.summary}`,
      }),
    };
  }

  if (QUEUE_PATTERN.test(text)) {
    const result = executeAiTool("getQueueStats", {}, context);
    if (result.ok && Array.isArray(result.value)) {
      const gates = result.value as readonly {
        gateId: string;
        predictedWaitMinutes: number;
      }[];
      const sorted = [...gates].sort((a, b) => b.predictedWaitMinutes - a.predictedWaitMinutes);
      return {
        answer: formatMessage(templates.askBusiest, {
          list: sorted
            .slice(0, 4)
            .map(
              (gate) =>
                `${zoneDisplayName(dict, gate.gateId)} ${gate.predictedWaitMinutes} ${dict.common.minutesShort}`,
            )
            .join(" · "),
        }),
        chart: {
          title: dict.common.minutesShort,
          bars: sorted.map((gate) => ({
            label: zoneDisplayName(dict, gate.gateId),
            value: gate.predictedWaitMinutes,
          })),
        },
      };
    }
  }

  return { answer: templates.askFallback };
}

export type { StoredIncident };
