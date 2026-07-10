import { getDictionary, formatMessage } from "@/lib/i18n";
import { type Locale } from "@/lib/i18n/types";
import { GATE_LETTERS, isGateId, type GateId } from "@/lib/simulation/stadium";
import { type TelemetryGate, type TelemetrySnapshot } from "@/lib/telemetry/types";
import { gateReferencePattern } from "./gateParsing";
import { screenUserText } from "./guards";
import { KNOWLEDGE_BASE } from "./knowledge";
import { MOCK_TEMPLATES, guardRefusalMessage } from "./mockTemplates";
import { executeAiTool } from "./tools";
import {
  err,
  ok,
  type ChatContext,
  type LLMProvider,
  type Result,
  type StructuredContext,
} from "./provider";
import { chunkWords } from "./chunkText";

/**
 * The deterministic, network-free AI brain.
 *
 * Zero-config mode and every automated test run on this provider. It is an
 * intent router: guard checks → live-telemetry intents (through the same
 * allowlisted tool layer Gemini would use) → knowledge-base retrieval →
 * greeting → honest fallback. Same input always produces the same output.
 */

/** Words that signal a queue/wait question, across the six locales. */
const QUEUE_WORDS = [
  "queue",
  "line",
  "lines",
  "wait",
  "waiting",
  "fastest",
  "shortest",
  "busiest",
  "fila",
  "cola",
  "espera",
  "corta",
  "attente",
  "file",
  "courte",
  "schlange",
  "warte",
  "wartezeit",
  "kürzeste",
  "curta",
  "طابور",
  "انتظار",
  "أقصر",
] as const;

/** "gate X" in each locale (letter captured). */
const GATE_REFERENCE = gateReferencePattern();

function normalize(text: string): string {
  return text.toLowerCase();
}

function gateName(locale: Locale, gateId: GateId): string {
  return formatMessage(getDictionary(locale).places.gate, { letter: GATE_LETTERS[gateId] });
}

function statusLabel(locale: Locale, status: TelemetryGate["status"]): string {
  const dict = getDictionary(locale);
  if (status === "ok") return dict.common.statusOk;
  if (status === "busy") return dict.common.statusBusy;
  return dict.common.statusCritical;
}

/** Wait answer for one explicitly-named gate; null when its stats don't resolve. */
function answerNamedGate(
  letter: string,
  locale: Locale,
  telemetry: TelemetrySnapshot,
): string | null {
  const gateId = `gate-${letter.toLowerCase()}`;
  /* v8 ignore next -- the [a-h] capture group only produces real gate ids. */
  if (!isGateId(gateId)) return null;
  const stats = executeAiTool("getQueueStats", { gateId }, { telemetry });
  if (!stats.ok || !Array.isArray(stats.value) || stats.value.length !== 1) return null;
  const gate = stats.value[0] as {
    queueLength: number;
    predictedWaitMinutes: number;
    status: TelemetryGate["status"];
  };
  return formatMessage(MOCK_TEMPLATES[locale].gateWait, {
    gate: gateName(locale, gateId),
    count: Math.round(gate.queueLength),
    minutes: Math.round(gate.predictedWaitMinutes),
    status: statusLabel(locale, gate.status),
  });
}

/** Answer queue questions from live telemetry via the allowlisted tools. */
function answerLiveIntent(
  text: string,
  locale: Locale,
  telemetry: TelemetrySnapshot,
): string | null {
  const hasQueueWord = QUEUE_WORDS.some((word) => text.includes(word));
  if (!hasQueueWord) return null;

  const templates = MOCK_TEMPLATES[locale];
  const gateMatch = GATE_REFERENCE.exec(text);

  if (gateMatch?.[1]) {
    const named = answerNamedGate(gateMatch[1], locale, telemetry);
    if (named !== null) return named;
  }

  const all = executeAiTool("getQueueStats", {}, { telemetry });
  if (!all.ok || !Array.isArray(all.value) || all.value.length === 0) return null;
  const gates = all.value as readonly {
    gateId: GateId;
    predictedWaitMinutes: number;
  }[];
  const fastest = [...gates].sort((a, b) => a.predictedWaitMinutes - b.predictedWaitMinutes)[0];
  if (!fastest) return null;
  return formatMessage(templates.fastestGate, {
    gate: gateName(locale, fastest.gateId),
    minutes: Math.max(1, Math.round(fastest.predictedWaitMinutes)),
  });
}

/** Score knowledge-base entries by localized keyword hits. */
function answerFromKnowledge(text: string, locale: Locale): string | null {
  let best: { score: number; answer: string } | null = null;
  for (const entry of KNOWLEDGE_BASE) {
    const keywords = [...entry.keywords[locale], ...entry.keywords.en];
    let score = 0;
    for (const keyword of keywords) {
      if (text.includes(keyword)) score += keyword.includes(" ") ? 2 : 1;
    }
    if (score > 0 && (best === null || score > best.score)) {
      best = { score, answer: entry.answer[locale] };
    }
  }
  return best?.answer ?? null;
}

const GREETING_PATTERN = /^(hi|hello|hey|hola|bonjour|salut|hallo|olá|oi|مرحبا|أهلاً?)\b[!,. ]*$/i;

function respond(context: ChatContext): string {
  const text = normalize(context.userText);
  const templates = MOCK_TEMPLATES[context.locale];

  const refusal = guardRefusalMessage(screenUserText(context.userText), templates);
  if (refusal !== null) return refusal;

  if (context.telemetry) {
    const live = answerLiveIntent(text, context.locale, context.telemetry);
    if (live !== null) return live;
  }

  const fromKb = answerFromKnowledge(text, context.locale);
  if (fromKb !== null) return fromKb;

  if (GREETING_PATTERN.test(context.userText.trim())) return templates.greeting;

  return templates.fallback;
}

/** Deterministic, network-free LLMProvider — the default and every test's provider. */
export const mockProvider: LLMProvider = {
  name: "mock",

  chat(context: ChatContext): Promise<Result<string>> {
    return Promise.resolve(ok(respond(context)));
  },

  generateStructured(context: StructuredContext): Promise<Result<unknown>> {
    // Canned builders are registered per task as features land (triage,
    // announce, handover, commentary). Unknown tasks fail typed + loud.
    return Promise.resolve(
      err("unsupported", `mock provider has no canned output for task "${context.taskKind}"`),
    );
  },

  // eslint-disable-next-line @typescript-eslint/require-await -- interface parity with the network provider
  async *stream(context: ChatContext): AsyncGenerator<string> {
    for (const chunk of chunkWords(respond(context), 4)) {
      yield chunk;
    }
  },
};
