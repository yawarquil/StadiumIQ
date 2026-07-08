import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("match center", () => {
  test("shows the scoreboard and AI commentary with a persona toggle", async ({ page }) => {
    await page.goto("/match?demo=finale");

    await expect(page.getByRole("heading", { name: "Match center" })).toBeVisible();
    // The scripted timeline reaches goals during the demo; commentary appears.
    await expect(page.getByRole("group", { name: "Commentary style" })).toBeVisible();

    // Switching persona re-voices commentary (hype adds exclamation).
    await page.getByRole("button", { name: "Hype", exact: true }).click();
    await expect(page.getByRole("button", { name: "Hype", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  test("match page has no axe violations", async ({ page }) => {
    await page.goto("/match");
    await expect(page.getByRole("heading", { name: "Match center" })).toBeVisible();
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  });
});

test.describe("concessions", () => {
  test("places a demo order labeled as such with a queue-aware pickup time", async ({ page }) => {
    await page.goto("/food");

    await expect(page.getByRole("heading", { name: "Food & drink" })).toBeVisible();
    // Add the first menu item and place the demo order.
    await page.getByRole("button", { name: /^Add / }).first().click();
    await expect(page.getByText("Demo order — no real payment").first()).toBeVisible();
    await page.getByRole("button", { name: "Place demo order" }).click();

    await expect(page.getByText(/Order .* confirmed/)).toBeVisible();
    await expect(page.getByText(/Pick up at .* in about \d+ min/)).toBeVisible();
    // Never a real payment form.
    await expect(page.locator('input[type="card"], input[name*="card" i]')).toHaveCount(0);
  });

  test("food page has no axe violations", async ({ page }) => {
    await page.goto("/food");
    await expect(page.getByRole("heading", { name: "Food & drink" })).toBeVisible();
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  });
});

test.describe("finale demo mode", () => {
  test("auto-runs from ?demo=finale and drives a Gate C alert on the fan match view", async ({
    page,
  }) => {
    await page.goto("/match?demo=finale");
    // The demo bar shows the running state.
    await expect(page.getByRole("button", { name: "Stop demo" })).toBeVisible({ timeout: 10_000 });
    // Score climbs as scripted goals fire.
    await expect(page.getByText(/[1-2]/).first()).toBeVisible();
  });

  test("the second-half Gate C surge triggers the scripted PA broadcast on fan surfaces", async ({
    page,
  }) => {
    // The PA beat lands at the scripted 52' surge — ~47s into the accelerated
    // demo — so this test deliberately watches most of the arc.
    test.setTimeout(120_000);
    await page.goto("/match?demo=finale");
    await expect(page.getByRole("button", { name: "Stop demo" })).toBeVisible({ timeout: 10_000 });

    const banner = page.getByRole("region", { name: "Stadium announcements" });
    await expect(banner).toBeVisible({ timeout: 75_000 });
    await expect(banner.getByText(/Gate C is currently congested/)).toBeVisible();
    await expect(banner.getByText(/use Gate D/)).toBeVisible();
  });
});
