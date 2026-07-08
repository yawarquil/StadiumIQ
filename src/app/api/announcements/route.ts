import { NextResponse } from "next/server";
import { z } from "zod";
import { addAnnouncement, listAnnouncements } from "@/lib/announcements/store";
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

/** Broadcast a reviewed announcement to every fan surface (via SSE frames). */
export async function POST(request: Request): Promise<NextResponse> {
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

/** Current announcement feed, newest first. */
export function GET(): NextResponse {
  return NextResponse.json(
    { announcements: listAnnouncements() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
