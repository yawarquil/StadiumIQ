import { expect, test, type Page } from "@playwright/test";
import { loginAs } from "./helpers/auth";

/**
 * First-load JS budget guard (Efficiency criterion). Fails CI if ANY route's
 * render-critical JS exceeds the 250 KB budget from the brief — public,
 * staff-only and volunteer routes alike.
 *
 * "Render-critical" = scripts the browser fetches to render THIS route
 * (initiatorType "script"), matching Next's own "First Load JS" accounting.
 * Prefetched chunks for other routes (`<link rel="prefetch">`, initiatorType
 * "link") are deliberately excluded — they load on idle, after first paint.
 */
const PUBLIC_ROUTES = ["/", "/assistant", "/navigate", "/match", "/food", "/login"];
const STAFF_ROUTES = ["/ops", "/ops/incidents", "/ops/announcements", "/ops/ask"];
const BUDGET_KB = 250;

async function firstLoadKb(page: Page, route: string): Promise<number> {
  await page.goto(route, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1000);
  const bytes = await page.evaluate(() =>
    (performance.getEntriesByType("resource") as PerformanceResourceTiming[])
      .filter(
        (entry) =>
          entry.name.includes("/_next/static/") &&
          entry.name.endsWith(".js") &&
          entry.initiatorType === "script",
      )
      .reduce((sum, entry) => sum + entry.encodedBodySize, 0),
  );
  const kb = Math.round(bytes / 1024);
  // eslint-disable-next-line no-console -- surfaces the measured size in CI logs
  console.log(`render-critical first-load JS ${route}: ${kb} KB`);
  expect(bytes, `${route} loaded no JS — measurement failed`).toBeGreaterThan(0);
  return kb;
}

test("public routes stay within the first-load JS budget", async ({ page }) => {
  for (const route of PUBLIC_ROUTES) {
    const kb = await firstLoadKb(page, route);
    expect(kb, `${route} exceeds ${BUDGET_KB} KB budget`).toBeLessThanOrEqual(BUDGET_KB);
  }
});

test("staff routes stay within the first-load JS budget", async ({ page }) => {
  await loginAs(page, "staff");
  for (const route of STAFF_ROUTES) {
    const kb = await firstLoadKb(page, route);
    expect(kb, `${route} exceeds ${BUDGET_KB} KB budget`).toBeLessThanOrEqual(BUDGET_KB);
  }
});

test("volunteer route stays within the first-load JS budget", async ({ page }) => {
  await loginAs(page, "volunteer");
  const kb = await firstLoadKb(page, "/volunteer");
  expect(kb, `/volunteer exceeds ${BUDGET_KB} KB budget`).toBeLessThanOrEqual(BUDGET_KB);
});
