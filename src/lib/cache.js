/**
 * Caching utility combining Next.js `unstable_cache` (when running in Next.js runtime)
 * with a fast in-memory TTL cache (also works in standalone Node.js test scripts).
 */

const memoryCache = new Map();
const MAX_CACHE_ENTRIES = 200;

let nextCacheModulePromise = null;
async function getNextCache() {
    if (!process.env.NEXT_RUNTIME && !process.env.__NEXT_PROCESSED_ENV) {
        // Still attempt import inside Next.js server; Node ESM without bundler may fail cleanly
    }
    if (!nextCacheModulePromise) {
        nextCacheModulePromise = import('next/cache').catch(() => null);
    }
    return nextCacheModulePromise;
}

function buildKey(keyParts, args) {
    return `${keyParts.join(':')}:${JSON.stringify(args)}`;
}

/**
 * Wraps an async function with Next.js unstable_cache (5-10 min revalidate)
 * plus a fast in-memory TTL cache fallback.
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
        }

        return result;
    };
}

/**
 * Clears in-memory cache entries matching a prefix (and revalidates Next.js tags if available).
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

