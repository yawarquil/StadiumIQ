import { SignJWT, jwtVerify } from "jose";
import { env } from "@/lib/env";
import { type Role } from "./users";

/**
 * Minimal hand-rolled sessions: HS256 JWT in an httpOnly cookie.
 * jose runs in both Node route handlers and the edge middleware, so RBAC is
 * enforced in BOTH places (SECURITY.md → RBAC).
 */

/** Name of the httpOnly cookie carrying the session JWT. */
export const SESSION_COOKIE_NAME = "siq_session";
const SESSION_TTL_SECONDS = 8 * 60 * 60;
/** Pinned issuer/audience: tokens minted elsewhere (even with our key) fail verification. */
const JWT_ISSUER = "stadiumiq";
const JWT_AUDIENCE = "stadiumiq-web";

/** The authenticated principal encoded in the session token. */
export interface SessionUser {
  readonly email: string;
  readonly role: Role;
  readonly name: string;
  readonly post?: string;
}

const secretKey = new TextEncoder().encode(env.authSecret);

/** Sign a session JWT (expiry override exists for tests only). */
export async function createSessionToken(
  user: SessionUser,
  options?: { readonly expiresInSeconds?: number },
): Promise<string> {
  const expiresIn = options?.expiresInSeconds ?? SESSION_TTL_SECONDS;
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({ role: user.role, name: user.name, post: user.post ?? null })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.email)
    .setIssuer(JWT_ISSUER)
    .setAudience(JWT_AUDIENCE)
    .setIssuedAt(now)
    .setExpirationTime(now + expiresIn)
    .sign(secretKey);
}

/** Verify a session JWT; null on any failure (invalid, tampered, expired). */
export async function verifySessionToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey, {
      algorithms: ["HS256"],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });
    if (typeof payload.sub !== "string") return null;
    if (payload.role !== "staff" && payload.role !== "volunteer") return null;
    return {
      email: payload.sub,
      role: payload.role,
      name: typeof payload.name === "string" ? payload.name : "",
      ...(typeof payload.post === "string" ? { post: payload.post } : {}),
    };
  } catch {
    return null;
  }
}

/** Session cookie attributes (Secure added in production). */
export function sessionCookie(token: string): string {
  const secure = env.isProduction ? "; Secure" : "";
  return `${SESSION_COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_TTL_SECONDS}${secure}`;
}

/** Build the Set-Cookie header that expires the session on logout. */
export function clearSessionCookie(): string {
  return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

/** Extract + verify the session from a request's cookies. */
export async function sessionFromRequest(request: Request): Promise<SessionUser | null> {
  const cookies = request.headers.get("cookie") ?? "";
  const match = new RegExp(`(?:^|;\\s*)${SESSION_COOKIE_NAME}=([^;]+)`).exec(cookies);
  if (!match?.[1]) return null;
  return verifySessionToken(match[1]);
}
