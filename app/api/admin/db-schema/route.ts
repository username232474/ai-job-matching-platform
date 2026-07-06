export const runtime = 'nodejs';

import { sql } from '@backend/lib/db/client';
import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@backend/lib/auth/get-user';

/**
 * GET /api/admin/db-schema
 * Returns a summary of all tables, columns, and row counts.
 * Admin only — used by the admin AI monitoring dashboard.
 */
export async function GET() {
  try {
    const user = requireRole(await getCurrentUser(), ['admin']);
    if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    // Get all user-defined tables
    const tables = await sql`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_type = 'BASE TABLE'
      ORDER BY table_name
    `;

    const schema = await Promise.all(
      tables.map(async t => {
        const tableName = String(t.table_name);

        const columns = await sql`
          SELECT column_name, data_type, is_nullable, column_default
          FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = ${tableName}
          ORDER BY ordinal_position
        `;

        // Row count — use reltuples for fast approximate count on large tables
        const countRows = await sql`
          SELECT reltuples::bigint AS estimate
          FROM pg_class
          WHERE relname = ${tableName}
        `;
        const rowCount = Number(countRows[0]?.estimate ?? 0);

        return {
          table: tableName,
          rowCount,
          columns: columns.map(c => ({
            name: String(c.column_name),
            type: String(c.data_type),
            nullable: c.is_nullable === 'YES',
            default: c.column_default ?? null,
          })),
        };
      })
    );

    return NextResponse.json({ schema, tableCount: schema.length });
  } catch (error) {
    console.error('GET /api/admin/db-schema error:', error);
    return NextResponse.json({ error: 'Failed to fetch schema' }, { status: 500 });
  }
}
