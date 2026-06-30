export const runtime = 'nodejs';

import { sql } from '@backend/lib/db/client';
import { NextResponse } from 'next/server';

// Temporary diagnostic endpoint — remove after confirming column names
export async function GET() {
  try {
    const tables = ['users', 'refresh_tokens', 'email_verification_tokens', 'job_seeker_profiles', 'employer_profiles'];
    const result: Record<string, string[]> = {};
    for (const table of tables) {
      const rows = await sql`
        SELECT column_name FROM information_schema.columns
        WHERE table_name = ${table}
        ORDER BY ordinal_position
      `;
      result[table] = rows.map((r: any) => r.column_name);
    }
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
