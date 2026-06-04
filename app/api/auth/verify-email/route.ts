export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@backend/lib/auth/get-user';

const sql = neon(process.env.DATABASE_URL!);

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const rows = await sql`
      SELECT "emailVerified" FROM users WHERE id = ${user.id}
    `;

    if (rows.length === 0) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json({
      verified: !!rows[0].emailVerified,
    });
  } catch (error) {
    console.error('Verify email GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch verification status' }, { status: 500 });
  }
}

export async function POST() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await sql`
      UPDATE users 
      SET "emailVerified" = true, "updatedAt" = NOW()
      WHERE id = ${user.id}
    `;

    return NextResponse.json({
      success: true,
      message: 'Email successfully verified!',
    });
  } catch (error) {
    console.error('Verify email POST error:', error);
    return NextResponse.json({ error: 'Failed to verify email' }, { status: 500 });
  }
}
