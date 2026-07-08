import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/guard";
import { listIncidents } from "@/lib/incidents/store";

export const dynamic = "force-dynamic";

/** Incident log, newest first (session-memory only — nothing persists). */
export async function GET(request: Request): Promise<NextResponse> {
  const guard = await requireRole(request, ["volunteer", "staff"]);
  if (guard.denied) return guard.denied;

  return NextResponse.json(
    { incidents: listIncidents() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
