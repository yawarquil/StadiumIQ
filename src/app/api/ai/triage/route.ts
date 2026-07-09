import { type NextResponse } from "next/server";
import { z } from "zod";
import { tryStructuredRefinement } from "@/lib/ai";
import { sanitizeUserText } from "@/lib/ai/guards";
import { admitAiRequest, aiJsonResponse } from "@/lib/ai/http";
import { jsonError } from "@/lib/api/request";
import {
  INCIDENT_CATEGORIES,
  mockTriage,
  triageResultSchema,
  type IncidentRecord,
} from "@/lib/ai/triage";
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
  const gate = await admitAiRequest(request, ["volunteer", "staff"], triageBodySchema);
  if (gate.denied) return gate.denied;
  if (!isZoneId(gate.data.zoneId)) {
    return jsonError("unknown-zone", 400);
  }

  const description = sanitizeUserText(gate.data.description);
  if (description.length < 5) {
    return jsonError("empty-description", 400);
  }

  const existing = listIncidents();
  const record: IncidentRecord = {
    id: nextIncidentId(),
    category: gate.data.category,
    zoneId: gate.data.zoneId,
    description,
    createdMinute: getTelemetryHub().current().minute,
    source: gate.data.source,
    status: "open",
  };

  // The deterministic triage stands unless Gemini's output validates;
  // duplicate detection always comes from the rules either way.
  const ruleTriage = mockTriage(record, existing);
  const refined = await tryStructuredRefinement(
    "triage",
    JSON.stringify({ report: record, recentIncidents: existing.slice(0, 5) }),
    triageResultSchema,
  );
  const triage = refined ? { ...refined, duplicateOf: ruleTriage.duplicateOf } : ruleTriage;

  const stored = { ...record, triage };
  addIncident(stored);
  return aiJsonResponse(gate.identity, { incident: stored }, { status: 201 });
}
