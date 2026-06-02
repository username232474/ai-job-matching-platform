/**
 * Redis connection config for BullMQ.
 * Uses plain object config — BullMQ manages its own ioredis instance.
 * For direct Redis operations (cache), use a simple in-memory fallback
 * when Redis is not configured.
 */

export function getRedisConnectionConfig() {
  const url = process.env.REDIS_URL || 'redis://localhost:6379';
  try {
    const parsed = new URL(url);
    return {
      host: parsed.hostname,
      port: Number(parsed.port) || 6379,
      password: parsed.password || undefined,
      tls: url.startsWith('rediss://') ? {} : undefined,
      maxRetriesPerRequest: null as null,
    };
  } catch {
    return {
      host: 'localhost',
      port: 6379,
      maxRetriesPerRequest: null as null,
    };
  }
}

// Simple in-memory cache fallback when Redis is not available
const memoryCache = new Map<string, { value: string; expiresAt: number }>();

export const inMemoryRedis = {
  async get(key: string): Promise<string | null> {
    const entry = memoryCache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      memoryCache.delete(key);
      return null;
    }
    return entry.value;
  },
  async setex(key: string, ttl: number, value: string): Promise<void> {
    memoryCache.set(key, { value, expiresAt: Date.now() + ttl * 1000 });
  },
  async del(...keys: string[]): Promise<void> {
    keys.forEach((k) => memoryCache.delete(k));
  },
  async keys(pattern: string): Promise<string[]> {
    const prefix = pattern.replace('*', '');
    return Array.from(memoryCache.keys()).filter((k) => k.startsWith(prefix));
  },
  async info(_section?: string): Promise<string> {
    return 'used_memory_human:N/A\r\n';
  },
};
