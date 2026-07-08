import { defineConfig, devices } from "@playwright/test";

const isCI = process.env.CI === "true" || process.env.CI === "1";

/**
 * E2E + accessibility-scan configuration.
 * In CI the production server is exercised (`next build` runs earlier in the
 * pipeline); locally the dev server is reused for fast iteration.
 */
export default defineConfig({
  testDir: "./e2e",
  // Serial on purpose: the demo server holds shared in-memory state (anon
  // rate-limit bucket before the session cookie lands, announcement +
  // incident stores), so parallel contexts would interfere across specs.
  fullyParallel: false,
  workers: 1,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [["list"], ["html", { open: "never" }]] : [["list"]],
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: isCI ? "npm run start" : "npm run dev",
    url: "http://localhost:3000/api/health",
    reuseExistingServer: !isCI,
    timeout: 120_000,
  },
});
