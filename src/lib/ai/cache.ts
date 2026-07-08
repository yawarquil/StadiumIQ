/**
 * LRU response cache for AI answers.
 *
 * Keyed by normalized(query) + locale + telemetry dataVersion, so an answer
 * grounded in stale telemetry can never be served against fresh data. Size
 * and TTL follow the spec: 100 entries, 5 minutes. Clock is injectable for
 * tests; routes log hits/misses in dev.
 */

/** LRU capacity — bounds memory for repeated AI answers. */
export const AI_CACHE_MAX_ENTRIES = 100;
/** Entry lifetime — old answers expire so telemetry never goes stale. */
export const AI_CACHE_TTL_MS = 5 * 60 * 1000;

/** Construction options for an AI answer cache. */
export interface AiCacheOptions {
  readonly maxEntries: number;
  readonly ttlMs: number;
  readonly now?: () => number;
}

/** Hit/miss/eviction counters for observability. */
export interface AiCacheStats {
  readonly hits: number;
  readonly misses: number;
  readonly size: number;
}

/** LRU+TTL cache keyed by normalized query, locale and data version. */
export interface AiCache {
  get(key: string): string | undefined;
  set(key: string, value: string): void;
  stats(): AiCacheStats;
}

/** Normalize a query + scope into a cache key. */
export function makeCacheKey(query: string, locale: string, dataVersion: number): string {
  const normalized = query.trim().toLowerCase().replace(/\s+/g, " ");
  return `${locale}|${dataVersion}|${normalized}`;
}

/** Create an isolated LRU+TTL AI answer cache. */
export function createAiCache(options: AiCacheOptions): AiCache {
  const now = options.now ?? Date.now;
  const entries = new Map<string, { value: string; expiresAt: number }>();
  let hits = 0;
  let misses = 0;

  return {
    get(key) {
      const entry = entries.get(key);
      if (!entry) {
        misses += 1;
        return undefined;
      }
      if (entry.expiresAt <= now()) {
        entries.delete(key);
        misses += 1;
        return undefined;
      }
      // Bump recency: Map preserves insertion order, so re-insert.
      entries.delete(key);
      entries.set(key, entry);
      hits += 1;
      return entry.value;
    },

    set(key, value) {
      if (entries.has(key)) {
        entries.delete(key);
      } else if (entries.size >= options.maxEntries) {
        // Evict the least-recently-used entry (first in insertion order).
        const oldest = entries.keys().next();
        if (!oldest.done) entries.delete(oldest.value);
      }
      entries.set(key, { value, expiresAt: now() + options.ttlMs });
    },

    stats() {
      return { hits, misses, size: entries.size };
    },
  };
}

interface CacheGlobal {
  __stadiumiqAiCache?: AiCache;
}

/** Process-wide shared cache used by the AI routes. */
export function getSharedAiCache(): AiCache {
  const store = globalThis as CacheGlobal;
  store.__stadiumiqAiCache ??= createAiCache({
    maxEntries: AI_CACHE_MAX_ENTRIES,
    ttlMs: AI_CACHE_TTL_MS,
  });
  return store.__stadiumiqAiCache;
}
