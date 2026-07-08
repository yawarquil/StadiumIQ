import { expect, test } from "@playwright/test";

test.describe("auth & RBAC", () => {
  test("anonymous visitor to /ops is redirected to login", async ({ page }) => {
    await page.goto("/ops");
    await expect(page).toHaveURL(/\/login\?from=%2Fops/);
    await expect(page.getByRole("heading", { name: "Staff & volunteer sign-in" })).toBeVisible();
  });

  test("anonymous request to an ops API is 401", async ({ request }) => {
    const response = await request.post("/api/ai/ask-ops", {
      data: { question: "which gates are over 80%?", locale: "en" },
    });
    expect(response.status()).toBe(401);
  });

  test("wrong credentials give a generic error, no enumeration", async ({ request }) => {
    const wrongPassword = await request.post("/api/auth/login", {
      data: { email: "ops@stadiumiq.demo", password: "nope" },
    });
    const unknownUser = await request.post("/api/auth/login", {
      data: { email: "ghost@example.com", password: "WorldCup2026!" },
    });
    expect(wrongPassword.status()).toBe(401);
    expect(unknownUser.status()).toBe(401);
    expect(await wrongPassword.json()).toEqual(await unknownUser.json());
  });

  test("staff logs in, reaches the dashboard, and an alert can be acknowledged", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: /Ops lead/ }).click();
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page).toHaveURL(/\/ops$/);
    await expect(page.getByRole("heading", { name: "Ops Command Center" })).toBeVisible();

    // Run the demo so a Gate C alert reliably fires, then acknowledge it.
    await page.getByRole("button", { name: "Play demo scenario" }).click();
    const acknowledge = page.getByRole("button", { name: "Acknowledge" }).first();
    await expect(acknowledge).toBeVisible({ timeout: 20_000 });
    await acknowledge.click();
    await expect(page.getByText("Acknowledged").first()).toBeVisible();
  });

  test("fan role is forbidden from ops APIs but allowed on volunteer ones", async ({ request }) => {
    // Sign in as the volunteer, capture the session cookie.
    const login = await request.post("/api/auth/login", {
      data: { email: "volunteer@stadiumiq.demo", password: "GateC2026!" },
    });
    expect(login.status()).toBe(200);

    // Volunteer is forbidden on a staff-only API…
    const askOps = await request.post("/api/ai/ask-ops", {
      data: { question: "which gates are over 80%?", locale: "en" },
    });
    expect(askOps.status()).toBe(403);

    // …but allowed to file an incident (shared triage endpoint).
    const triage = await request.post("/api/ai/triage", {
      data: {
        category: "crowd",
        zoneId: "gate-c",
        description: "Steward reporting a crowd build at gate c turnstiles",
        source: "volunteer",
      },
    });
    expect(triage.status()).toBe(201);
  });

  test("volunteer signs in and sees their Gate C hub", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: /Gate C coordinator/ }).click();
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page).toHaveURL(/\/volunteer$/);
    await expect(page.getByRole("heading", { name: "Volunteer Hub" })).toBeVisible();
    await expect(page.getByText("Assigned post: Gate C")).toBeVisible();
  });
});

test("login attempts are throttled per IP with Retry-After", async ({ request }) => {
  // A throwaway identity + dedicated IP: proves the throttle without
  // polluting the demo accounts other tests sign in with.
  const statuses: number[] = [];
  let retryAfter: string | undefined;
  for (let i = 0; i < 7; i++) {
    const response = await request.post("/api/auth/login", {
      data: { email: "bruteforce-probe@example.com", password: `guess-${String(i)}` },
      headers: { "x-forwarded-for": "203.0.113.99" },
    });
    statuses.push(response.status());
    if (response.status() === 429) {
      retryAfter = response.headers()["retry-after"];
      expect((await response.json()) as { error: string }).toMatchObject({
        error: "rate-limited",
      });
      break;
    }
  }
  expect(statuses.at(-1)).toBe(429);
  expect(Number(retryAfter)).toBeGreaterThan(0);
});
