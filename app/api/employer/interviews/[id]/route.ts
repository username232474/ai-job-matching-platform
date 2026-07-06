export const runtime = 'nodejs';

import { sql } from '@backend/lib/db/client';
import { NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@backend/lib/auth/get-user';

type RouteParams = { params: Promise<{ id: string }> };

// PATCH /api/employer/interviews/[id] — update status, notes, rating
export async function PATCH(request: Request, { params }: RouteParams) {
  try {
    const user = requireRole(await getCurrentUser(), ['employer', 'admin']);
    if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const { id } = await params;
    const body = await request.json();
    const { status, notes, rating } = body;

    const existing = await sql`
      SELECT id FROM interviews WHERE id = ${id} AND "employerId" = ${user.id}
    `;
    if (!existing.length) {
      return NextResponse.json({ error: 'Interview not found' }, { status: 404 });
    }

    const [updated] = await sql`
      UPDATE interviews
      SET
        status     = COALESCE(${status ?? null}, status),
        notes      = COALESCE(${notes ?? null}, notes),
        rating     = COALESCE(${rating ?? null}, rating),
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
