import { NextResponse } from "next/server";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

/**
 * Liveness probe used by CI smoke tests, the Playwright web server readiness
 * check, and uptime monitoring. Reports which AI provider mode is active so
 * the zero-config mock mode is observable.
 */
export function GET(): NextResponse {
  return NextResponse.json({
    app: "stadiumiq",
    status: "ok",
    aiMode: env.mockAi ? "mock" : "gemini",
    timestamp: new Date().toISOString(),
  });
}
