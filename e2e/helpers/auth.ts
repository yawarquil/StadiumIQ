import { type Page } from "@playwright/test";

let loginCounter = 0;
/** One real login per role per run; later tests reuse the session cookie. */
const cookieCache = new Map<string, string>();

/**
 * Establish a staff (or volunteer) session in the page's browser context.
 * The first call per role hits the real login API; the httpOnly session
 * cookie it returns is cached and injected directly into later contexts.
 * That keeps the whole suite to two real logins, so neither the per-IP
 * (5/min) nor the per-account (10/min) login throttle is ever near its
 * ceiling — the limits themselves are exercised deliberately in
 * auth-rbac.spec.ts with a throwaway identity.
 */
export async function loginAs(page: Page, role: "staff" | "volunteer"): Promise<void> {
  const cached = cookieCache.get(role);
  if (cached) {
    await page
      .context()
      .addCookies([{ name: "siq_session", value: cached, url: "http://localhost:3000" }]);
    return;
  }

  loginCounter += 1;
  const credentials =
    role === "staff"
      ? { email: "ops@stadiumiq.demo", password: "WorldCup2026!" }
      : { email: "volunteer@stadiumiq.demo", password: "GateC2026!" };

  const response = await page.request.post("/api/auth/login", {
    data: credentials,
    headers: { "x-forwarded-for": `198.51.100.${String(loginCounter % 250)}` },
  });
  if (!response.ok()) {
    throw new Error(`login failed for ${role}: ${String(response.status())}`);
  }
  const setCookie = response.headers()["set-cookie"] ?? "";
  const match = /siq_session=([^;]+)/.exec(setCookie);
  if (match?.[1]) cookieCache.set(role, match[1]);
}
