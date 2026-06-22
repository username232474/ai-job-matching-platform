import { neon, type NeonQueryFunction } from '@neondatabase/serverless';

/**
 * Lazy Neon client — initialized on first use, not at module load time.
 * This prevents "TypeError: fetch failed" on cold starts where env vars
 * may not yet be injected (especially in Edge/serverless environments).
 */
let _sql: NeonQueryFunction<false, false> | null = null;

export function getDb(): NeonQueryFunction<false, false> {
  if (!_sql) {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error('DATABASE_URL is not set. Check your environment variables.');
    }
    _sql = neon(url, {
      fetchConnectionCache: true,
      connectionTimeoutMillis: 45000,
    });
  }
  return _sql;
}

/**
 * Direct sql tag — kept for backward compatibility with files that import
 * `sql` directly. Uses the lazy getter internally.
 */
export const sql = new Proxy({} as NeonQueryFunction<false, false>, {
  get(_target, prop) {
    const db = getDb();
    const val = (db as any)[prop];
    return typeof val === 'function' ? val.bind(db) : val;
  },
  apply(_target, _thisArg, args) {
    return (getDb() as any)(...args);
  },
});
