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
  // Try multiple cookie names (fix for cookie mismatch)
  const token = cookieStore.get('auth_token')?.value ||
                cookieStore.get('token')?.value ||
                cookieStore.get('accessToken')?.value;
  if (!token) return null;
  try {
    return jwt.verify(token, JWT_SECRET) as JWTPayload;
  } catch {
    return null;
  }
}

interface ExperienceInput {
  company: string;
  position: string;
  location?: string;
  startDate: string;
  endDate?: string | null;
  current: boolean;
  description?: string;
}

// POST - Add work experience
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body: ExperienceInput = await request.json();
    
    const { 
      company, 
      position, 
      location,
      startDate, 
      endDate, 
      current, 
      description 
    } = body;

    if (!company || !position) {
      return NextResponse.json(
        { error: 'Company and position are required' },
        { status: 400 }
      );
    }

    if (!startDate) {
      return NextResponse.json(
        { error: 'Start date is required' },
        { status: 400 }
      );
    }

    let startDateObj = null;
    let endDateObj = null;
    
    if (startDate) {
      startDateObj = new Date(startDate);
    }
    
    if (!current && endDate) {
      endDateObj = new Date(endDate);
    }

    const expId = newId('exp');
    
    // Fixed: Added location field to INSERT
    const result = await sql`
      INSERT INTO work_experiences (
        id, user_id, company, position, location, description, 
        start_date, end_date, current, created_at, updated_at
      )
      VALUES (
        ${expId}, ${user.id}, ${company}, ${position}, ${location || null}, ${description || null}, 
        ${startDateObj}, ${endDateObj}, ${current === true}, NOW(), NOW()
      )
      RETURNING *
    `;

    return NextResponse.json({ 
      success: true, 
      experience: result[0],
      message: 'Experience added successfully'
    });
  } catch (error) {
    console.error('Add experience error:', error);
    return NextResponse.json(
      { error: 'Failed to add experience', details: String(error) },
      { status: 500 }
    );
  }
}

// GET - Get all work experiences
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const experiences = await sql`
      SELECT * FROM work_experiences 
      WHERE user_id = ${user.id} 
      ORDER BY start_date DESC
    `;

    return NextResponse.json({ experiences });
  } catch (error) {
    console.error('Get experiences error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch experiences' },
      { status: 500 }
    );
  }
}

// PUT - Update work experience
export async function PUT(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { id, company, position, location, startDate, endDate, current, description } = body;

    if (!id) {
      return NextResponse.json({ error: 'Experience ID required' }, { status: 400 });
    }

    let startDateObj = null;
    let endDateObj = null;
    
    if (startDate) {
      startDateObj = new Date(startDate);
    }
    
    if (!current && endDate) {
      endDateObj = new Date(endDate);
    }

    await sql`
      UPDATE work_experiences
      SET 
        company = ${company},
        position = ${position},
        location = ${location || null},
        start_date = ${startDateObj},
        end_date = ${endDateObj},
        current = ${current === true},
        description = ${description || null},
        updated_at = NOW()
      WHERE id = ${id} AND user_id = ${user.id}
    `;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Update experience error:', error);
    return NextResponse.json(
      { error: 'Failed to update experience' },
      { status: 500 }
    );
  }
}

// DELETE - Delete work experience
export async function DELETE(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Experience ID required' }, { status: 400 });
    }

    await sql`
      DELETE FROM work_experiences
      WHERE id = ${id} AND user_id = ${user.id}
    `;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete experience error:', error);
    return NextResponse.json(
      { error: 'Failed to delete experience' },
      { status: 500 }
    );
  }
}