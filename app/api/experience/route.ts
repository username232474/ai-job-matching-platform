export const runtime = 'nodejs';

/**
 * Experience API
 * Confirmed DB columns for work_experiences:
 *   id, jobSeekerId, company, position, description, startDate, endDate, isCurrent, createdAt, updatedAt
 * NOTE: no "location" column in work_experiences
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
    if (startDateObj > new Date()) return NextResponse.json({ error: 'Start date cannot be in the future' }, { status: 400 });

    let endDateObj: Date | null = null;
    if (!current && endDate) {
      endDateObj = new Date(endDate);
      if (isNaN(endDateObj.getTime())) return NextResponse.json({ error: 'Invalid end date' }, { status: 400 });
      if (endDateObj < startDateObj) return NextResponse.json({ error: 'End date must be after start date' }, { status: 400 });
      if (endDateObj > new Date()) return NextResponse.json({ error: 'End date cannot be in the future' }, { status: 400 });
    }

    // jobSeekerId references job_seeker_profiles.id — look it up first
    const [profileRow] = await sql`SELECT id FROM job_seeker_profiles WHERE "userId" = ${user.id} LIMIT 1`;
    if (!profileRow) return NextResponse.json({ error: 'Profile not found. Complete your profile first.' }, { status: 404 });
    const profileId = String(profileRow.id);

    const id = newId('exp');
    const result = await sql`
      INSERT INTO work_experiences (id, "jobSeekerId", company, position, description, "startDate", "endDate", "isCurrent", "createdAt", "updatedAt")
      VALUES (
        ${id},
        ${profileId},
        ${company.trim()},
        ${position.trim()},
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

    const experiences = await sql`
      SELECT we.* FROM work_experiences we
      JOIN job_seeker_profiles jsp ON jsp.id = we."jobSeekerId"
      WHERE jsp."userId" = ${user.id}
      ORDER BY we."startDate" DESC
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
        company      = ${company},
        position     = ${position},
        description  = ${description || null},
        "startDate"  = ${startObj ? startObj.toISOString() : null},
        "endDate"    = ${endObj ? endObj.toISOString() : null},
        "isCurrent"  = ${current === true},
        "updatedAt"  = NOW()
      WHERE id = ${id} AND "jobSeekerId" IN (
        SELECT id FROM job_seeker_profiles WHERE "userId" = ${user.id}
      )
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

    await sql`DELETE FROM work_experiences WHERE id = ${id} AND "jobSeekerId" IN (
      SELECT id FROM job_seeker_profiles WHERE "userId" = ${user.id}
    )`;
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete experience', details: String(error) }, { status: 500 });
  }
}
