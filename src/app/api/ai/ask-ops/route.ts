import { type NextResponse } from "next/server";
import { z } from "zod";
import { getProvider } from "@/lib/ai";
import { buildAskOpsAnswer, type AskOpsAnswer } from "@/lib/ai/askOps";
import { sanitizeUserText, screenUserText } from "@/lib/ai/guards";
import { admitAiRequest, aiJsonResponse } from "@/lib/ai/http";
import { MOCK_TEMPLATES } from "@/lib/ai/mockTemplates";
import { type AiToolContext } from "@/lib/ai/tools";
import { env } from "@/lib/env";
import { LOCALES, type Locale } from "@/lib/i18n/types";
import { listIncidents } from "@/lib/incidents/store";
import { getTelemetryHub } from "@/lib/telemetry/host";

export const dynamic = "force-dynamic";

const askBodySchema = z.strictObject({
  question: z.string().min(3).max(300),
  locale: z.enum(LOCALES),
});

/**
 * Gemini mode: let the model rephrase the answer around the tool-derived
 * digest (it never sees more than the deterministic tools returned), while the
 * chart and any on-failure prose stay deterministic. In mock mode the
 * deterministic answer is returned verbatim.
 */
async function phraseAnswer(
  question: string,
  locale: Locale,
  context: AiToolContext,
  deterministic: AskOpsAnswer,
): Promise<AskOpsAnswer> {
  if (env.mockAi) return deterministic;

  const digest = JSON.stringify({
    zones: context.telemetry.zones,
    gates: context.telemetry.gates,
    deterministicAnswer: deterministic.answer,
  });
  const response = await getProvider().chat({
    locale,
    userText: question,
    history: [],
    telemetry: context.telemetry,
    systemPrompt: `You are the StadiumIQ Ops Copilot. Answer the operator's question strictly from this live telemetry digest (never invent numbers): ${digest}. Answer in the operator's language, two sentences maximum.`,
  });

  return {
    answer: response.ok ? response.value : deterministic.answer,
    chart: deterministic.chart,
  };
}

/**
 * Ops Copilot. The deterministic intent engine answers from live telemetry
 * through the allowlisted tools; when Gemini is configured it may rephrase,
 * but the numbers (and the chart) always come from the tool layer.
 */
export async function POST(request: Request): Promise<NextResponse> {
  const gate = await admitAiRequest(request, ["staff"], askBodySchema);
  if (gate.denied) return gate.denied;

  const question = sanitizeUserText(gate.data.question);
  const locale = gate.data.locale;

  if (screenUserText(question) !== null) {
    return aiJsonResponse(gate.identity, { answer: MOCK_TEMPLATES[locale].refusal });
  }

  const context: AiToolContext = {
    telemetry: getTelemetryHub().current(),
    incidents: listIncidents(),
  };
  const deterministic = buildAskOpsAnswer(question, locale, context);
  const answer = await phraseAnswer(question, locale, context, deterministic);

  return aiJsonResponse(gate.identity, answer);
}
