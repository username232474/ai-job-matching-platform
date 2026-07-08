import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRateLimiter } from '../../../backend/lib/middleware/memory-rate-limiter';

describe('MemoryRateLimiter', () => {
  let limiter: MemoryRateLimiter;

  beforeEach(() => {
    // Use a very long cleanup interval so the timer doesn't interfere with tests.
    limiter = new MemoryRateLimiter(10_000_000);
  });

  afterEach(() => {
    limiter.destroy();
    vi.useRealTimers();
  });

  describe('check()', () => {
    it('allows requests up to the maximum', () => {
      for (let i = 0; i < 5; i++) {
        expect(limiter.check('user-1', 5, 60_000)).toBe(true);
      }
    });

    it('blocks the request that exceeds maxRequests', () => {
      for (let i = 0; i < 5; i++) {
        limiter.check('user-1', 5, 60_000);
      }
      expect(limiter.check('user-1', 5, 60_000)).toBe(false);
    });

    it('tracks different identifiers independently', () => {
      for (let i = 0; i < 5; i++) {
        limiter.check('user-a', 5, 60_000);
      }
      // user-a is exhausted, but user-b should still be allowed
      expect(limiter.check('user-a', 5, 60_000)).toBe(false);
      expect(limiter.check('user-b', 5, 60_000)).toBe(true);
    });

    it('resets counts after the window expires', () => {
      vi.useFakeTimers();
      const now = Date.now();
      vi.setSystemTime(now);

      for (let i = 0; i < 5; i++) {
        limiter.check('user-1', 5, 60_000);
      }
      expect(limiter.check('user-1', 5, 60_000)).toBe(false);

      // Advance time past the window
      vi.setSystemTime(now + 60_001);

      expect(limiter.check('user-1', 5, 60_000)).toBe(true);
    });

    it('uses a sliding window (not a fixed window)', () => {
      vi.useFakeTimers();
      const start = 1_000_000;
      vi.setSystemTime(start);

      // Use up 4 of 5 slots
      for (let i = 0; i < 4; i++) {
        limiter.check('user-1', 5, 60_000);
      }

      // Move forward 59 seconds — original requests are still in-window
      vi.setSystemTime(start + 59_000);
      expect(limiter.check('user-1', 5, 60_000)).toBe(true);  // 5th slot used
      expect(limiter.check('user-1', 5, 60_000)).toBe(false); // 6th → blocked

      // Move forward past the 60-second window for the very first batch
      vi.setSystemTime(start + 61_000);
      // The 4 original requests have expired, only the one at +59s remains
      expect(limiter.check('user-1', 5, 60_000)).toBe(true);
    });

    it('allows a single request with maxRequests=1', () => {
      expect(limiter.check('strict-user', 1, 5_000)).toBe(true);
      expect(limiter.check('strict-user', 1, 5_000)).toBe(false);
    });
  });

  describe('destroy()', () => {
    it('can be called multiple times without error', () => {
      expect(() => {
        limiter.destroy();
        limiter.destroy();
      }).not.toThrow();
    });
  });
});
