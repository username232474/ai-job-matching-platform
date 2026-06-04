import { neon } from '@neondatabase/serverless';
import { newId } from '@backend/lib/db/ids';

const sql = neon(process.env.DATABASE_URL!);

export interface SearchEventParams {
  userId?: string | null;
  query: string;
  filters?: Record<string, unknown>;
  resultCount: number;
  page: number;
}

/**
 * Log a search event to the search_events table for analytics.
 * Failures are swallowed so they never break the search response.
 */
export async function logSearchEvent(params: SearchEventParams): Promise<void> {
  try {
    const id = newId('se');
    const filtersJson = params.filters ? JSON.stringify(params.filters) : null;
    await sql`
      INSERT INTO search_events (id, "userId", query, filters, "resultCount", page, "createdAt")
      VALUES (
        ${id},
        ${params.userId ?? null},
        ${params.query},
        ${filtersJson},
        ${params.resultCount},
        ${params.page},
        NOW()
      )
    `;
  } catch (err) {
    console.warn('Failed to log search event:', err);
  }
}

export interface SearchEventRow {
  id: string;
  userId: string | null;
  query: string;
  filters: string | null;
  resultCount: number;
  page: number;
  createdAt: string;
}

/**
 * Fetch recent search events for the analytics dashboard.
 */
export async function getRecentSearchEvents(limit = 50): Promise<SearchEventRow[]> {
  const rows = await sql`
    SELECT id, "userId", query, filters, "resultCount", page, "createdAt"
    FROM search_events
    ORDER BY "createdAt" DESC
    LIMIT ${limit}
  `;
  return rows.map((r) => ({
    id: String(r.id),
    userId: r.userId ? String(r.userId) : null,
    query: String(r.query),
    filters: r.filters ? String(r.filters) : null,
    resultCount: Number(r.resultCount),
    page: Number(r.page),
    createdAt: String(r.createdAt),
  }));
}
