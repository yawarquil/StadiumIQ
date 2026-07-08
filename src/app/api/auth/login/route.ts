import { NextResponse } from "next/server";
import { z } from "zod";
import { createSessionToken, sessionCookie } from "@/lib/auth/session";
import { verifyCredentials } from "@/lib/auth/users";
import { getLoginRateLimiter } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

const loginBodySchema = z.strictObject({
  email: z.email().max(120),
  password: z.string().min(1).max(120),
});

/** Rate-limited (5/min/IP) login with a deliberately generic failure. */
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
