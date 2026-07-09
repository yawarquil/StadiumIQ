import { NextResponse } from "next/server";
import { type z } from "zod";
import { env } from "@/lib/env";
import { rateLimited, readJsonBody } from "@/lib/api/request";
import { requireRole } from "@/lib/auth/guard";
import { type SessionUser } from "@/lib/auth/session";
import { type Role } from "@/lib/auth/users";
import { getAiRateLimiter } from "@/lib/rateLimit";

/**
 * HTTP adapter shared by every /api/ai/* route: rate-limit identity
 * (anonymous session cookie with IP fallback), the 429 response shape, and
 * the admission pipeline (role → rate limit → body) every role-guarded AI
 * route runs before touching domain logic. This is deliberately the only
 * framework-aware module under lib/ai — the AI domain logic itself stays
 * framework-free.
 */

/** Name of the anonymous session cookie used for AI rate-limit identity. */
export const SESSION_COOKIE = "siq_sid";

/** Rate-limit identity for a request plus any new session to set. */
export interface ClientIdentity {
  readonly key: string;
  /** Set when a new anonymous session id should be issued. */
  readonly newSessionId: string | null;
}

/** Rate-limit identity: session cookie → forwarded IP → anonymous. */
export function getClientIdentity(request: Request): ClientIdentity {
  const cookies = request.headers.get("cookie") ?? "";
  const match = /(?:^|;\s*)siq_sid=([\w-]+)/.exec(cookies);
  if (match?.[1]) return { key: `sid:${match[1]}`, newSessionId: null };
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const ip = forwarded.split(",")[0]?.trim();
    if (ip) return { key: `ip:${ip}`, newSessionId: crypto.randomUUID() };
  }
  return { key: "anon", newSessionId: crypto.randomUUID() };
}

/** httpOnly session cookie (Secure in production). */
export function sessionCookieHeader(sessionId: string): string {
  const secure = env.isProduction ? "; Secure" : "";
  return `${SESSION_COOKIE}=${sessionId}; Path=/; HttpOnly; SameSite=Lax${secure}`;
}

/**
 * Enforce the AI rate limit for a request. Returns a ready 429 response when
 * the budget is exhausted, or null (plus the identity) when allowed.
 */
export function enforceAiRateLimit(request: Request): {
  readonly denied: NextResponse | null;
  readonly identity: ClientIdentity;
} {
  const identity = getClientIdentity(request);
  const check = getAiRateLimiter().check(identity.key);
  if (check.allowed) return { denied: null, identity };
  return { denied: rateLimited(check.retryAfterSeconds), identity };
}

/** Everything an admitted AI request carries into its handler. */
export interface AdmittedAiRequest<T> {
  readonly denied: null;
  /** The zod-validated request body. */
  readonly data: T;
  readonly identity: ClientIdentity;
  readonly session: SessionUser;
}

/** Admission outcome: a ready denial response, or the admitted request. */
export type AiRequestGate<T> = { readonly denied: NextResponse } | AdmittedAiRequest<T>;

/**
 * The admission pipeline every role-guarded AI route shares, in one place so
 * ordering can never drift per route: role check → rate limit → body
 * validation. Callers return `gate.denied` when set and otherwise work with
 * the validated body, rate-limit identity and session.
 */
export async function admitAiRequest<T>(
  request: Request,
  roles: readonly Role[],
  schema: z.ZodType<T>,
): Promise<AiRequestGate<T>> {
  const guard = await requireRole(request, roles);
  if (guard.denied) return { denied: guard.denied };

  const { denied, identity } = enforceAiRateLimit(request);
  if (denied) return { denied };

  const body = await readJsonBody(request, schema);
  if (!body.ok) return { denied: body.error };

  return { denied: null, data: body.data, identity, session: guard.session };
}

/**
 * JSON response for an admitted AI request — issues the anonymous session
 * cookie whenever the admission step minted a new one.
 */
export function aiJsonResponse(
  identity: ClientIdentity,
  payload: unknown,
  init: { readonly status?: number } = {},
): NextResponse {
  const headers = new Headers();
  if (identity.newSessionId !== null) {
    headers.set("Set-Cookie", sessionCookieHeader(identity.newSessionId));
  }
  return NextResponse.json(payload, { status: init.status ?? 200, headers });
}
