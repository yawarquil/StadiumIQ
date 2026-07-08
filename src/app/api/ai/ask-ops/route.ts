import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/guard";
import { z } from "zod";
import { getProvider } from "@/lib/ai";
import { buildAskOpsAnswer } from "@/lib/ai/askOps";
import { detectInjection, isPromptProbe, sanitizeUserText } from "@/lib/ai/guards";
import { enforceAiRateLimit, sessionCookieHeader } from "@/lib/ai/http";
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
  const guard = await requireRole(request, ["staff"]);
  if (guard.denied) return guard.denied;

  const { denied, identity } = enforceAiRateLimit(request);
  if (denied) return denied;

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid-json" }, { status: 400 });
  }
  const parsed = askBodySchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid-body" }, { status: 400 });
  }

  const question = sanitizeUserText(parsed.data.question);
  const locale = parsed.data.locale;

  const headers = new Headers();
  if (identity.newSessionId !== null) {
    headers.set("Set-Cookie", sessionCookieHeader(identity.newSessionId));
  }

  if (detectInjection(question).flagged || isPromptProbe(question)) {
    return NextResponse.json({ answer: MOCK_TEMPLATES[locale].refusal }, { headers });
  }

  const context = { telemetry: getTelemetryHub().current(), incidents: listIncidents() };
  const deterministic = buildAskOpsAnswer(question, locale, context);

  if (env.mockAi) {
    return NextResponse.json(deterministic, { headers });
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

  return NextResponse.json(
    { answer: response.ok ? response.value : deterministic.answer, chart: deterministic.chart },
    { headers },
  );
}
