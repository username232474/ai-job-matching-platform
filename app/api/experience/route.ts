/**
 * Experience API — POST / GET / PUT / DELETE
 * Live DB column names (Drizzle schema / drizzle-kit push):
 *   work_experiences: id TEXT, "jobSeekerId" TEXT, company, position, description,
 *                     "startDate" TIMESTAMP, "endDate" TIMESTAMP, "isCurrent" BOOLEAN,
 *                     "createdAt", "updatedAt"
 * Note: No "location" column in the Drizzle schema for work_experiences.
 */
import { sql } from '@backend/lib/db/client';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@backend/lib/auth/get-user';
import { newId } from '@backend/lib/db/ids';


export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const { company, position, startDate, endDate, current, description } = body;

    if (!company?.trim()) return NextResponse.json({ error: 'Company is required' }, { status: 400 });
    if (!position?.trim()) return NextResponse.json({ error: 'Position is required' }, { status: 400 });
    if (!startDate) return NextResponse.json({ error: 'Start date is required' }, { status: 400 });

    const startDateObj = new Date(startDate);
    if (isNaN(startDateObj.getTime())) return NextResponse.json({ error: 'Invalid start date' }, { status: 400 });

    if (!current && endDate) {
      const endDateObj = new Date(endDate);
      if (isNaN(endDateObj.getTime())) return NextResponse.json({ error: 'Invalid end date' }, { status: 400 });
      if (endDateObj < startDateObj) return NextResponse.json({ error: 'End date must be after start date' }, { status: 400 });
      if (endDateObj > new Date()) return NextResponse.json({ error: 'End date cannot be in the future' }, { status: 400 });
    }
    if (startDateObj > new Date()) return NextResponse.json({ error: 'Start date cannot be in the future' }, { status: 400 });

    const endDateObj = (!current && endDate) ? new Date(endDate) : null;
    const id = newId('exp');

    // work_experiences.jobSeekerId stores user.id directly (not profile id)
    const result = await sql`
      INSERT INTO work_experiences (
        id, "jobSeekerId", company, position, description,
        "startDate", "endDate", "isCurrent", "createdAt", "updatedAt"
      ) VALUES (
        ${id}, ${user.id}, ${company.trim()}, ${position.trim()},
        ${description?.trim() || null},
        ${startDateObj.toISOString()},
        ${endDateObj ? endDateObj.toISOString() : null},
        ${current === true},
        NOW(), NOW()
      )
      RETURNING *
    `;

    return NextResponse.json({ success: true, experience: result[0] });
  } catch (error) {
    console.error('POST experience error:', error);
    return NextResponse.json({ error: 'Failed to add experience', details: String(error) }, { status: 500 });
  }
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // work_experiences.jobSeekerId = user.id directly
    const experiences = await sql`
      SELECT * FROM work_experiences WHERE "jobSeekerId" = ${user.id} ORDER BY "startDate" DESC
    `;
    return NextResponse.json({ experiences });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch experiences', details: String(error) }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id, company, position, startDate, endDate, current, description } = await request.json();
    if (!id) return NextResponse.json({ error: 'ID is required' }, { status: 400 });

    const startObj = startDate ? new Date(startDate) : null;
    const endObj = (!current && endDate) ? new Date(endDate) : null;

    await sql`
      UPDATE work_experiences SET
        company     = ${company},
        position    = ${position},
        description = ${description || null},
        "startDate" = ${startObj ? startObj.toISOString() : null},
        "endDate"   = ${endObj ? endObj.toISOString() : null},
        "isCurrent" = ${current === true},
        "updatedAt" = NOW()
      WHERE id = ${id} AND "jobSeekerId" = ${user.id}
    `;
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update experience', details: String(error) }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('experienceId') || searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Experience ID is required' }, { status: 400 });

    await sql`DELETE FROM work_experiences WHERE id = ${id} AND "jobSeekerId" = ${user.id}`;
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete experience', details: String(error) }, { status: 500 });
  }
}
