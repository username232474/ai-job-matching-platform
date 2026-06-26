/**
 * Re-exports from the pg-based client.
 * The Neon serverless driver used fetch/undici internally and was unreliable
 * in local dev (TypeError: fetch failed). The pg client uses TCP sockets.
 */
export { sql } from '@backend/lib/db/client';
