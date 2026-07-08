import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { loginAs } from "./helpers/auth";

test.beforeEach(async ({ page }) => {
  await loginAs(page, "staff");
});

test.describe("incident triage", () => {
  test("ops reports an incident, gets AI triage, and dedup flags a repeat", async ({ page }) => {
    await page.goto("/ops/incidents");

    await page.getByLabel("Category").selectOption("crowd");
    await page.getByLabel("Zone").selectOption("gate-c");
    await page
      .getByLabel("What's happening?")
      .fill("Crowd pressure building fast at the east gate turnstiles");
    await page.getByRole("button", { name: "Submit report" }).click();

    await expect(page.getByText(/Incident logged as INC-\d+/)).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(/^P[1-4]$/).first()).toBeVisible();

    // A very similar report from the same zone is flagged as a duplicate.
    await page
      .getByLabel("What's happening?")
      .fill("crowd pressure building at the east gate turnstiles again");
    await page.getByRole("button", { name: "Submit report" }).click();
    await expect(page.getByText(/Looks similar to INC-\d+/).first()).toBeVisible({
      timeout: 10_000,
    });
  });

  test("incidents page has no axe violations", async ({ page }) => {
    await page.goto("/ops/incidents");
    await expect(page.getByRole("heading", { name: "Report incident" })).toBeVisible();
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  });
});

test.describe("PA announcement studio — full loop", () => {
  test("ops composes → AI translates 6 locales → broadcast → fan sees it in Arabic RTL", async ({
    page,
    context,
  }) => {
    await page.goto("/ops/announcements");

    await page
      .getByLabel("Announcement (English)")
      .fill("Gate C is congested. Please use Gate D for faster entry.");
    await page.getByRole("button", { name: "Generate 6 languages" }).click();

    // Six locale cards with the filled slots.
    await expect(page.getByText("Gate C is currently congested", { exact: false })).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByText("La Puerta C está congestionada", { exact: false })).toBeVisible();
    await expect(page.getByText("Tor C ist derzeit überfüllt", { exact: false })).toBeVisible();

    await page.getByRole("button", { name: "Broadcast to fan surfaces" }).click();
    await expect(page.getByText("Broadcast sent")).toBeVisible({ timeout: 10_000 });

    // The fan surface (separate tab, Arabic) receives it via the shared stream.
    const fanPage = await context.newPage();
    await fanPage.goto("/assistant");
    await fanPage.getByLabel("Choose language").selectOption("ar");
    await expect(fanPage.locator("html")).toHaveAttribute("dir", "rtl");
    // Scope to the visible banner region (the sr-only announcer may carry the
    // same string, which would trip strict mode).
    await expect(
      fanPage.getByRole("region").filter({ hasText: "البوابة C مزدحمة حاليًا" }),
    ).toBeVisible({ timeout: 15_000 });
  });

  test("PA studio has no axe violations", async ({ page }) => {
    await page.goto("/ops/announcements");
    await expect(page.getByRole("heading", { name: "PA Announcement Studio" })).toBeVisible();
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  });
});

test.describe("ops copilot", () => {
  test("answers the threshold question with an inline chart", async ({ page }) => {
    await page.goto("/ops/ask");
    await page.getByRole("button", { name: "Which gates are trending over 80%?" }).click();

    // Either zones are listed or the honest none-over answer appears.
    await expect(
      page.getByText(/Above 80% right now:|Nothing is above 80% right now\./),
    ).toBeVisible({ timeout: 10_000 });
  });

  test("ask ops page has no axe violations", async ({ page }) => {
    await page.goto("/ops/ask");
    await expect(page.getByRole("heading", { name: "Ask Ops" })).toBeVisible();
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  });
});

test.describe("fan navigation", () => {
  test("finds a step-free route with elevator directions", async ({ page }) => {
    await page.goto("/navigate");

    await page.getByLabel("Where are you now?").selectOption("gate-a");
    await page.getByRole("switch", { name: "Step-free route" }).click();
    await page.getByLabel("Find my seat").selectOption("101");

    await expect(page.getByRole("heading", { name: "Step-by-step directions" })).toBeVisible();
    await expect(page.getByText(/about .* min/)).toBeVisible();
    await expect(page.getByText(/Take the elevator to/)).toBeVisible();
    await expect(page.getByText(/Take the stairs to/)).not.toBeVisible();
    await expect(page.getByText(/You've arrived at Section 101/)).toBeVisible();
  });

  test("navigate page has no axe violations", async ({ page }) => {
    await page.goto("/navigate");
    await expect(page.getByRole("heading", { name: "Find your way" })).toBeVisible();
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  });
});
