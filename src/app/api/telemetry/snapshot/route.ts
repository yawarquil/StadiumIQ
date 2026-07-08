import { NextResponse } from "next/server";
import { listAnnouncements } from "@/lib/announcements/store";
import { getTelemetryHub } from "@/lib/telemetry/host";

export const dynamic = "force-dynamic";

/** Polling fallback for clients whose SSE connection is unavailable. */
export function GET(): NextResponse {
  return NextResponse.json(
    { ...getTelemetryHub().current(), announcements: listAnnouncements() },
    {
      headers: { "Cache-Control": "no-store" },
    },
  );
}
