export const runtime = 'nodejs';

import { sql } from '@backend/lib/db/client';
import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@backend/lib/auth/get-user';
import { z } from 'zod';

type RouteParams = { params: Promise<{ id: string }> };

const PatchSchema = z.object({
  status: z.enum(['scheduled', 'completed', 'cancelled', 'no_show']).optional(),
  notes: z.string().optional().nullable(),
  rating: z.number().int().min(1).max(5).optional().nullable(),
});

const PutSchema = z.object({
  applicationId: z.string().optional().nullable(),
  candidateId: z.string().optional().nullable(),
  jobId: z.string().optional().nullable(),
  candidateName: z.string().min(1).optional(),
  jobTitle: z.string().min(1).optional(),
  scheduledAt: z.string().optional(),
  type: z.enum(['video', 'phone', 'onsite']).optional(),
  status: z.enum(['scheduled', 'completed', 'cancelled', 'no_show']).optional(),
  meetingLink: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  rating: z.number().int().min(1).max(5).optional().nullable(),
});

// PATCH /api/employer/interviews/[id] — update status, notes, rating
export async function PATCH(request: Request, { params }: RouteParams) {
  try {
    const user = requireRole(await getCurrentUser(), ['employer', 'admin']);
    if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const { id } = await params;
    const body = await request.json();

    const parsed = PatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { status, notes, rating } = parsed.data;

    const existing = await sql`
      SELECT id FROM interviews WHERE id = ${id} AND "employerId" = ${user.id}
    `;
    if (!existing.length) {
      return NextResponse.json({ error: 'Interview not found' }, { status: 404 });
    }

    const [updated] = await sql`
      UPDATE interviews
      SET
        status      = COALESCE(${status ?? null}, status),
        notes       = COALESCE(${notes ?? null}, notes),
        rating      = COALESCE(${rating ?? null}, rating),
        "updatedAt" = NOW()
      WHERE id = ${id} AND "employerId" = ${user.id}
      RETURNING *
    `;

    return NextResponse.json({ success: true, interview: updated });
  } catch (error) {
    console.error('PATCH interview error:', error);
    return NextResponse.json({ error: 'Failed to update interview' }, { status: 500 });
  }
}

// PUT /api/employer/interviews/[id] — full update of an interview
export async function PUT(request: Request, { params }: RouteParams) {
  try {
    const user = requireRole(await getCurrentUser(), ['employer', 'admin']);
    if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const { id } = await params;
    const body = await request.json();

    const parsed = PutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const existing = await sql`
      SELECT id FROM interviews WHERE id = ${id} AND "employerId" = ${user.id}
    `;
    if (!existing.length) {
      return NextResponse.json({ error: 'Interview not found' }, { status: 404 });
    }

    const d = parsed.data;
    const [updated] = await sql`
      UPDATE interviews
      SET
        "applicationId" = COALESCE(${d.applicationId ?? null}, "applicationId"),
        "candidateId"   = COALESCE(${d.candidateId ?? null}, "candidateId"),
        "jobId"         = COALESCE(${d.jobId ?? null}, "jobId"),
        "candidateName" = COALESCE(${d.candidateName ?? null}, "candidateName"),
        "jobTitle"      = COALESCE(${d.jobTitle ?? null}, "jobTitle"),
        "scheduledAt"   = COALESCE(${d.scheduledAt ?? null}, "scheduledAt"),
        type            = COALESCE(${d.type ?? null}, type),
        status          = COALESCE(${d.status ?? null}, status),
        "meetingLink"   = COALESCE(${d.meetingLink ?? null}, "meetingLink"),
        notes           = COALESCE(${d.notes ?? null}, notes),
        rating          = COALESCE(${d.rating ?? null}, rating),
        "updatedAt"     = NOW()
      WHERE id = ${id} AND "employerId" = ${user.id}
      RETURNING *
    `;

    return NextResponse.json({ success: true, interview: updated });
  } catch (error) {
    console.error('PUT interview error:', error);
    return NextResponse.json({ error: 'Failed to update interview' }, { status: 500 });
  }
}

// DELETE /api/employer/interviews/[id] — cancel/delete an interview
export async function DELETE(_request: Request, { params }: RouteParams) {
  try {
    const user = requireRole(await getCurrentUser(), ['employer', 'admin']);
    if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const { id } = await params;

    await sql`
      DELETE FROM interviews WHERE id = ${id} AND "employerId" = ${user.id}
    `;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE interview error:', error);
    return NextResponse.json({ error: 'Failed to delete interview' }, { status: 500 });
  }
}
