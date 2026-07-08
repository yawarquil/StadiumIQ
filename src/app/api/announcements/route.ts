import { NextResponse } from "next/server";
import { listAnnouncements } from "@/lib/announcements/store";

export const dynamic = "force-dynamic";

/** Public announcement feed, newest first (broadcasting is staff-only). */
export function GET(): NextResponse {
  return NextResponse.json(
    { announcements: listAnnouncements() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
