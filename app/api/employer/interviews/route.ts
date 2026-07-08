export const runtime = 'nodejs';

import { sql } from '@backend/lib/db/client';
import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@backend/lib/auth/get-user';
import { newId } from '@backend/lib/db/ids';
import { z } from 'zod';

const InterviewSchema = z.object({
  applicationId: z.string().optional().nullable(),
  candidateId: z.string().optional().nullable(),
  jobId: z.string().optional().nullable(),
  candidateName: z.string().min(1, 'candidateName is required'),
  jobTitle: z.string().min(1, 'jobTitle is required'),
  scheduledAt: z.string().min(1, 'scheduledAt is required'),
  type: z.enum(['video', 'phone', 'onsite']).default('video'),
  meetingLink: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

// GET /api/employer/interviews — list all interviews for the authenticated employer
export async function GET() {
  try {
    const user = requireRole(await getCurrentUser(), ['employer', 'admin']);
    if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    // For employers, fetch by employerId (stored as users.id — the employer's user id)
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
    const parsed = InterviewSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const {
      applicationId,
      candidateId,
      jobId,
      candidateName,
      jobTitle,
      scheduledAt,
      type,
      meetingLink,
      notes,
    } = parsed.data;

    // candidateId may be blank when scheduling without a linked application — store null
    const resolvedCandidateId = candidateId && candidateId.trim() !== '' ? candidateId : null;

    const id = newId('int');
    const [row] = await sql`
      INSERT INTO interviews (
        id, "applicationId", "employerId", "candidateId", "jobId",
        "candidateName", "jobTitle", "scheduledAt", type,
        status, "meetingLink", notes, "createdAt", "updatedAt"
      ) VALUES (
        ${id},
        ${applicationId ?? null},
        ${user.id},
        ${resolvedCandidateId},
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
