import { expect, test } from "@playwright/test";

/**
 * The Definition-of-Done finale check: run the guided demo unattended on the
 * ops dashboard and assert the full operational story fires with zero console
 * errors — gates fill, the 52' Gate C surge trips a >80% alert, and the AI
 * mitigation renders.
 */
test("finale demo tells the operational story with zero console errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push("PAGEERROR " + e.message));

  // Staff session, then launch the guided tour on the dashboard.
  await page.request.post("/api/auth/login", {
    data: { email: "ops@stadiumiq.demo", password: "WorldCup2026!" },
    headers: { "x-forwarded-for": "203.0.113.200" },
  });
  await page.goto("/ops?demo=finale", { waitUntil: "domcontentloaded" });

  await expect(page.getByRole("heading", { name: "Ops Command Center" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Stop demo" })).toBeVisible({ timeout: 10_000 });

  // The scripted 52' Gate C surge trips a threshold alert with AI mitigation.
  // Scope to the visible alert feed (the sr-only announcer carries the same
  // text, which would otherwise trip strict mode).
  const alertFeed = page.getByRole("list", { name: "Operations alerts" });
  await expect(alertFeed.getByText(/Gate C at \d+% capacity/)).toBeVisible({ timeout: 30_000 });
  await expect(alertFeed.getByText(/Open Gate .* for overflow/)).toBeVisible();
  await expect(alertFeed.getByText(/Estimated relief: \d+ min/)).toBeVisible();

  // Acknowledge it — acknowledgement persists.
  await page.getByRole("button", { name: "Acknowledge" }).first().click();
  await expect(page.getByText("Acknowledged").first()).toBeVisible();

  expect(errors, `console errors: ${errors.join(" | ")}`).toEqual([]);
});
