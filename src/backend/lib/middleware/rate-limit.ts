import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';
import { memoryRateLimiter } from './memory-rate-limiter';

const hasRedis = !!(
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
);

const redis = hasRedis
  ? new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL!,
      token: process.env.UPSTASH_REDIS_REST_TOKEN!,
    })
  : null;

const makeLimiter = (limit: number, window: string, prefix: string) =>
  redis
    ? new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(limit, window as Parameters<typeof Ratelimit.slidingWindow>[1]),
        analytics: true,
        prefix,
      })
    : null;

export const rateLimiters = {
  auth: makeLimiter(10, '1 m', 'ratelimit:auth:'),
  api: makeLimiter(100, '1 m', 'ratelimit:api:'),
  search: makeLimiter(30, '1 m', 'ratelimit:search:'),
  upload: makeLimiter(5, '1 m', 'ratelimit:upload:'),
};

/**
 * Maps a Ratelimit prefix to the in-memory fallback limits so that the
 * memory limiter enforces the same thresholds as the Redis limiter would.
 */
const fallbackLimits: Record<string, { maxRequests: number; windowMs: number }> = {
  'ratelimit:auth:':   { maxRequests: 10,  windowMs: 60_000 },
  'ratelimit:api:':    { maxRequests: 100, windowMs: 60_000 },
  'ratelimit:search:': { maxRequests: 30,  windowMs: 60_000 },
  'ratelimit:upload:': { maxRequests: 5,   windowMs: 60_000 },
};

/**
 * Check whether `identifier` has exceeded the rate limit.
 *
 * When Redis is configured the Upstash `Ratelimit` is used for distributed
 * enforcement. When Redis is NOT configured an in-memory fallback is used so
 * that authentication endpoints are never left completely unprotected.
 *
 * @param identifier  Unique key to track (IP address, user ID, …).
 * @param limiter     The Ratelimit instance for this route, or `null` when
 *                    Redis is unavailable.
 * @param prefix      The prefix used when constructing the limiter — used to
 *                    look up the correct fallback limits.
 */
export async function checkRateLimit(
  identifier: string,
  limiter: Ratelimit | null,
  prefix?: string,
): Promise<{ success: boolean; remaining: number; reset: number }> {
  if (!limiter) {
    console.warn(
      'Rate limiter: Redis is not configured — using in-memory fallback. ' +
      'This protects single-instance deployments but is not suitable for ' +
      'horizontally-scaled environments without Redis.',
    );

    // Determine limits for this limiter type (fall back to conservative defaults).
    const limits: { maxRequests: number; windowMs: number } =
      (prefix ? fallbackLimits[prefix] : undefined) ?? { maxRequests: 10, windowMs: 60_000 };
    const allowed = memoryRateLimiter.check(identifier, limits.maxRequests, limits.windowMs);

    return {
      success: allowed,
      remaining: allowed ? limits.maxRequests - 1 : 0,
      reset: Date.now() + limits.windowMs,
    };
  }

  try {
    const result = await limiter.limit(identifier);
    return { success: result.success, remaining: result.remaining, reset: result.reset };
  } catch {
    // If the Redis call itself fails, fall back to the memory limiter rather
    // than silently allowing all requests through.
    console.warn('Rate limiter: Redis call failed — falling back to in-memory limiter.');
    const limits: { maxRequests: number; windowMs: number } =
      (prefix ? fallbackLimits[prefix] : undefined) ?? { maxRequests: 10, windowMs: 60_000 };
    const allowed = memoryRateLimiter.check(identifier, limits.maxRequests, limits.windowMs);
    return {
      success: allowed,
      remaining: allowed ? limits.maxRequests - 1 : 0,
      reset: Date.now() + limits.windowMs,
    };
  }
}
