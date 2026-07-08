import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { checkRateLimit } from '../../backend/lib/middleware/rate-limit';

describe('Rate Limiter Fallback Integration', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    // Simulate Redis not configured
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
  });

  afterEach(() => {
    // Restore original environment
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  it('uses in-memory limiter when Redis is not configured', async () => {
    const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    // First request should succeed
    const result1 = await checkRateLimit('test-ip', null, 'ratelimit:auth:');
    expect(result1.success).toBe(true);
    expect(consoleSpy).toHaveBeenCalledWith(
      expect.stringContaining('using in-memory fallback')
    );

    consoleSpy.mockRestore();
  });

  it('enforces rate limits with the in-memory fallback', async () => {
    const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    // Auth limiter allows 10 requests per minute
    for (let i = 0; i < 10; i++) {
      const result = await checkRateLimit('test-ip-2', null, 'ratelimit:auth:');
      expect(result.success).toBe(true);
    }

    // 11th request should be blocked
    const blocked = await checkRateLimit('test-ip-2', null, 'ratelimit:auth:');
    expect(blocked.success).toBe(false);
    expect(blocked.remaining).toBe(0);

    consoleSpy.mockRestore();
  });

  it('uses conservative defaults when prefix is not recognized', async () => {
    const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    // Unknown prefix → default to 10 requests per 60s
    for (let i = 0; i < 10; i++) {
      const result = await checkRateLimit('test-ip-3', null, 'ratelimit:unknown:');
      expect(result.success).toBe(true);
    }

    const blocked = await checkRateLimit('test-ip-3', null, 'ratelimit:unknown:');
    expect(blocked.success).toBe(false);

    consoleSpy.mockRestore();
  });
});
