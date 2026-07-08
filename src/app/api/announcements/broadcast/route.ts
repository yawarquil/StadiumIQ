import { NextResponse } from "next/server";
import { z } from "zod";
import { addAnnouncement } from "@/lib/announcements/store";
import { requireRole } from "@/lib/auth/guard";
import { getTelemetryHub } from "@/lib/telemetry/host";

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

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid-json" }, { status: 400 });
  }
  const parsed = broadcastBodySchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid-body" }, { status: 400 });
  }

  const announcement = addAnnouncement(
    getTelemetryHub().current().minute,
    parsed.data.translations,
  );
  return NextResponse.json({ announcement }, { status: 201 });
}
