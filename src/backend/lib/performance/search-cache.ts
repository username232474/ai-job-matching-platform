/**
 * Search Cache — uses in-memory fallback when Redis is not configured.
 */
import { inMemoryRedis } from '@backend/lib/queues/redis';

export interface CacheConfig {
  ttl: number;
  prefix: string;
}

export class SearchCache {
  private defaultTTL: number;
  private prefix: string;

  constructor(config?: Partial<CacheConfig>) {
    this.defaultTTL = config?.ttl ?? 300;
    this.prefix = config?.prefix ?? 'search:';
  }

  private generateKey(query: string, filters: Record<string, unknown> = {}): string {
    const raw = query + JSON.stringify(filters);
    return `${this.prefix}${Buffer.from(raw).toString('base64')}`;
  }

  async get(query: string, filters: Record<string, unknown> = {}): Promise<unknown | null> {
    try {
      const cached = await inMemoryRedis.get(this.generateKey(query, filters));
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  }

  async set(query: string, results: unknown, filters: Record<string, unknown> = {}): Promise<void> {
    try {
      await inMemoryRedis.setex(
        this.generateKey(query, filters),
        this.defaultTTL,
        JSON.stringify(results)
      );
    } catch {
      // Cache failures are non-fatal
    }
  }

  async invalidate(query: string, filters: Record<string, unknown> = {}): Promise<void> {
    try {
      await inMemoryRedis.del(this.generateKey(query, filters));
    } catch {
      // ignore
    }
  }

  async invalidateAll(): Promise<void> {
    try {
      const keys = await inMemoryRedis.keys(`${this.prefix}*`);
      if (keys.length > 0) await inMemoryRedis.del(...keys);
    } catch {
      // ignore
    }
  }

  async getStats(): Promise<{ keys: number; memoryUsage: string }> {
    try {
      const keys = await inMemoryRedis.keys(`${this.prefix}*`);
      const info = await inMemoryRedis.info('memory');
      const memoryUsage = info.match(/used_memory_human:([^\r\n]+)/)?.[1] ?? 'N/A';
      return { keys: keys.length, memoryUsage };
    } catch {
      return { keys: 0, memoryUsage: 'N/A' };
    }
  }
}

export const searchCache = new SearchCache();
export const recommendationCache = new SearchCache({ prefix: 'recommendation:', ttl: 600 });
