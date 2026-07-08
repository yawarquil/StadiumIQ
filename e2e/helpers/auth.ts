import { type Page } from "@playwright/test";

let loginCounter = 0;

/**
 * Establish a staff (or volunteer) session in the page's browser context by
 * hitting the real login API — the httpOnly session cookie is then sent with
 * every subsequent navigation, so ops/volunteer routes pass the middleware.
 *
 * Each call presents a distinct X-Forwarded-For so the shared-server login
 * rate limiter (5/min/IP) doesn't conflate independent tests. The limit
 * itself is exercised directly in concierge.spec.ts / auth-rbac.spec.ts.
 */
export async function loginAs(page: Page, role: "staff" | "volunteer"): Promise<void> {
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
}
