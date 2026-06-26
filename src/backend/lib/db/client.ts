/**
 * Database client — uses node-postgres (pg) with a connection pool.
 * pg uses native TCP sockets (not fetch/undici), so it works reliably
 * in environments where Node's built-in fetch is broken.
 *
 * IPv4-first: we set dns.setDefaultResultOrder('ipv4first') so that
 * getaddrinfo returns IPv4 before IPv6. This prevents AggregateError
 * when IPv6 addresses are unreachable (ENETUNREACH).
 * The hostname is kept intact for TLS SNI certificate validation.
 */
import { Pool } from 'pg';
import dns from 'dns';

// Force IPv4-first DNS resolution globally — prevents ENETUNREACH on IPv6
// addresses returned by getaddrinfo for Neon's pooler hostname.
dns.setDefaultResultOrder('ipv4first');

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 800;

let _pool: Pool | null = null;

function getPool(): Pool {
  if (_pool) return _pool;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set. Check your environment variables.');
  _pool = new Pool({
    connectionString: url,
    ssl: { rejectUnauthorized: false },
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 15000,
  });
  return _pool;
}

function isTransientDbError(err: unknown): boolean {
  // AggregateError (Node DNS multi-IP timeout) has empty .message — check .code instead
  if (err && typeof err === 'object' && 'code' in err) {
    const code = String((err as { code: unknown }).code).toUpperCase();
    if (code === 'ETIMEDOUT' || code === 'ECONNRESET' || code === 'ECONNREFUSED') return true;
  }
  // Safely convert to string — avoid calling String() on AggregateError which can recurse
  let msg = '';
  try {
    msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  } catch {
    return false;
  }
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
 * Returns a plain Promise of row objects — same shape as the Neon driver.
 */
export function sql(
  strings: TemplateStringsArray,
  ...values: unknown[]
): Promise<QueryResult> {
  return runQuery(strings, values);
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
