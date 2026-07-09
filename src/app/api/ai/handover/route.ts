import { type NextResponse } from "next/server";
import { z } from "zod";
import { buildHandover } from "@/lib/ai/handover";
import { admitAiRequest, aiJsonResponse } from "@/lib/ai/http";
import { LOCALES } from "@/lib/i18n/types";
import { listIncidents } from "@/lib/incidents/store";
import { getTelemetryHub } from "@/lib/telemetry/host";

export const dynamic = "force-dynamic";

const handoverBodySchema = z.strictObject({
  locale: z.enum(LOCALES),
});

/** One-click shift-handover briefing over the last ~2 simulated hours. */
export async function POST(request: Request): Promise<NextResponse> {
  const gate = await admitAiRequest(request, ["staff"], handoverBodySchema);
  if (gate.denied) return gate.denied;

  const hub = getTelemetryHub();
  const briefing = buildHandover(hub.history(), listIncidents(), gate.data.locale);

  return aiJsonResponse(gate.identity, { briefing });
}
