import connectDB from './db.js';
import RateLimit from '../models/RateLimit.js';

const memoryStore = new Map();
const MAX_MEMORY_ENTRIES = 1000;

export function getClientIp(request) {
  if (!request || typeof request.headers?.get !== 'function') {
    return 'unknown';
  }
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const firstIp = forwarded.split(',')[0]?.trim();
    if (firstIp) return firstIp;
  }
  const realIp = request.headers.get('x-real-ip');
  if (realIp && realIp.trim()) return realIp.trim();
  return 'unknown';
}

function checkMemoryRateLimit(windowKey, limit, resetAt) {
  const now = Date.now();
  const entry = memoryStore.get(windowKey);
  let count = 1;
  if (entry && entry.resetAt > now) {
    count = entry.count + 1;
  }
  if (memoryStore.size >= MAX_MEMORY_ENTRIES) {
    const oldestKey = memoryStore.keys().next().value;
    if (oldestKey !== undefined) memoryStore.delete(oldestKey);
  }
  memoryStore.set(windowKey, { count, resetAt });
  return count;
}

/**
 * Shared MongoDB-backed fixed-window rate limiter for serverless Next.js routes,
 * with an in-memory fallback if MongoDB is temporarily unavailable.
 */
export async function checkRateLimit({
  request,
  keyPrefix,
  limit = 10,
  windowMs = 15 * 60 * 1000,
  userId = null,
}) {
  const now = Date.now();
  const windowStart = Math.floor(now / windowMs) * windowMs;
  const resetAt = windowStart + windowMs;
  const retryAfterSeconds = Math.max(1, Math.ceil((resetAt - now) / 1000));

  const identifier = userId ? `user:${userId}` : `ip:${getClientIp(request)}`;
  const windowKey = `${keyPrefix}:${identifier}:${windowStart}`;

  let currentCount = 0;
  let storeType = 'mongodb';

  try {
    await connectDB();
    const doc = await RateLimit.findOneAndUpdate(
      { key: windowKey },
      {
        $inc: { count: 1 },
        $setOnInsert: { expiresAt: new Date(resetAt + 60 * 1000) },
      },
      { upsert: true, new: true }
    ).lean();
    currentCount = doc?.count || 1;
  } catch (err) {
    storeType = 'memory-fallback';
    console.warn(`RateLimit DB fallback for ${keyPrefix}:`, err?.message);
    currentCount = checkMemoryRateLimit(windowKey, limit, resetAt);
  }

  const allowed = currentCount <= limit;
  const remaining = Math.max(0, limit - currentCount);

  const headers = {
    'X-RateLimit-Limit': String(limit),
    'X-RateLimit-Remaining': String(remaining),
    'X-RateLimit-Reset': String(Math.ceil(resetAt / 1000)),
    ...(allowed ? {} : { 'Retry-After': String(retryAfterSeconds) }),
  };

  return {
    allowed,
    limit,
    remaining,
    currentCount,
    retryAfterSeconds,
    storeType,
    headers,
  };
}

export function rateLimitExceededResponse(rateResult) {
  return Response.json(
    {
      error: 'Too many requests. Please wait a moment before trying again.',
      retryAfterSeconds: rateResult.retryAfterSeconds,
    },
    {
      status: 429,
      headers: rateResult.headers,
    }
  );
}
