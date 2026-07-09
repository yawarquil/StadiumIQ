import { type NextResponse } from "next/server";
import { jsonError } from "@/lib/api/request";
import { sessionFromRequest, type SessionUser } from "./session";
import { type Role } from "./users";

/**
 * Per-route RBAC guard (defense in depth: the middleware already filters,
 * but every protected handler re-verifies so a route can never be exposed
 * by a middleware misconfiguration alone). Denials use the shared
 * `jsonError` body shape so auth failures read like every other API error.
 */
export async function requireRole(
  request: Request,
  roles: readonly Role[],
): Promise<{ session: SessionUser; denied: null } | { session: null; denied: NextResponse }> {
  const session = await sessionFromRequest(request);
  if (!session) {
    return { session: null, denied: jsonError("unauthenticated", 401) };
  }
  if (!roles.includes(session.role)) {
    return { session: null, denied: jsonError("forbidden", 403) };
  }
  return { session, denied: null };
}
