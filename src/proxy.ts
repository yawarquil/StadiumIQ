import { NextResponse, type NextRequest } from "next/server";
import { decideAccess } from "@/lib/auth/access";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/session";

/**
 * Edge RBAC enforcement (Next 16 proxy convention, formerly middleware).
 * First line of defense (first line of defense — every protected API route
 * ALSO re-checks via requireRole, so hiding UI is never the only barrier).
 * Pages redirect to /login; APIs get 401/403 JSON.
 */
export async function proxy(request: NextRequest): Promise<NextResponse> {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token === undefined ? null : await verifySessionToken(token);
  const decision = decideAccess(request.nextUrl.pathname, session?.role ?? null);

  if (decision === "allow") return NextResponse.next();

  const isApi = request.nextUrl.pathname.startsWith("/api/");
  if (isApi) {
    return NextResponse.json(
      { error: decision === "login-redirect" ? "unauthenticated" : "forbidden" },
      { status: decision === "login-redirect" ? 401 : 403 },
    );
  }

  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("from", request.nextUrl.pathname);
  return NextResponse.redirect(loginUrl);
}

/** Next middleware matcher — which paths run the RBAC edge proxy. */
export const config = {
  matcher: [
    "/ops/:path*",
    "/ops",
    "/volunteer/:path*",
    "/volunteer",
    "/api/ai/triage",
    "/api/ai/ask-ops",
    "/api/ai/handover",
    "/api/ai/announce",
    "/api/announcements/broadcast",
    "/api/incidents",
  ],
};
