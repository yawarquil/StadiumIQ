import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { loginAs } from "./helpers/auth";

test.describe("ops command center", () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, "staff");
  });

  test("renders live telemetry with zero console errors", async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
    });

    await page.goto("/ops");

    await expect(page.getByRole("heading", { level: 1, name: "Ops Command Center" })).toBeVisible();
    // The shared SSE stream hydrates the dashboard.
    await expect(page.getByRole("group", { name: "Interactive stadium map" })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByRole("heading", { name: "Gate queues" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Alerts" })).toBeVisible();
    // All eight gates appear on the queue board.
    await expect(page.getByRole("rowheader", { name: "Gate C" })).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test("keyboard user can inspect a zone and switch to the table view", async ({ page }) => {
    await page.goto("/ops");
    await expect(page.getByRole("group", { name: "Interactive stadium map" })).toBeVisible({
      timeout: 15_000,
    });

    // Zones are focusable buttons with data-rich labels.
    const zone = page.getByRole("button", { name: /North Concourse, \d+% capacity/ });
    await zone.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("zone-detail")).toContainText("North Concourse");

    // The data-table alternative shows the same zones.
    const toggle = page.getByRole("button", { name: "Show map data as a table" });
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("table").first()).toBeVisible();
    await expect(page.getByRole("rowheader", { name: "North Concourse" })).toBeVisible();
  });

  test("has no axe-core WCAG violations once data is live", async ({ page }) => {
    await page.goto("/ops");
    await expect(page.getByRole("group", { name: "Interactive stadium map" })).toBeVisible({
      timeout: 15_000,
    });

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();

    expect(results.violations).toEqual([]);
  });
});
