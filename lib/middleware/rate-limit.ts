import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const hasRedis = !!(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);

// Only initialize Redis if credentials are configured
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
        limiter: Ratelimit.slidingWindow(limit, window as any),
        analytics: true,
        prefix,
      })
    : null;

// Create rate limiter instances for different endpoints
export const rateLimiters = {
  auth: makeLimiter(10, '1 m', 'ratelimit:auth:'),
  api: makeLimiter(100, '1 m', 'ratelimit:api:'),
  search: makeLimiter(30, '1 m', 'ratelimit:search:'),
  upload: makeLimiter(5, '1 m', 'ratelimit:upload:'),
};

export async function checkRateLimit(
  identifier: string,
  limiter: Ratelimit | null
): Promise<{ success: boolean; remaining: number; reset: number }> {
  // No Redis configured — fail open (allow all requests)
  if (!limiter) {
    return { success: true, remaining: 100, reset: Date.now() + 60000 };
  }
  try {
    const result = await limiter.limit(identifier);
    return {
      success: result.success,
      remaining: result.remaining,
      reset: result.reset,
    };
  } catch (error) {
    console.error('Rate limit check failed:', error);
    // Fail open if rate limiting service is unavailable
    return { success: true, remaining: 100, reset: Date.now() + 60000 };
  }
}
