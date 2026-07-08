import { describe, expect, it } from "vitest";
import { createRateLimiter } from "./rateLimit";

function clockAt(startMs: number) {
  let now = startMs;
  return {
    now: () => now,
    advance: (ms: number) => {
      now += ms;
    },
  };
}

describe("createRateLimiter (token bucket)", () => {
  it("allows a burst up to capacity then denies with Retry-After", () => {
    const clock = clockAt(0);
    const limiter = createRateLimiter({ capacity: 10, refillPerMinute: 10, now: clock.now });

    for (let i = 0; i < 10; i++) {
      expect(limiter.check("session-1").allowed).toBe(true);
    }
    const denied = limiter.check("session-1");
    expect(denied.allowed).toBe(false);
    expect(denied.retryAfterSeconds).toBeGreaterThan(0);
    expect(denied.retryAfterSeconds).toBeLessThanOrEqual(60);
  });

  it("refills tokens over time", () => {
    const clock = clockAt(0);
    const limiter = createRateLimiter({ capacity: 10, refillPerMinute: 10, now: clock.now });

    for (let i = 0; i < 10; i++) limiter.check("s");
    expect(limiter.check("s").allowed).toBe(false);

    clock.advance(6_001); // one token refilled (10/min → 1 per 6s)
    expect(limiter.check("s").allowed).toBe(true);
    expect(limiter.check("s").allowed).toBe(false);
  });

  it("tracks keys independently", () => {
    const clock = clockAt(0);
    const limiter = createRateLimiter({ capacity: 2, refillPerMinute: 2, now: clock.now });

    limiter.check("a");
    limiter.check("a");
    expect(limiter.check("a").allowed).toBe(false);
    expect(limiter.check("b").allowed).toBe(true);
  });

  it("never exceeds capacity after a long idle period", () => {
    const clock = clockAt(0);
    const limiter = createRateLimiter({ capacity: 5, refillPerMinute: 5, now: clock.now });

    clock.advance(3_600_000);
    for (let i = 0; i < 5; i++) {
      expect(limiter.check("s").allowed).toBe(true);
    }
    expect(limiter.check("s").allowed).toBe(false);
  });
});

describe("process-wide limiter singletons", () => {
  it("hand back the same instance per scope, and distinct instances across scopes", async () => {
    const { getAiRateLimiter, getLoginRateLimiter, getAccountLoginRateLimiter } = await import(
      "./rateLimit"
    );
    expect(getAiRateLimiter()).toBe(getAiRateLimiter());
    expect(getLoginRateLimiter()).toBe(getLoginRateLimiter());
    expect(getAccountLoginRateLimiter()).toBe(getAccountLoginRateLimiter());
    expect(getLoginRateLimiter()).not.toBe(getAccountLoginRateLimiter());
    // The account bucket is the looser dimension (10/min vs 5/min).
    const account = getAccountLoginRateLimiter();
    let allowed = 0;
    for (let i = 0; i < 12; i++) {
      if (account.check("singleton-probe@example.com").allowed) allowed += 1;
    }
    expect(allowed).toBe(10);
  });
});
