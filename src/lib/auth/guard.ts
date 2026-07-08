import { NextResponse } from "next/server";
import { sessionFromRequest, type SessionUser } from "./session";
import { type Role } from "./users";

/**
 * Per-route RBAC guard (defense in depth: the middleware already filters,
 * but every protected handler re-verifies so a route can never be exposed
 * by a middleware misconfiguration alone).
 */
export async function requireRole(
  request: Request,
  roles: readonly Role[],
): Promise<{ session: SessionUser; denied: null } | { session: null; denied: NextResponse }> {
  const session = await sessionFromRequest(request);
  if (!session) {
    return {
      session: null,
      denied: NextResponse.json({ error: "unauthenticated" }, { status: 401 }),
    };
  }
  if (!roles.includes(session.role)) {
    return {
      session: null,
      denied: NextResponse.json({ error: "forbidden" }, { status: 403 }),
    };
  }
  return { session, denied: null };
}
