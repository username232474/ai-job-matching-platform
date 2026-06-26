/**
 * Database client — uses node-postgres (pg) with a connection pool.
 * pg uses native TCP sockets (not fetch/undici), so it works reliably
 * in environments where Node's built-in fetch is broken.
 */
import { Pool } from 'pg';

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 800;

let _pool: Pool | null = null;

function getPool(): Pool {
  if (_pool) return _pool;
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is not set. Check your environment variables.');
  }
  _pool = new Pool({
    connectionString: url,
    ssl: { rejectUnauthorized: false },
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  });
  return _pool;
}

function isTransientDbError(err: unknown): boolean {
  const msg = String(err instanceof Error ? err.message : err).toLowerCase();
  return (
    msg.includes('fetch failed') ||
    msg.includes('connect timeout') ||
    msg.includes('econnreset') ||
    msg.includes('etimedout') ||
    msg.includes('connection terminated') ||
    msg.includes('connection refused')
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

type QueryResult = Record<string, unknown>[];

/**
 * Tagged-template SQL function compatible with the existing `sql\`...\`` syntax.
 * Returns an array of row objects, same shape as the Neon driver.
 */
export function sql(
  strings: TemplateStringsArray,
  ...values: unknown[]
): Promise<QueryResult> & { catch: <T>(fn: (e: unknown) => T) => Promise<QueryResult | T> } {
  const promise = runQuery(strings, values);
  return Object.assign(promise, {
    catch: <T>(fn: (e: unknown) => T) => promise.catch(fn),
  }) as Promise<QueryResult> & { catch: <T>(fn: (e: unknown) => T) => Promise<QueryResult | T> };
}

async function runQuery(
  strings: TemplateStringsArray,
  values: unknown[]
): Promise<QueryResult> {
  // Build parameterized query from tagged template
  let text = '';
  const params: unknown[] = [];
  strings.forEach((str, i) => {
    text += str;
    if (i < values.length) {
      params.push(values[i]);
      text += `$${params.length}`;
    }
  });

  let lastError: unknown;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    const client = await getPool().connect();
    try {
      const result = await client.query(text, params as unknown[]);
      return result.rows as QueryResult;
    } catch (err) {
      lastError = err;
      if (!isTransientDbError(err) || attempt === MAX_RETRIES) throw err;
      await sleep(RETRY_DELAY_MS * attempt);
    } finally {
      client.release();
    }
  }
  throw lastError;
}

export function isDatabaseReachableError(err: unknown): boolean {
  return isTransientDbError(err);
}

// Keep getDb as a no-op shim for any code that imports it directly
export function getDb() {
  return { query: (text: string, params?: unknown[]) => getPool().query(text, params as unknown[]) };
}
