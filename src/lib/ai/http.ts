import { type NextResponse } from "next/server";
import { env } from "@/lib/env";
import { rateLimited } from "@/lib/api/request";
import { getAiRateLimiter } from "@/lib/rateLimit";

/**
 * HTTP adapter shared by every /api/ai/* route: rate-limit identity
 * (anonymous session cookie with IP fallback) and the 429 response shape.
 * This is deliberately the only framework-aware module under lib/ai — the
 * AI domain logic itself stays framework-free.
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
