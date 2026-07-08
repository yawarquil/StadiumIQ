import { describe, expect, it, vi } from "vitest";
import { DEV_FALLBACK_AUTH_SECRET, parseEnv, warnIfFallbackSecretInProduction } from "./env";

describe("parseEnv", () => {
  it("boots into mock AI mode with zero configuration", () => {
    const env = parseEnv({});

    expect(env.mockAi).toBe(true);
    expect(env.geminiApiKey).toBeNull();
  });

  it("switches to gemini mode when GEMINI_API_KEY is present", () => {
    const env = parseEnv({ GEMINI_API_KEY: "test-key-1234567890" });

    expect(env.mockAi).toBe(false);
    expect(env.geminiApiKey).toBe("test-key-1234567890");
  });

  it("rejects a blank GEMINI_API_KEY instead of silently enabling gemini mode", () => {
    expect(() => parseEnv({ GEMINI_API_KEY: "   " })).toThrow();
  });

  it("falls back to the documented dev-only secret when AUTH_SECRET is unset", () => {
    const env = parseEnv({});

    expect(env.authSecret).toBe(DEV_FALLBACK_AUTH_SECRET);
    expect(env.usingFallbackAuthSecret).toBe(true);
  });

  it("uses the provided AUTH_SECRET when set", () => {
    const secret = "a".repeat(32);
    const env = parseEnv({ AUTH_SECRET: secret });

    expect(env.authSecret).toBe(secret);
    expect(env.usingFallbackAuthSecret).toBe(false);
  });

  it("rejects an AUTH_SECRET shorter than 32 characters", () => {
    expect(() => parseEnv({ AUTH_SECRET: "too-short" })).toThrow();
  });

  it("defaults NODE_ENV to development", () => {
    expect(parseEnv({}).nodeEnv).toBe("development");
    expect(parseEnv({}).isProduction).toBe(false);
  });

  it("rejects unknown NODE_ENV values", () => {
    expect(() => parseEnv({ NODE_ENV: "staging" })).toThrow();
  });

  it("flags production mode", () => {
    const env = parseEnv({ NODE_ENV: "production" });

    expect(env.isProduction).toBe(true);
  });
});

describe("warnIfFallbackSecretInProduction", () => {
  it("warns once when production runs on the fallback secret, stays silent otherwise", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    warnIfFallbackSecretInProduction(parseEnv({ NODE_ENV: "production" }));
    expect(spy).toHaveBeenCalledOnce();
    spy.mockClear();
    warnIfFallbackSecretInProduction(
      parseEnv({ NODE_ENV: "production", AUTH_SECRET: "x".repeat(32) }),
    );
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});
