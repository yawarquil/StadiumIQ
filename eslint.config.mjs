import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";
import tseslint from "typescript-eslint";

/**
 * Application source that is linted with full type information.
 * Root-level config files are linted without type information to avoid
 * pulling them into the TypeScript project service.
 */
const typeCheckedFiles = ["src/**/*.{ts,tsx}", "e2e/**/*.ts", "vitest.setup.ts"];

const eslintConfig = defineConfig([
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
    "node_modules/**",
  ]),
  ...nextVitals,
  ...nextTs,
  ...tseslint.configs.strictTypeChecked.map((config) => ({
    ...config,
    files: typeCheckedFiles,
  })),
  ...tseslint.configs.stylisticTypeChecked.map((config) => ({
    ...config,
    files: typeCheckedFiles,
  })),
  {
    files: typeCheckedFiles,
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // Configuration is read once through the zod-validated src/lib/env.ts.
      "no-restricted-properties": [
        "error",
        {
          object: "process",
          property: "env",
          message: "Read configuration via src/lib/env.ts (zod-validated) instead of process.env.",
        },
      ],
      "no-console": ["error", { allow: ["warn", "error"] }],
      // Enforced complexity budget: functions stay small and flat, files stay
      // focused. Tightened from 12 to 10 after the AI-layer dedup refactor —
      // new code must clear the stricter bar. Locale/knowledge data modules
      // are exempted from max-lines below -- they are declarative tables,
      // not logic.
      complexity: ["error", 10],
      "max-depth": ["error", 4],
      "max-params": ["error", 5],
      "max-nested-callbacks": ["error", 4],
      "max-lines": ["error", { max: 450, skipBlankLines: true, skipComments: true }],
      "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
      "@typescript-eslint/no-unnecessary-condition": [
        "error",
        { allowConstantLoopConditions: true },
      ],
      "@typescript-eslint/no-misused-promises": [
        "error",
        { checksVoidReturn: { attributes: false } },
      ],
      "@typescript-eslint/consistent-type-imports": ["error", { fixStyle: "inline-type-imports" }],
    },
  },
  {
    // Declarative data tables (locale dictionaries, knowledge base, venue
    // model): size comes from content, not complexity -- logic rules still apply.
    files: [
      "src/lib/i18n/dictionaries/**",
      "src/lib/ai/knowledge/**",
      "src/lib/simulation/stadium.ts",
    ],
    rules: { "max-lines": "off" },
  },
  {
    // The single sanctioned reader of process.env.
    files: ["src/lib/env.ts"],
    rules: {
      "no-restricted-properties": "off",
    },
  },
  prettier,
]);

export default eslintConfig;
