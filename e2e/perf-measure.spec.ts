import { expect, test } from "@playwright/test";

/**
 * First-load JS budget guard (Efficiency criterion). Fails CI if a route's
 * render-critical JS exceeds the 250 KB budget from the brief.
 *
 * "Render-critical" = scripts the browser fetches to render THIS route
 * (initiatorType "script"), matching Next's own "First Load JS" accounting.
 * Prefetched chunks for other routes (`<link rel="prefetch">`, initiatorType
 * "link") are deliberately excluded — they load on idle, after first paint,
 * and are not part of loading this page.
 */
const ROUTES = ["/", "/assistant", "/navigate", "/match", "/food", "/login"];
const BUDGET_KB = 250;

test("every route stays within the render-critical first-load JS budget", async ({ page }) => {
  for (const route of ROUTES) {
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
    expect(kb, `${route} exceeds ${BUDGET_KB} KB budget`).toBeLessThanOrEqual(BUDGET_KB);
  }
});
