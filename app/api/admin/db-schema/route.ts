export const runtime = 'nodejs';
import { sql } from '@backend/lib/db/client';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const tables = ['work_experiences', 'skills', 'job_seeker_skills', 'user_skills', 'job_seeker_profiles'];
    const result: Record<string, string[]> = {};
    for (const table of tables) {
      try {
        const rows = await sql`SELECT column_name FROM information_schema.columns WHERE table_name = ${table} ORDER BY ordinal_position`;
        result[table] = rows.map((r: any) => r.column_name);
      } catch {
        result[table] = ['TABLE_NOT_FOUND'];
      }
    }
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
