import { NextResponse } from "next/server";
import { getTelemetryHub } from "@/lib/telemetry/host";

export const dynamic = "force-dynamic";

/** Polling fallback for clients whose SSE connection is unavailable. */
export function GET(): NextResponse {
  return NextResponse.json(getTelemetryHub().current(), {
    headers: { "Cache-Control": "no-store" },
  });
}
