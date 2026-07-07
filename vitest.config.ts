import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

/**
 * Unit and component test configuration.
 *
 * Coverage scope: `src/lib` holds the framework-free domain core (simulation,
 * navigation, queue math, AI guards, i18n, auth helpers) and is held to the
 * thresholds below. UI feature folders are exercised by Testing Library
 * component tests and the Playwright e2e suite (see TESTING.md).
 */
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      reporter: ["text-summary", "html", "lcov"],
      include: ["src/lib/**"],
      exclude: [
        "src/lib/**/*.test.*",
        // Requires a live Gemini API key; every functional path is covered
        // through the interface-identical MockProvider (see TESTING.md).
        "src/lib/ai/geminiProvider.ts",
      ],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 80,
        statements: 80,
        // The domain core is held to a stricter bar (TESTING.md).
        "src/lib/simulation/**": { lines: 95, functions: 95, branches: 90, statements: 95 },
        "src/lib/nav/**": { lines: 95, functions: 95, branches: 90, statements: 95 },
        "src/lib/ai/guards.ts": { lines: 95, functions: 95, branches: 90, statements: 95 },
      },
    },
  },
});
