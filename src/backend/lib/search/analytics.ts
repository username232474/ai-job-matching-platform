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

export async function logSearchEvent(params: SearchEventParams): Promise<void> {
  try {
    const id = newId('se');
    await sql`
      INSERT INTO search_events (id, user_id, query, filters, result_count, page, created_at)
      VALUES (
        ${id},
        ${params.userId ? parseInt(params.userId, 10) : null},
        ${params.query},
        ${params.filters ? JSON.stringify(params.filters) : null},
        ${params.resultCount},
        ${params.page},
        NOW()
      )
    `;
  } catch (err) {
    console.warn('Failed to log search event:', err);
  }
}

export async function getRecentSearchEvents(limit = 50) {
  try {
    return await sql`
      SELECT id, user_id, query, filters, result_count, page, created_at
      FROM search_events
      ORDER BY created_at DESC
      LIMIT ${limit}
    `;
  } catch {
    return [];
  }
}
