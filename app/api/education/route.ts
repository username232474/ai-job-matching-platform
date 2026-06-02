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

// POST - Add education
export async function POST(request: Request) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { institution, degree, field, startDate, endDate, current } = await request.json();

    if (!institution || !degree) {
      return NextResponse.json({ error: 'Institution and degree are required' }, { status: 400 });
    }

    const result = await sql`
      INSERT INTO education (user_id, institution, degree, field, start_date, end_date, current)
      VALUES (${user.id}, ${institution}, ${degree}, ${field || null}, ${startDate || null}, ${endDate || null}, ${current || false})
      RETURNING *
    `;

    return NextResponse.json({ success: true, education: result[0] });
  } catch (error) {
    console.error('Add education error:', error);
    return NextResponse.json({ error: 'Failed to add education' }, { status: 500 });
  }
}

// GET - Get user's education
export async function GET() {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const education = await sql`
      SELECT * FROM education WHERE user_id = ${user.id} ORDER BY start_date DESC
    `;

    return NextResponse.json({ education });
  } catch (error) {
    console.error('Get education error:', error);
    return NextResponse.json({ error: 'Failed to fetch education' }, { status: 500 });
  }
}

// DELETE - Delete education
export async function DELETE(request: Request) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Education ID required' }, { status: 400 });
    }

    await sql`
      DELETE FROM education WHERE id = ${parseInt(id)} AND user_id = ${user.id}
    `;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete education error:', error);
    return NextResponse.json({ error: 'Failed to delete education' }, { status: 500 });
  }
}
