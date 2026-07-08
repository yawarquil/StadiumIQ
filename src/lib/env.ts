import { z } from "zod";

/**
 * Environment configuration for StadiumIQ.
 *
 * This is the ONLY module allowed to read `process.env` (enforced by the
 * `no-restricted-properties` ESLint rule). Every other module imports the
 * parsed, typed `env` object so configuration errors surface once, at boot,
 * with a clear message.
 */

/**
 * Deterministic fallback used to sign demo-session JWTs when AUTH_SECRET is
 * not configured. This keeps the zero-config demo bootable. It is public by
 * design and documented as a known limitation in SECURITY.md — production
 * deployments MUST set AUTH_SECRET.
 */
export const DEV_FALLBACK_AUTH_SECRET = "stadiumiq-demo-fallback-secret-not-for-production-2026";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  /** Google Gemini API key. Absent → the app runs on the offline MockProvider. */
  GEMINI_API_KEY: z.string().trim().min(10).optional(),
  /** Secret for HS256 session JWTs. Absent → documented dev fallback. */
  AUTH_SECRET: z.string().min(32).optional(),
});

/** Fully-derived application configuration. */
export interface AppEnv {
  readonly nodeEnv: "development" | "test" | "production";
  readonly isProduction: boolean;
  /** Gemini key, or null when running in mock mode. Never expose to the client. */
  readonly geminiApiKey: string | null;
  /** True when no GEMINI_API_KEY is set — all AI features use the deterministic MockProvider. */
  readonly mockAi: boolean;
  readonly authSecret: string;
  /** True when the dev fallback secret is in use (surfaced in SECURITY.md). */
  readonly usingFallbackAuthSecret: boolean;
}

/**
 * Parse a raw environment into typed app configuration.
 * Throws (fails fast) when a variable is present but invalid.
 */
export function parseEnv(source: Readonly<Record<string, string | undefined>>): AppEnv {
  const parsed = envSchema.parse({
    NODE_ENV: source.NODE_ENV,
    GEMINI_API_KEY: source.GEMINI_API_KEY,
    AUTH_SECRET: source.AUTH_SECRET,
  });

  return {
    nodeEnv: parsed.NODE_ENV,
    isProduction: parsed.NODE_ENV === "production",
    geminiApiKey: parsed.GEMINI_API_KEY ?? null,
    mockAi: parsed.GEMINI_API_KEY === undefined,
    authSecret: parsed.AUTH_SECRET ?? DEV_FALLBACK_AUTH_SECRET,
    usingFallbackAuthSecret: parsed.AUTH_SECRET === undefined,
  };
}

/** The app-wide configuration, parsed once at module load. */
export const env: AppEnv = parseEnv(process.env);

/**
 * Fail loud (not silent) when a production deployment runs on the public demo
 * fallback: sessions are then signed with a known key. Called once at boot.
 */
export function warnIfFallbackSecretInProduction(config: AppEnv): void {
  if (config.isProduction && config.usingFallbackAuthSecret) {
    console.error(
      "[security] AUTH_SECRET is not set -- demo fallback in use. Set a 32+ char AUTH_SECRET for production sessions.",
    );
  }
}
warnIfFallbackSecretInProduction(env);
