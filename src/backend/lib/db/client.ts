import { neon, type NeonQueryFunction } from '@neondatabase/serverless';

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 800;

function isTransientDbError(err: unknown): boolean {
  const msg = String(err instanceof Error ? err.message : err).toLowerCase();
  const code =
    (err as { sourceError?: { cause?: { code?: string } } })?.sourceError?.cause?.code ??
    (err as { code?: string })?.code ??
    '';
  return (
    msg.includes('fetch failed') ||
    msg.includes('connect timeout') ||
    msg.includes('econnreset') ||
    msg.includes('etimedout') ||
    code === 'ETIMEDOUT' ||
    code === 'UND_ERR_CONNECT_TIMEOUT' ||
    code === 'EAI_AGAIN'
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Returns a Neon SQL client, creating it on first call.
 */
export function getDb(): NeonQueryFunction<false, false> {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is not set. Check your environment variables.');
  }
  return neon(url, {
    connectionTimeoutMillis: 45000,
  });
}

async function runQuery(
  strings: TemplateStringsArray,
  values: unknown[]
): Promise<unknown[]> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      return (await getDb()(strings, ...values)) as unknown[];
    } catch (err) {
      lastError = err;
      if (!isTransientDbError(err) || attempt === MAX_RETRIES) throw err;
      await sleep(RETRY_DELAY_MS * attempt);
    }
  }
  throw lastError;
}

/** Tagged-template SQL with automatic retry on transient Neon/network errors. */
export function sql(
  strings: TemplateStringsArray,
  ...values: unknown[]
): ReturnType<NeonQueryFunction<false, false>> {
  return runQuery(strings, values) as ReturnType<NeonQueryFunction<false, false>>;
}

export function isDatabaseReachableError(err: unknown): boolean {
  return isTransientDbError(err);
}
