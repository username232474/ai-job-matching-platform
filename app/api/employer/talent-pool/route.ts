import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

const sql = neon(process.env.DATABASE_URL!);
const SECRET = process.env.JWT_SECRET || 'secret';

async function getUser() {
  const token = (await cookies()).get('auth_token')?.value;
  if (!token) return null;
  try {
    return jwt.verify(token, SECRET) as any;
  } catch {
    return null;
  }
}

// Create talent pool table if not exists
async function ensureTable() {
  await sql`
    CREATE TABLE IF NOT EXISTS talent_pool (
      id SERIAL PRIMARY KEY,
      employer_id INTEGER REFERENCES users(id),
      candidate_id INTEGER REFERENCES users(id),
      notes TEXT,
      status VARCHAR(50) DEFAULT 'saved',
      match_score DECIMAL(5,2),
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW(),
      UNIQUE(employer_id, candidate_id)
    )
  `;
}

export async function GET() {
  try {
    const user = await getUser();
    if (!user || user.role !== 'employer') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await ensureTable();

    const candidates = await sql`
      SELECT 
        tp.id,
        tp.notes,
        tp.status,
        tp.match_score,
        tp.created_at,
        u.id as user_id,
        u.name,
        u.email,
        p.bio,
        p.location,
        p.resume_url,
        p.github_url,
        p.linkedin_url
      FROM talent_pool tp
      JOIN users u ON tp.candidate_id = u.id
      LEFT JOIN job_seeker_profiles p ON u.id = p.user_id
      WHERE tp.employer_id = ${user.id}
      ORDER BY tp.match_score DESC NULLS LAST, tp.created_at DESC
    `;

    return NextResponse.json({ candidates });
  } catch (error) {
    console.error('Get talent pool error:', error);
    return NextResponse.json({ error: 'Failed to fetch talent pool' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getUser();
    if (!user || user.role !== 'employer') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await ensureTable();

    const { candidateId, notes, matchScore } = await request.json();

    if (!candidateId) {
      return NextResponse.json({ error: 'Candidate ID required' }, { status: 400 });
    }

    const result = await sql`
      INSERT INTO talent_pool (employer_id, candidate_id, notes, match_score)
      VALUES (${user.id}, ${candidateId}, ${notes || null}, ${matchScore || null})
      ON CONFLICT (employer_id, candidate_id) 
      DO UPDATE SET notes = EXCLUDED.notes, updated_at = NOW()
      RETURNING *
    `;

    return NextResponse.json({ success: true, talent: result[0] });
  } catch (error) {
    console.error('Add to talent pool error:', error);
    return NextResponse.json({ error: 'Failed to add to talent pool' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getUser();
    if (!user || user.role !== 'employer') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await ensureTable();

    const { searchParams } = new URL(request.url);
    const candidateId = searchParams.get('candidateId');

    if (!candidateId) {
      return NextResponse.json({ error: 'Candidate ID required' }, { status: 400 });
    }

    await sql`
      DELETE FROM talent_pool
      WHERE employer_id = ${user.id} AND candidate_id = ${candidateId}
    `;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Remove from talent pool error:', error);
    return NextResponse.json({ error: 'Failed to remove from talent pool' }, { status: 500 });
  }
}
