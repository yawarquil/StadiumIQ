import { type NextResponse } from "next/server";
import { z } from "zod";
import { getProvider } from "@/lib/ai";
import { buildAskOpsAnswer } from "@/lib/ai/askOps";
import { detectInjection, isPromptProbe, sanitizeUserText } from "@/lib/ai/guards";
import { admitAiRequest, aiJsonResponse } from "@/lib/ai/http";
import { MOCK_TEMPLATES } from "@/lib/ai/mockTemplates";
import { env } from "@/lib/env";
import { LOCALES } from "@/lib/i18n/types";
import { listIncidents } from "@/lib/incidents/store";
import { getTelemetryHub } from "@/lib/telemetry/host";

export const dynamic = "force-dynamic";

const askBodySchema = z.strictObject({
  question: z.string().min(3).max(300),
  locale: z.enum(LOCALES),
});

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

  if (detectInjection(question).flagged || isPromptProbe(question)) {
    return aiJsonResponse(gate.identity, { answer: MOCK_TEMPLATES[locale].refusal });
  }

  const context = { telemetry: getTelemetryHub().current(), incidents: listIncidents() };
  const deterministic = buildAskOpsAnswer(question, locale, context);

  if (env.mockAi) {
    return aiJsonResponse(gate.identity, deterministic);
  }

  // Gemini mode: let the model phrase the answer around the tool-derived
  // digest; keep the deterministic chart either way.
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

  return aiJsonResponse(gate.identity, {
    answer: response.ok ? response.value : deterministic.answer,
    chart: deterministic.chart,
  });
}
