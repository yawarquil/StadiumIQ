import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { loginAs } from "./helpers/auth";

/**
 * Authoritative WCAG 2.2 AA sweep: axe-core on EVERY route (CI fails on any
 * violation, color-contrast included), plus keyboard-operability, Arabic RTL,
 * reduced-motion and 320px reflow checks. Complements the interaction-specific
 * axe scans in the per-feature specs.
 */
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"];

async function expectNoAxeViolations(page: Page, route: string): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  expect(results.violations, `axe violations on ${route}`).toEqual([]);
}

const PUBLIC_ROUTES = ["/", "/assistant", "/navigate", "/match", "/food", "/login"] as const;
const STAFF_ROUTES = ["/ops", "/ops/incidents", "/ops/announcements", "/ops/ask"] as const;

test.describe("axe-core WCAG 2.2 AA — every route", () => {
  for (const route of PUBLIC_ROUTES) {
    test(`no violations: ${route}`, async ({ page }) => {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expectNoAxeViolations(page, route);
    });
  }

  for (const route of STAFF_ROUTES) {
    test(`no violations: ${route}`, async ({ page }) => {
      await loginAs(page, "staff");
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await expect(page.getByRole("heading").first()).toBeVisible();
      await expectNoAxeViolations(page, route);
    });
  }

  test("no violations: /volunteer", async ({ page }) => {
    await loginAs(page, "volunteer");
    await page.goto("/volunteer", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "Volunteer Hub" })).toBeVisible();
    await expectNoAxeViolations(page, "/volunteer");
  });
});

test.describe("axe-core WCAG 2.2 AA — dark theme", () => {
  // Force the dark ("broadcast night") theme before paint, then re-scan the
  // signature routes so dark-mode contrast is enforced in CI too.
  test.use({ colorScheme: "dark" });

  test("no violations in dark theme: / and /assistant", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("stadiumiq.theme.v1", "dark");
    });
    for (const route of ["/", "/assistant"] as const) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await expect(page.locator("html.dark")).toHaveCount(1);
      await expectNoAxeViolations(page, `${route} (dark)`);
    }
  });

  test("no violations in dark theme: /ops", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("stadiumiq.theme.v1", "dark");
    });
    await loginAs(page, "staff");
    await page.goto("/ops", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html.dark")).toHaveCount(1);
    await expectNoAxeViolations(page, "/ops (dark)");
  });
});

test.describe("keyboard operability (WCAG 2.1.1, 2.1.2, 2.4.7)", () => {
  test("skip link is the first stop, is visibly focused, and jumps to main", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to main content" });
    await expect(skip).toBeFocused();
    // Visible focus indicator (2.4.7): the global :focus-visible outline applies.
    const outlineWidth = await skip.evaluate((el) => getComputedStyle(el).outlineWidth);
    expect(parseFloat(outlineWidth)).toBeGreaterThanOrEqual(2);
  });

  test("every landing CTA is reachable by Tab with no trap", async ({ page }) => {
    await page.goto("/");
    const targets = new Set([
      "Open Fan Companion",
      "Open Ops Command Center",
      "Open Volunteer Hub",
    ]);
    const reached = new Set<string>();
    for (let i = 0; i < 25 && reached.size < targets.size; i++) {
      await page.keyboard.press("Tab");
      const name = (await page.evaluate(() => document.activeElement?.textContent ?? "")).trim();
      for (const t of targets) if (name.includes(t)) reached.add(t);
    }
    expect(reached).toEqual(targets);
  });

  test("the SVG map zones are operable by keyboard", async ({ page }) => {
    await loginAs(page, "staff");
    await page.goto("/ops");
    const zone = page.locator(".zone-shape").first();
    await expect(zone).toBeVisible({ timeout: 15_000 });
    await zone.focus();
    await expect(zone).toBeFocused();
    const before = await zone.getAttribute("aria-pressed");
    await page.keyboard.press("Enter");
    await expect(zone).not.toHaveAttribute("aria-pressed", before ?? "false");
  });
});

test.describe("Arabic RTL (WCAG 1.3.2, 1.4.10)", () => {
  test("switches to full RTL with correct dir/lang, mirrored icons, no clipping", async ({
    page,
  }) => {
    await page.goto("/assistant");
    await page.getByLabel("Choose language").selectOption("ar");

    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    const bodyDir = await page.evaluate(() => getComputedStyle(document.body).direction);
    expect(bodyDir).toBe("rtl");

    // Directional icon is mirrored via `rtl:-scale-x-100`. Tailwind v4 emits
    // this on the `scale` property (older builds used `transform`), so accept
    // a horizontal flip expressed either way.
    const sendIcon = page.locator("svg.rtl\\:-scale-x-100").first();
    await expect(sendIcon).toBeVisible();
    const flipped = await sendIcon.evaluate((el) => {
      const s = getComputedStyle(el);
      return s.scale.startsWith("-1") || s.transform.startsWith("matrix(-1");
    });
    expect(flipped).toBe(true);

    // No horizontal clipping / LTR-stuck overflow.
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });
});

test.describe("reduced motion (WCAG 2.3.3)", () => {
  test("disables the live-pulse animation", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/?demo=finale");
    const dot = page.locator(".live-dot").first();
    await expect(dot).toBeVisible({ timeout: 15_000 });
    const duration = await dot.evaluate((el) => getComputedStyle(el).animationDuration);
    // Global reduce rule collapses every animation to ~0 (Chromium reports
    // seconds, e.g. "0.00001s"); the un-reduced value would be "2s".
    expect(parseFloat(duration)).toBeLessThan(0.05);
  });
});

test.describe("reflow at 320px / 200% zoom (WCAG 1.4.10)", () => {
  test.use({ viewport: { width: 320, height: 800 } });

  for (const route of ["/", "/assistant", "/navigate"] as const) {
    test(`no horizontal scroll at 320px: ${route}`, async ({ page }) => {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `horizontal overflow on ${route}`).toBeLessThanOrEqual(1);
    });
  }
});
