export const runtime = 'nodejs';

import { sql } from '@backend/lib/db/client';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@backend/lib/auth/get-user';
import { getJobSkills } from '@backend/lib/jobs/service';
import { mapJobRow } from '@backend/lib/jobs/serialize';

// GET /api/saved-jobs
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // saved_jobs: user_id, job_id, created_at (snake_case)
    const rows = await sql`
      SELECT
        sj.id            AS saved_id,
        sj.created_at    AS saved_at,
        j.*,
        ep.company_name  AS employer_company
      FROM saved_jobs sj
      JOIN jobs j ON j.id = sj.job_id
      LEFT JOIN employer_profiles ep ON ep.id = j.employer_id
      WHERE sj.user_id = ${user.id}
      ORDER BY sj.created_at DESC
    `;

    const savedJobs = await Promise.all(
      rows.map(async (row) => {
        const skills = await getJobSkills(String(row.id));
        const job = mapJobRow(row as Record<string, unknown>, skills);
        return {
          savedId: String(row.saved_id),
          savedAt: String(row.saved_at),
          job,
        };
      })
    );

    return NextResponse.json({ savedJobs });
  } catch (error) {
    console.error('GET saved-jobs error:', error);
    return NextResponse.json({ error: 'Failed to fetch saved jobs', details: String(error) }, { status: 500 });
  }
}

// POST /api/saved-jobs  body: { jobId }
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { jobId } = await request.json();
    if (!jobId) return NextResponse.json({ error: 'jobId is required' }, { status: 400 });

    // Verify job exists
    const jobs = await sql`SELECT id FROM jobs WHERE id = ${jobId} AND is_active = true`;
    if (jobs.length === 0) return NextResponse.json({ error: 'Job not found' }, { status: 404 });

    // Prevent duplicates
    const existing = await sql`
      SELECT id FROM saved_jobs WHERE user_id = ${user.id} AND job_id = ${jobId}
    `;
    if (existing.length > 0) return NextResponse.json({ success: true, already: true });

    // id is serial — don't supply it
    await sql`
      INSERT INTO saved_jobs (user_id, job_id, created_at)
      VALUES (${user.id}, ${jobId}, NOW())
    `;

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    console.error('POST saved-jobs error:', error);
    return NextResponse.json({ error: 'Failed to save job', details: String(error) }, { status: 500 });
  }
}

// DELETE /api/saved-jobs?jobId=<id>
export async function DELETE(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const jobId = new URL(request.url).searchParams.get('jobId');
    if (!jobId) return NextResponse.json({ error: 'jobId is required' }, { status: 400 });

    await sql`DELETE FROM saved_jobs WHERE user_id = ${user.id} AND job_id = ${jobId}`;
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE saved-jobs error:', error);
    return NextResponse.json({ error: 'Failed to unsave job', details: String(error) }, { status: 500 });
  }
}
