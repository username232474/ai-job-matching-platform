/**
 * In-memory rate limiter used as a fallback when Redis is not configured.
 * Tracks request timestamps per identifier in a sliding window fashion.
 */
export class MemoryRateLimiter {
  private requests: Map<string, number[]> = new Map();
  private cleanupIntervalId: ReturnType<typeof setInterval> | null = null;

  constructor(cleanupIntervalMs = 60_000) {
    // Periodically remove stale entries to prevent unbounded memory growth.
    this.cleanupIntervalId = setInterval(() => {
      this.cleanup();
    }, cleanupIntervalMs);

    // Allow the Node.js process to exit even if the interval is still running.
    if (this.cleanupIntervalId?.unref) {
      this.cleanupIntervalId.unref();
    }
  }

  /**
   * Check whether the given identifier is within the allowed rate.
   *
   * @param identifier  A unique key (e.g. IP address or user ID) to track.
   * @param maxRequests Maximum number of requests allowed inside the window.
   * @param windowMs    Length of the sliding window in milliseconds.
   * @returns `true` when the request is allowed, `false` when it should be blocked.
   */
  check(identifier: string, maxRequests: number, windowMs: number): boolean {
    const now = Date.now();
    const windowStart = now - windowMs;

    // Retrieve existing timestamps and drop those that fall outside the window.
    const timestamps = this.requests.get(identifier) ?? [];
    const recentTimestamps = timestamps.filter((t) => t > windowStart);

    if (recentTimestamps.length >= maxRequests) {
      // Persist the pruned list (don't add the current timestamp — request blocked).
      this.requests.set(identifier, recentTimestamps);
      return false;
    }

    // Record this request and allow it.
    recentTimestamps.push(now);
    this.requests.set(identifier, recentTimestamps);
    return true;
  }

  /**
   * Remove identifiers whose entire timestamp history is older than 10 minutes.
   * Called automatically on the cleanup interval.
   */
  private cleanup(): void {
    const cutoff = Date.now() - 10 * 60_000;
    for (const [key, timestamps] of this.requests.entries()) {
      const hasRecent = timestamps.some((t) => t > cutoff);
      if (!hasRecent) {
        this.requests.delete(key);
      }
    }
  }

  /** Stop the background cleanup timer (useful in tests). */
  destroy(): void {
    if (this.cleanupIntervalId !== null) {
      clearInterval(this.cleanupIntervalId);
      this.cleanupIntervalId = null;
    }
  }
}

/** Singleton instance shared across the application. */
export const memoryRateLimiter = new MemoryRateLimiter();
