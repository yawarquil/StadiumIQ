import { formatMessage, getDictionary, type Dictionary } from "@/lib/i18n";
import { type Locale } from "@/lib/i18n/types";
import { zoneDisplayName } from "@/lib/i18n/placeNames";
import { MOCK_TEMPLATES } from "./mockTemplates";
import { executeAiTool, type AiToolContext } from "./tools";

/**
 * Ops Copilot ("Ask Ops") — deterministic natural-language answers over live
 * telemetry and the incident log. Every data access goes through the
 * allowlisted tool layer (tools.ts); the model may ONLY see what those four
 * tools return. Numeric answers include chart data for the inline bar chart.
 */

/** Inline bar-chart payload accompanying a copilot answer. */
export interface AskOpsChart {
  readonly title: string;
  readonly bars: readonly { readonly label: string; readonly value: number }[];
}

/** A copilot answer: prose plus optional chart data. */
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

/** Live zones ranked most- to least-occupied — the shared ordering behind the threshold and busiest scans. */
function zonesByPctDesc(context: AiToolContext): { id: string; pct: number }[] {
  return [...zonesFromTool(context)].sort((a, b) => b.pct - a.pct);
}

function listZones(locale: Locale, zones: readonly { id: string; pct: number }[]): string {
  const dict = getDictionary(locale);
  return zones.map((zone) => `${zoneDisplayName(dict, zone.id)} ${zone.pct}%`).join(" · ");
}

/** Chart bars for ranked zone rows, labeled in the operator's locale. */
function zoneBars(
  dict: Dictionary,
  zones: readonly { readonly id: string; readonly pct: number }[],
): AskOpsChart["bars"] {
  return zones.map((zone) => ({ label: zoneDisplayName(dict, zone.id), value: zone.pct }));
}

/** Everything an intent handler needs: the raw + lowercased question, locale, live tools, and the locale's dictionary/templates. */
interface AskOpsQuery {
  readonly question: string;
  readonly text: string;
  readonly locale: Locale;
  readonly context: AiToolContext;
  readonly dict: Dictionary;
  readonly templates: (typeof MOCK_TEMPLATES)[Locale];
}

/** An intent handler returns its answer when it recognizes the question, or null to defer to the next intent. */
type AskOpsIntent = (query: AskOpsQuery) => AskOpsAnswer | null;

/** "Which zones are over N%?" — threshold scan with a ranked bar chart. */
const answerThresholdScan: AskOpsIntent = ({ question, locale, context, dict, templates }) => {
  const overMatch = OVER_PATTERN.exec(question);
  if (!overMatch) return null;
  const threshold = Number(overMatch[1] ?? overMatch[2] ?? 80);
  const hot = zonesByPctDesc(context).filter((zone) => zone.pct >= threshold);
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
      bars: zoneBars(dict, hot.slice(0, 8)),
    },
  };
};

/** "Compare concession waits east vs west" — two-bar average comparison. */
const answerConcessionCompare: AskOpsIntent = ({ text, context, dict, templates }) => {
  if (!(COMPARE_PATTERN.test(text) && CONCESSION_PATTERN.test(text))) return null;
  const average = (stands: readonly { waitMinutes: number }[]): number =>
    stands.length === 0
      ? 0
      : Math.round((stands.reduce((sum, s) => sum + s.waitMinutes, 0) / stands.length) * 10) / 10;
  const eastMin = average(
    context.telemetry.concessions.filter((s) => s.concourse === "concourse-e"),
  );
  const westMin = average(
    context.telemetry.concessions.filter((s) => s.concourse === "concourse-w"),
  );
  const eastName = zoneDisplayName(dict, "concourse-e");
  const westName = zoneDisplayName(dict, "concourse-w");
  return {
    answer: formatMessage(templates.askCompare, {
      a: eastName,
      aMin: eastMin,
      b: westName,
      bMin: westMin,
    }),
    chart: {
      title: "min",
      bars: [
        { label: eastName, value: eastMin },
        { label: westName, value: westMin },
      ],
    },
  };
};

/** "What's busiest right now?" — top zones by occupancy. */
const answerBusiestZones: AskOpsIntent = ({ text, locale, context, dict, templates }) => {
  if (!BUSIEST_PATTERN.test(text)) return null;
  const top = zonesByPctDesc(context).slice(0, 5);
  return {
    answer: formatMessage(templates.askBusiest, { list: listZones(locale, top) }),
    chart: {
      title: "%",
      bars: zoneBars(dict, top),
    },
  };
};

/** "Any incidents?" — summary of the incident log through the allowlisted tool. */
const answerIncidents: AskOpsIntent = ({ text, context, templates }) => {
  if (!INCIDENT_PATTERN.test(text)) return null;
  const result = executeAiTool("getIncidents", { limit: 5 }, context);
  const incidents = result.ok && Array.isArray(result.value) ? result.value : [];
  if (incidents.length === 0) return { answer: templates.askIncidentsNone };
  const latest = incidents[0] as { id: string; severity: string; summary: string };
  return {
    answer: formatMessage(templates.askIncidents, {
      count: incidents.length,
      latest: `${latest.id} · ${latest.severity} — ${latest.summary}`,
    }),
  };
};

/** "Which gates have the longest queues?" — gate waits via the queue-stats tool. */
const answerQueues: AskOpsIntent = ({ text, context, dict, templates }) => {
  if (!QUEUE_PATTERN.test(text)) return null;
  const result = executeAiTool("getQueueStats", {}, context);
  if (!result.ok || !Array.isArray(result.value)) return null;
  const gates = result.value as readonly { gateId: string; predictedWaitMinutes: number }[];
  const sorted = [...gates].sort((a, b) => b.predictedWaitMinutes - a.predictedWaitMinutes);
  return {
    answer: formatMessage(templates.askBusiest, {
      list: sorted
        .slice(0, 4)
        .map(
          (g) =>
            `${zoneDisplayName(dict, g.gateId)} ${g.predictedWaitMinutes} ${dict.common.minutesShort}`,
        )
        .join(" · "),
    }),
    chart: {
      title: dict.common.minutesShort,
      bars: sorted.map((g) => ({
        label: zoneDisplayName(dict, g.gateId),
        value: g.predictedWaitMinutes,
      })),
    },
  };
};

/** Intent handlers tried in priority order; the first to recognize the question wins. */
const ASK_OPS_INTENTS: readonly AskOpsIntent[] = [
  answerThresholdScan,
  answerConcessionCompare,
  answerBusiestZones,
  answerIncidents,
  answerQueues,
];

/** Deterministic Ops Copilot brain (mock mode): dispatch the question to the first matching intent, else a safe fallback. */
export function buildAskOpsAnswer(
  question: string,
  locale: Locale,
  context: AiToolContext,
): AskOpsAnswer {
  const query: AskOpsQuery = {
    question,
    text: question.toLowerCase(),
    locale,
    context,
    dict: getDictionary(locale),
    templates: MOCK_TEMPLATES[locale],
  };
  for (const intent of ASK_OPS_INTENTS) {
    const answer = intent(query);
    if (answer) return answer;
  }
  return { answer: query.templates.askFallback };
}
