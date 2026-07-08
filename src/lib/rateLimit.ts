/**
 * Token-bucket rate limiter (in-memory, per key).
 *
 * Used for /api/ai/* (10 requests/min per session) and the login route
 * (5 attempts/min per IP). Clock is injectable for deterministic tests.
 * Production note (SECURITY.md): swap the in-memory store for Redis when
 * running multiple instances.
 */

/** Token-bucket configuration: burst capacity and refill rate. */
export interface RateLimiterOptions {
  /** Bucket size — the largest allowed burst. */
  readonly capacity: number;
  /** Tokens restored per minute. */
  readonly refillPerMinute: number;
  readonly now?: () => number;
}

/** Outcome of one rate-limit check: allowed plus retry hint. */
export interface RateCheck {
  readonly allowed: boolean;
  /** Seconds to wait before the next request would succeed (0 when allowed). */
  readonly retryAfterSeconds: number;
  readonly remaining: number;
}

/** A keyed token-bucket limiter. */
export interface RateLimiter {
  check(key: string): RateCheck;
}

/** Build an in-memory token-bucket limiter (clock injectable for tests). */
export function createRateLimiter(options: RateLimiterOptions): RateLimiter {
  const now = options.now ?? Date.now;
  const buckets = new Map<string, { tokens: number; lastRefillMs: number }>();

  return {
    check(key) {
      const timestamp = now();
      const bucket = buckets.get(key) ?? {
        tokens: options.capacity,
        lastRefillMs: timestamp,
      };

      const elapsedMs = Math.max(0, timestamp - bucket.lastRefillMs);
      const refilled = (elapsedMs / 60_000) * options.refillPerMinute;
      bucket.tokens = Math.min(options.capacity, bucket.tokens + refilled);
      bucket.lastRefillMs = timestamp;

      if (bucket.tokens >= 1) {
        bucket.tokens -= 1;
        buckets.set(key, bucket);
        return { allowed: true, retryAfterSeconds: 0, remaining: Math.floor(bucket.tokens) };
      }

      buckets.set(key, bucket);
      const deficit = 1 - bucket.tokens;
      const retryAfterSeconds = Math.ceil((deficit / options.refillPerMinute) * 60);
      return { allowed: false, retryAfterSeconds, remaining: 0 };
    },
  };
}

/** Spec limits for the AI endpoints: 10 requests/min per session. */
export const AI_RATE_LIMIT: Omit<RateLimiterOptions, "now"> = {
  capacity: 10,
  refillPerMinute: 10,
};

/** Spec limits for login: 5 attempts/min per IP. */
export const LOGIN_RATE_LIMIT: Omit<RateLimiterOptions, "now"> = {
  capacity: 5,
  refillPerMinute: 5,
};

/**
 * Per-account login ceiling — the second throttle dimension. Looser than the
 * IP limit (a shared stadium Wi-Fi NAT can legitimately produce several staff
 * logins per minute) but still far below any useful password-guessing rate.
 */
export const ACCOUNT_LOGIN_RATE_LIMIT: Omit<RateLimiterOptions, "now"> = {
  capacity: 10,
  refillPerMinute: 10,
};

interface LimiterGlobal {
  __stadiumiqAiLimiter?: RateLimiter;
  __stadiumiqLoginLimiter?: RateLimiter;
  __stadiumiqAccountLoginLimiter?: RateLimiter;
}

/** Process-wide limiter for /api/ai/*. */
export function getAiRateLimiter(): RateLimiter {
  const store = globalThis as LimiterGlobal;
  store.__stadiumiqAiLimiter ??= createRateLimiter(AI_RATE_LIMIT);
  return store.__stadiumiqAiLimiter;
}

/** Process-wide limiter for the login endpoint. */
export function getLoginRateLimiter(): RateLimiter {
  const store = globalThis as LimiterGlobal;
  store.__stadiumiqLoginLimiter ??= createRateLimiter(LOGIN_RATE_LIMIT);
  return store.__stadiumiqLoginLimiter;
}

/** Process-wide per-account login limiter (keyed by normalized email). */
export function getAccountLoginRateLimiter(): RateLimiter {
  const store = globalThis as LimiterGlobal;
  store.__stadiumiqAccountLoginLimiter ??= createRateLimiter(ACCOUNT_LOGIN_RATE_LIMIT);
  return store.__stadiumiqAccountLoginLimiter;
}
