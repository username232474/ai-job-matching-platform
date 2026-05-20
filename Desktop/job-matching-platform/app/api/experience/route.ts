import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

const sql = neon(process.env.DATABASE_URL!);
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';

async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get('auth_token')?.value;
  if (!token) return null;
  try {
    return jwt.verify(token, JWT_SECRET) as any;
  } catch {
    return null;
  }
}

// POST - Add work experience
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    console.log('Received data:', body);
    
    const { 
      company, 
      position, 
      location, 
      startDate, 
      endDate, 
      current, 
      description 
    } = body;

    // Validate required fields
    if (!company || !position) {
      return NextResponse.json(
        { error: 'Company and position are required' },
        { status: 400 }
      );
    }

    // Handle dates properly - convert to ISO format
    let startDateObj = null;
    let endDateObj = null;
    
    if (startDate) {
      startDateObj = new Date(startDate);
      if (isNaN(startDateObj.getTime())) {
        return NextResponse.json(
          { error: 'Invalid start date format' },
          { status: 400 }
        );
      }
    }
    
    // Only set end date if not current and endDate is provided
    if (!current && endDate) {
      endDateObj = new Date(endDate);
      if (isNaN(endDateObj.getTime())) {
        return NextResponse.json(
          { error: 'Invalid end date format' },
          { status: 400 }
        );
      }
    }

    const result = await sql`
      INSERT INTO work_experiences (
        user_id, 
        company, 
        position, 
        location, 
        start_date, 
        end_date, 
        current, 
        description
      )
      VALUES (
        ${user.id}, 
        ${company}, 
        ${position}, 
        ${location || null}, 
        ${startDateObj}, 
        ${endDateObj}, 
        ${current === true}, 
        ${description || null}
      )
      RETURNING *
    `;

    return NextResponse.json({ 
      success: true, 
      experience: result[0] 
    });
  } catch (error: any) {
    console.error('Add experience error:', error);
    return NextResponse.json(
      { 
        error: 'Failed to add experience', 
        details: error.message 
      },
      { status: 500 }
    );
  }
}

// GET - Get all work experiences for current user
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
  } catch (error: any) {
    console.error('Get experiences error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch experiences', details: error.message },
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

    const { id, company, position, location, startDate, endDate, current, description } = await request.json();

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
        location = ${location},
        start_date = ${startDateObj},
        end_date = ${endDateObj},
        current = ${current === true},
        description = ${description},
        updated_at = NOW()
      WHERE id = ${id} AND user_id = ${user.id}
    `;

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Update experience error:', error);
    return NextResponse.json(
      { error: 'Failed to update experience', details: error.message },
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
      WHERE id = ${parseInt(id)} AND user_id = ${user.id}
    `;

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Delete experience error:', error);
    return NextResponse.json(
      { error: 'Failed to delete experience', details: error.message },
      { status: 500 }
    );
  }
}
