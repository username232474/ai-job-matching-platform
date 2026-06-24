import { neon } from '@neondatabase/serverless';
import { newId } from '@backend/lib/db/ids';

const sql = neon(process.env.DATABASE_URL!);

export interface SearchEvent {
  userId?: string | null;
  query: string;
  filters?: string;
  resultCount: number;
  page?: number;
}

export async function logSearchEvent(event: SearchEvent): Promise<void> {
  try {
    const id = newId('se');
    await sql`
      INSERT INTO search_events (id, "userId", query, filters, "resultCount", page, "createdAt")
      VALUES (
        ${id},
        ${event.userId ?? null},
        ${event.query},
        ${event.filters ?? null},
        ${event.resultCount},
        ${event.page ?? 1},
        NOW()
      )
    `;
  } catch (error) {
    // Non-fatal — don't block search on analytics failure
    console.warn('logSearchEvent failed:', error);
  }
}

export async function getRecentSearchEvents(limit = 100): Promise<unknown[]> {
  try {
    return await sql`
      SELECT id, "userId", query, filters, "resultCount", page, "createdAt"
      FROM search_events
      ORDER BY "createdAt" DESC
      LIMIT ${limit}
    `;
  } catch (error) {
    console.error('getRecentSearchEvents failed:', error);
    return [];
  }
}

export async function getSearchAnalytics(): Promise<{
  topQueries: Array<{ query: string; count: number }>;
  totalSearches: number;
  avgResultCount: number;
}> {
  try {
    const [topQueries, totals] = await Promise.all([
      sql`
        SELECT query, COUNT(*)::int AS count
        FROM search_events
        WHERE "createdAt" > NOW() - INTERVAL '30 days'
        GROUP BY query
        ORDER BY count DESC
        LIMIT 20
      `,
      sql`
        SELECT COUNT(*)::int AS total, AVG("resultCount") AS avg_results
        FROM search_events
        WHERE "createdAt" > NOW() - INTERVAL '30 days'
      `,
    ]);

    return {
      topQueries: topQueries.map((r) => ({
        query: String(r.query),
        count: Number(r.count),
      })),
      totalSearches: Number(totals[0]?.total ?? 0),
      avgResultCount: Math.round(Number(totals[0]?.avg_results ?? 0)),
    };
  } catch {
    return { topQueries: [], totalSearches: 0, avgResultCount: 0 };
  }
}
