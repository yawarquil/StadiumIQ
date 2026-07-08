import { NextResponse } from "next/server";
import { z } from "zod";
import { addAnnouncement } from "@/lib/announcements/store";
import { requireRole } from "@/lib/auth/guard";
import { getTelemetryHub } from "@/lib/telemetry/host";
import { readJsonBody } from "@/lib/api/request";

export const dynamic = "force-dynamic";

const broadcastBodySchema = z.strictObject({
  translations: z.strictObject({
    en: z.string().min(1).max(400),
    es: z.string().min(1).max(400),
    fr: z.string().min(1).max(400),
    ar: z.string().min(1).max(400),
    pt: z.string().min(1).max(400),
    de: z.string().min(1).max(400),
  }),
});

/** Broadcast a reviewed announcement to every fan surface (staff only). */
export async function POST(request: Request): Promise<NextResponse> {
  const guard = await requireRole(request, ["staff"]);
  if (guard.denied) return guard.denied;

  const body = await readJsonBody(request, broadcastBodySchema);
  if (!body.ok) return body.error;

  const announcement = addAnnouncement(
    getTelemetryHub().current().minute,
    body.data.translations,
  );
  return NextResponse.json({ announcement }, { status: 201 });
}
