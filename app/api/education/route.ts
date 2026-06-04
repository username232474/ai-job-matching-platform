import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { newId } from '@backend/lib/db/ids';

const sql = neon(process.env.DATABASE_URL!);
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';

interface JWTPayload {
  id: string;
  email: string;
  name: string;
  role: string;
}

async function getCurrentUser(): Promise<JWTPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get('auth_token')?.value;
  if (!token) return null;
  try {
    return jwt.verify(token, JWT_SECRET) as JWTPayload;
  } catch {
    return null;
  }
}

interface EducationInput {
  institution: string;
  degree: string;
  field?: string;
  gpa?: string | number | null;
  startDate: string;
  endDate?: string | null;
  description?: string;
}

// GET - Get all education entries
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const education = await sql`
      SELECT * FROM education 
      WHERE "jobSeekerId" = ${user.id} 
      ORDER BY "startDate" DESC
    `;

    return NextResponse.json({ education });
  } catch (error) {
    console.error('Get education error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch education' },
      { status: 500 }
    );
  }
}

// POST - Add education entry
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body: EducationInput = await request.json();
    const { institution, degree, field, gpa, startDate, endDate, description } = body;

    if (!institution || !degree || !startDate) {
      return NextResponse.json(
        { error: 'Institution, degree, and start date are required' },
        { status: 400 }
      );
    }

    const eduId = newId('edu');
    const result = await sql`
      INSERT INTO education (
        id, "jobSeekerId", institution, degree, field, gpa,
        "startDate", "endDate", description, "createdAt", "updatedAt"
      )
      VALUES (
        ${eduId}, ${user.id}, ${institution}, ${degree}, ${field || null},
        ${gpa ? parseFloat(String(gpa)) : null},
        ${new Date(startDate)}, ${endDate ? new Date(endDate) : null},
        ${description || null}, NOW(), NOW()
      )
      RETURNING *
    `;

    return NextResponse.json({ success: true, education: result[0] });
  } catch (error) {
    console.error('Add education error:', error);
    return NextResponse.json(
      { error: 'Failed to add education' },
      { status: 500 }
    );
  }
}

// PUT - Update education entry
export async function PUT(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { id, institution, degree, field, gpa, startDate, endDate, description } = body;

    if (!id || !institution || !degree || !startDate) {
      return NextResponse.json(
        { error: 'ID, institution, degree, and start date are required' },
        { status: 400 }
      );
    }

    await sql`
      UPDATE education
      SET 
        institution = ${institution},
        degree = ${degree},
        field = ${field || null},
        gpa = ${gpa ? parseFloat(String(gpa)) : null},
        "startDate" = ${new Date(startDate)},
        "endDate" = ${endDate ? new Date(endDate) : null},
        description = ${description || null},
        "updatedAt" = NOW()
      WHERE id = ${id} AND "jobSeekerId" = ${user.id}
    `;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Update education error:', error);
    return NextResponse.json(
      { error: 'Failed to update education' },
      { status: 500 }
    );
  }
}

// DELETE - Delete education entry
export async function DELETE(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Education ID required' }, { status: 400 });
    }

    await sql`
      DELETE FROM education
      WHERE id = ${id} AND "jobSeekerId" = ${user.id}
    `;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete education error:', error);
    return NextResponse.json(
      { error: 'Failed to delete education' },
      { status: 500 }
    );
  }
}
