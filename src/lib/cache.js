/**
 * Caching utility combining optional shared Upstash Redis REST cache (when configured),
 * Next.js `unstable_cache`, and a fast in-memory TTL cache fallback.
 *
 * NOTE: Without UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN, the in-memory Map
 * is per-instance (not shared across multiple serverless containers), while Next.js
 * `unstable_cache` handles Next.js Data Cache revalidation.
 */

const memoryCache = new Map();
const MAX_CACHE_ENTRIES = 200;

function getRedisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;
  return { url: url.replace(/\/$/, ''), token };
}

async function redisCommand(commandArgs) {
  const cfg = getRedisConfig();
  if (!cfg) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2000);
  try {
    const res = await fetch(cfg.url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(commandArgs),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.result ?? null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

let nextCacheModulePromise = null;
async function getNextCache() {
  if (!nextCacheModulePromise) {
    nextCacheModulePromise = import('next/cache').catch(() => null);
  }
  return nextCacheModulePromise;
}

function buildKey(keyParts, args) {
  return `${keyParts.join(':')}:${JSON.stringify(args)}`;
}

async function getNamespaceVersion(tags = []) {
  if (!getRedisConfig() || !tags || tags.length === 0) return '0';
  const versions = await Promise.all(
    tags.map((tag) => redisCommand(['GET', `km:cache:ver:${tag}`]))
  );
  return versions.map((v) => v || '0').join(':');
}

/**
 * Wraps an async function with optional shared Redis REST cache, Next.js unstable_cache,
 * and an in-memory TTL cache fallback.
 *
 * @param {Function} fn - Async function to cache (must return JSON-serializable data)
 * @param {string[]} keyParts - Cache key prefix parts
 * @param {Object} options
 * @param {number} [options.revalidate=300] - Revalidation window in seconds (default 5 minutes)
 * @param {string[]} [options.tags=[]] - Cache tags for invalidation
 */
export function createCachedQuery(fn, keyParts, { revalidate = 300, tags = [], shouldCache = null } = {}) {
  let nextCachedFn = null;
  const ttlMs = revalidate * 1000;

  return async function cachedWrapper(...args) {
    const memKey = buildKey(keyParts, args);
    const now = Date.now();
    const hit = memoryCache.get(memKey);
    if (hit && hit.expiresAt > now) {
      return hit.value;
    }

    const redisCfg = getRedisConfig();
    let redisKey = null;
    if (redisCfg) {
      const ver = await getNamespaceVersion(tags);
      redisKey = `km:cache:${ver}:${memKey}`;
      const cachedJson = await redisCommand(['GET', redisKey]);
      if (typeof cachedJson === 'string') {
        try {
          const parsed = JSON.parse(cachedJson);
          if (memoryCache.size >= MAX_CACHE_ENTRIES) {
            const oldestKey = memoryCache.keys().next().value;
            if (oldestKey !== undefined) memoryCache.delete(oldestKey);
          }
          memoryCache.set(memKey, { value: parsed, expiresAt: now + ttlMs });
          return parsed;
        } catch {
          // Ignore malformed cache payload and recompute
        }
      }
    }

    let result;
    try {
      const nextCache = await getNextCache();
      if (nextCache?.unstable_cache) {
        if (!nextCachedFn) {
          nextCachedFn = nextCache.unstable_cache(fn, keyParts, { revalidate, tags });
        }
        result = await nextCachedFn(...args);
      } else {
        result = await fn(...args);
      }
    } catch (err) {
      // Fallback to direct execution when Next.js incrementalCache is unavailable (e.g. CLI/tests)
      if (err?.message?.includes('incrementalCache') || err?.code === 'ERR_MODULE_NOT_FOUND') {
        result = await fn(...args);
      } else {
        throw err;
      }
    }

    if (!shouldCache || shouldCache(result)) {
      if (memoryCache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = memoryCache.keys().next().value;
        if (oldestKey !== undefined) memoryCache.delete(oldestKey);
      }
      memoryCache.set(memKey, { value: result, expiresAt: now + ttlMs });

      if (redisCfg && redisKey) {
        redisCommand(['SET', redisKey, JSON.stringify(result), 'EX', String(revalidate)]).catch(() => {});
      }
    }

    return result;
  };
}

/**
 * Clears in-memory cache entries matching a prefix, bumps shared Redis tag versions (if configured),
 * and revalidates Next.js cache tags.
 */
export async function invalidateCache(prefix = '', tags = []) {
  if (!prefix) {
    memoryCache.clear();
  } else {
    for (const key of memoryCache.keys()) {
      if (key.startsWith(prefix)) {
        memoryCache.delete(key);
      }
    }
  }

  if (getRedisConfig() && Array.isArray(tags) && tags.length > 0) {
    await Promise.all(
      tags.map((tag) => redisCommand(['INCR', `km:cache:ver:${tag}`]))
    ).catch(() => {});
  }

  try {
    const nextCache = await getNextCache();
    if (nextCache?.revalidateTag) {
      for (const tag of tags) {
        nextCache.revalidateTag(tag);
      }
    }
  } catch {
    // Ignore outside Next.js runtime
  }
}
