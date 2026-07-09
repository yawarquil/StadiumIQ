import { NextResponse } from "next/server";
import { z } from "zod";
import { addAnnouncement } from "@/lib/announcements/store";
import { requireRole } from "@/lib/auth/guard";
import { localeStringRecord } from "@/lib/i18n/localeSchema";
import { getTelemetryHub } from "@/lib/telemetry/host";
import { readJsonBody } from "@/lib/api/request";

export const dynamic = "force-dynamic";

const broadcastBodySchema = z.strictObject({
  translations: localeStringRecord({ min: 1, max: 400 }),
});

/** Broadcast a reviewed announcement to every fan surface (staff only). */
export async function POST(request: Request): Promise<NextResponse> {
  const guard = await requireRole(request, ["staff"]);
  if (guard.denied) return guard.denied;

  const body = await readJsonBody(request, broadcastBodySchema);
  if (!body.ok) return body.error;

  const announcement = addAnnouncement(getTelemetryHub().current().minute, body.data.translations);
  return NextResponse.json({ announcement }, { status: 201 });
}
