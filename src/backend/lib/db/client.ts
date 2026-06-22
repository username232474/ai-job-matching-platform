import { neon, type NeonQueryFunction } from '@neondatabase/serverless';

/**
 * Returns a Neon SQL client, creating it on first call.
 * DATABASE_URL is read at call time — never at module load time —
 * so this is safe during Next.js cold starts and Turbopack builds.
 */
export function getDb(): NeonQueryFunction<false, false> {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is not set. Check your environment variables.');
  }
  // neon() is idempotent for the same URL — safe to call on every request
  return neon(url, {
    fetchConnectionCache: true,
    connectionTimeoutMillis: 45000,
  });
}

/**
 * Tagged-template sql helper. Usage: sql`SELECT 1`
 * Works as a direct function call — no Proxy, no module-level init.
 * Turbopack and webpack both handle this correctly.
 */
export function sql(
  strings: TemplateStringsArray,
  ...values: unknown[]
): ReturnType<NeonQueryFunction<false, false>> {
  return getDb()(strings, ...values);
}
