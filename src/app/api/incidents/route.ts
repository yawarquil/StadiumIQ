import { NextResponse } from "next/server";
import { listIncidents } from "@/lib/incidents/store";

export const dynamic = "force-dynamic";

/** Incident log, newest first (session-memory only — nothing persists). */
export function GET(): NextResponse {
  return NextResponse.json(
    { incidents: listIncidents() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
