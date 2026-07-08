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
    // The demo card is one-click: it fills the form and signs in.
    await page.getByRole("button", { name: /Ops lead/ }).click();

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

  // The complete staff-only surface — every entry must be gated, not just the
  // one endpoint spot-checked above.
  const STAFF_ONLY_APIS: readonly { readonly path: string; readonly body: unknown }[] = [
    { path: "/api/ai/ask-ops", body: { question: "which gates are over 80%?", locale: "en" } },
    { path: "/api/ai/announce", body: { text: "Gate C is congested, please use Gate D." } },
    { path: "/api/ai/handover", body: { locale: "en" } },
    {
      path: "/api/announcements/broadcast",
      body: { translations: { en: "x", es: "x", fr: "x", ar: "x", pt: "x", de: "x" } },
    },
  ];
  const OPS_PAGES = ["/ops", "/ops/incidents", "/ops/announcements", "/ops/ask"] as const;

  test("(a) every ops page redirects an anonymous visitor to login", async ({ page }) => {
    for (const path of OPS_PAGES) {
      await page.goto(path);
      await expect(page, `expected ${path} to redirect`).toHaveURL(/\/login\?from=/);
    }
  });

  test("(a) every staff-only API returns 401 to an anonymous caller", async ({ request }) => {
    for (const api of STAFF_ONLY_APIS) {
      const response = await request.post(api.path, { data: api.body });
      expect(response.status(), `expected 401 from ${api.path}`).toBe(401);
    }
  });

  test("(b) every staff-only API returns 403 to a volunteer session", async ({ request }) => {
    const login = await request.post("/api/auth/login", {
      data: { email: "volunteer@stadiumiq.demo", password: "GateC2026!" },
      headers: { "x-forwarded-for": "198.51.100.77" },
    });
    expect(login.status()).toBe(200);
    for (const api of STAFF_ONLY_APIS) {
      const response = await request.post(api.path, { data: api.body });
      expect(response.status(), `expected 403 from ${api.path}`).toBe(403);
    }
  });

  test("volunteer signs in and sees their Gate C hub", async ({ page }) => {
    await page.goto("/login");
    // The demo card is one-click: it fills the form and signs in.
    await page.getByRole("button", { name: /Gate C coordinator/ }).click();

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
