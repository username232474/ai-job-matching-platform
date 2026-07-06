export const runtime = 'nodejs';

import { sql } from '@backend/lib/db/client';
import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@backend/lib/auth/get-user';
import { newId } from '@backend/lib/db/ids';

// GET /api/employer/interviews — list all interviews for the authenticated employer
export async function GET() {
  try {
    const user = requireRole(await getCurrentUser(), ['employer', 'admin']);
    if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const rows = await sql`
      SELECT * FROM interviews
      WHERE "employerId" = ${user.id}
      ORDER BY "scheduledAt" ASC
    `;

    return NextResponse.json({ interviews: rows });
  } catch (error) {
    console.error('GET interviews error:', error);
    return NextResponse.json({ error: 'Failed to fetch interviews' }, { status: 500 });
  }
}

// POST /api/employer/interviews — schedule a new interview
export async function POST(request: Request) {
  try {
    const user = requireRole(await getCurrentUser(), ['employer', 'admin']);
    if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const body = await request.json();
    const {
      applicationId, candidateId, jobId,
      candidateName, jobTitle, scheduledAt,
      type = 'video', meetingLink, notes,
    } = body;

    if (!candidateName || !jobTitle || !scheduledAt || !candidateId) {
      return NextResponse.json(
        { error: 'candidateName, jobTitle, scheduledAt, and candidateId are required' },
        { status: 400 }
      );
    }

    const id = newId('iv');
    const [row] = await sql`
      INSERT INTO interviews (
        id, "applicationId", "employerId", "candidateId", "jobId",
        "candidateName", "jobTitle", "scheduledAt", type,
        status, "meetingLink", notes, "createdAt", "updatedAt"
      ) VALUES (
        ${id},
        ${applicationId ?? null},
        ${user.id},
        ${candidateId},
        ${jobId ?? null},
        ${candidateName},
        ${jobTitle},
        ${scheduledAt},
        ${type},
        'scheduled',
        ${meetingLink ?? null},
        ${notes ?? null},
        NOW(), NOW()
      )
      RETURNING *
    `;

    return NextResponse.json({ success: true, interview: row }, { status: 201 });
  } catch (error) {
    console.error('POST interview error:', error);
    return NextResponse.json({ error: 'Failed to schedule interview' }, { status: 500 });
  }
}
