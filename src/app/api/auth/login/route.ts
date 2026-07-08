import { NextResponse } from "next/server";
import { z } from "zod";
import { createSessionToken, sessionCookie } from "@/lib/auth/session";
import { verifyCredentials } from "@/lib/auth/users";
import { getAccountLoginRateLimiter, getLoginRateLimiter } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

const loginBodySchema = z.strictObject({
  email: z.email().max(120),
  password: z.string().min(1).max(120),
});

/** Login with a deliberately generic failure, throttled on two dimensions: 5/min per IP and 10/min per account. */
export async function POST(request: Request): Promise<NextResponse> {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() ?? "local";
  const rate = getLoginRateLimiter().check(`login:${ip}`);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "rate-limited", retryAfterSeconds: rate.retryAfterSeconds },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid-json" }, { status: 400 });
  }
  const parsed = loginBodySchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid-body" }, { status: 400 });
  }

  // Second throttle dimension: per-account. A distributed guesser rotating IPs
  // still can't hammer one mailbox; response shape matches the IP limit.
  const accountRate = getAccountLoginRateLimiter().check(parsed.data.email.toLowerCase());
  if (!accountRate.allowed) {
    return NextResponse.json(
      { error: "rate-limited", retryAfterSeconds: accountRate.retryAfterSeconds },
      { status: 429, headers: { "Retry-After": String(accountRate.retryAfterSeconds) } },
    );
  }

  const user = await verifyCredentials(parsed.data.email, parsed.data.password);
  if (!user) {
    // Same message for unknown email and wrong password — no enumeration.
    return NextResponse.json({ error: "invalid-credentials" }, { status: 401 });
  }

  const token = await createSessionToken({
    email: user.email,
    role: user.role,
    name: user.name,
    ...(user.post !== undefined ? { post: user.post } : {}),
  });
  return NextResponse.json(
    { role: user.role, name: user.name },
    { headers: { "Set-Cookie": sessionCookie(token) } },
  );
}
