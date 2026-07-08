import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/guard";
import { z } from "zod";
import { buildHandover } from "@/lib/ai/handover";
import { enforceAiRateLimit, sessionCookieHeader } from "@/lib/ai/http";
import { LOCALES } from "@/lib/i18n/types";
import { listIncidents } from "@/lib/incidents/store";
import { getTelemetryHub } from "@/lib/telemetry/host";

export const dynamic = "force-dynamic";

const handoverBodySchema = z.strictObject({
  locale: z.enum(LOCALES),
});

/** One-click shift-handover briefing over the last ~2 simulated hours. */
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
  const parsed = handoverBodySchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid-body" }, { status: 400 });
  }

  const hub = getTelemetryHub();
  const briefing = buildHandover(hub.history(), listIncidents(), parsed.data.locale);

  const headers = new Headers();
  if (identity.newSessionId !== null) {
    headers.set("Set-Cookie", sessionCookieHeader(identity.newSessionId));
  }
  return NextResponse.json({ briefing }, { headers });
}
