import { describe, expect, it } from "vitest";
import { createAiCache, makeCacheKey } from "./cache";

function clockAt(startMs: number) {
  let now = startMs;
  return {
    now: () => now,
    advance: (ms: number) => {
      now += ms;
    },
  };
}

describe("makeCacheKey", () => {
  it("normalizes whitespace and case, and includes locale + data version", () => {
    expect(makeCacheKey("  Where IS   gate C? ", "es", 42)).toBe(
      makeCacheKey("where is gate c?", "es", 42),
    );
    expect(makeCacheKey("q", "en", 1)).not.toBe(makeCacheKey("q", "fr", 1));
    expect(makeCacheKey("q", "en", 1)).not.toBe(makeCacheKey("q", "en", 2));
  });
});

describe("createAiCache", () => {
  it("round-trips values and counts hits and misses", () => {
    const clock = clockAt(0);
    const cache = createAiCache({ maxEntries: 100, ttlMs: 300_000, now: clock.now });

    expect(cache.get("k1")).toBeUndefined();
    cache.set("k1", "answer");
    expect(cache.get("k1")).toBe("answer");
    expect(cache.stats()).toMatchObject({ hits: 1, misses: 1, size: 1 });
  });

  it("expires entries after the TTL", () => {
    const clock = clockAt(0);
    const cache = createAiCache({ maxEntries: 100, ttlMs: 300_000, now: clock.now });

    cache.set("k1", "answer");
    clock.advance(300_001);
    expect(cache.get("k1")).toBeUndefined();
    expect(cache.stats().size).toBe(0);
  });

  it("evicts the least-recently-used entry at capacity", () => {
    const clock = clockAt(0);
    const cache = createAiCache({ maxEntries: 3, ttlMs: 300_000, now: clock.now });

    cache.set("a", "1");
    cache.set("b", "2");
    cache.set("c", "3");
    // Touch "a" so "b" becomes least recently used.
    expect(cache.get("a")).toBe("1");
    cache.set("d", "4");

    expect(cache.get("b")).toBeUndefined();
    expect(cache.get("a")).toBe("1");
    expect(cache.get("d")).toBe("4");
  });
});

describe("createAiCache — overwrite and shared instance", () => {
  it("overwrites an existing key without eviction", () => {
    const cache = createAiCache({ maxEntries: 2, ttlMs: 300_000, now: () => 0 });
    cache.set("a", "1");
    cache.set("b", "2");
    cache.set("a", "1-updated");
    expect(cache.get("a")).toBe("1-updated");
    expect(cache.get("b")).toBe("2");
  });

  it("getSharedAiCache returns one process-wide instance", async () => {
    const { getSharedAiCache } = await import("./cache");
    expect(getSharedAiCache()).toBe(getSharedAiCache());
  });
});
