import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/guard";
import { z } from "zod";
import { getProvider } from "@/lib/ai";
import { sanitizeUserText } from "@/lib/ai/guards";
import { enforceAiRateLimit, sessionCookieHeader } from "@/lib/ai/http";
import { jsonError, readJsonBody } from "@/lib/api/request";
import {
  INCIDENT_CATEGORIES,
  mockTriage,
  triageResultSchema,
  type IncidentRecord,
} from "@/lib/ai/triage";
import { env } from "@/lib/env";
import { addIncident, listIncidents, nextIncidentId } from "@/lib/incidents/store";
import { isZoneId } from "@/lib/simulation/stadium";
import { getTelemetryHub } from "@/lib/telemetry/host";

export const dynamic = "force-dynamic";

const triageBodySchema = z.strictObject({
  category: z.enum(INCIDENT_CATEGORIES),
  zoneId: z.string(),
  description: z.string().min(5).max(500),
  source: z.enum(["ops", "volunteer"]).default("ops"),
});

/**
 * Incident intake + AI triage.
 * Gemini's structured output is zod-validated and falls back to the
 * deterministic rule triage on any failure, so the stored triage is always
 * schema-valid.
 */
export async function POST(request: Request): Promise<NextResponse> {
  const guard = await requireRole(request, ["volunteer", "staff"]);
  if (guard.denied) return guard.denied;

  const { denied, identity } = enforceAiRateLimit(request);
  if (denied) return denied;

  const body = await readJsonBody(request, triageBodySchema);
  if (!body.ok) return body.error;
  if (!isZoneId(body.data.zoneId)) {
    return jsonError("unknown-zone", 400);
  }

  const description = sanitizeUserText(body.data.description);
  if (description.length < 5) {
    return jsonError("empty-description", 400);
  }

  const existing = listIncidents();
  const record: IncidentRecord = {
    id: nextIncidentId(),
    category: body.data.category,
    zoneId: body.data.zoneId,
    description,
    createdMinute: getTelemetryHub().current().minute,
    source: body.data.source,
    status: "open",
  };

  let triage = mockTriage(record, existing);
  if (!env.mockAi) {
    const structured = await getProvider().generateStructured({
      locale: "en",
      taskKind: "triage",
      input: JSON.stringify({ report: record, recentIncidents: existing.slice(0, 5) }),
    });
    if (structured.ok) {
      const validated = triageResultSchema.safeParse(structured.value);
      // Safe fallback: keep the deterministic triage when Gemini's output
      // fails validation; duplicate detection always comes from the rules.
      if (validated.success) {
        triage = { ...validated.data, duplicateOf: triage.duplicateOf };
      }
    }
  }

  const stored = { ...record, triage };
  addIncident(stored);

  const headers = new Headers();
  if (identity.newSessionId !== null) {
    headers.set("Set-Cookie", sessionCookieHeader(identity.newSessionId));
  }
  return NextResponse.json({ incident: stored }, { status: 201, headers });
}
