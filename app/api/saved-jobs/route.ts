export const runtime = 'nodejs';

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@backend/lib/auth/get-user';
import { newId } from '@backend/lib/db/ids';
import { getJobSkills } from '@backend/lib/jobs/service';
import { mapJobRow } from '@backend/lib/jobs/serialize';

const sql = neon(process.env.DATABASE_URL!);

/**
 * GET /api/saved-jobs
 * Returns the authenticated user's saved jobs with full job details.
 */
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const rows = await sql`
      SELECT sj.id as saved_id, sj."createdAt" as saved_at,
             j.*, ep."companyName" as employer_company
      FROM saved_jobs sj
      JOIN jobs j ON j.id = sj."jobId"
      LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
      WHERE sj."jobSeekerId" = ${user.id}
      ORDER BY sj."createdAt" DESC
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
    return NextResponse.json({ error: 'Failed to fetch saved jobs' }, { status: 500 });
  }
}

/**
 * POST /api/saved-jobs
 * Body: { jobId: string }
 * Saves a job for the authenticated user.
 */
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { jobId } = await request.json();
    if (!jobId) {
      return NextResponse.json({ error: 'jobId is required' }, { status: 400 });
    }

    // Check job exists
    const jobs = await sql`SELECT id FROM jobs WHERE id = ${jobId} AND "isActive" = true`;
    if (jobs.length === 0) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    // Check not already saved
    const existing = await sql`
      SELECT id FROM saved_jobs WHERE "jobSeekerId" = ${user.id} AND "jobId" = ${jobId}
    `;
    if (existing.length > 0) {
      return NextResponse.json({ error: 'Job already saved' }, { status: 409 });
    }

    const id = newId('sj');
    await sql`
      INSERT INTO saved_jobs (id, "jobId", "jobSeekerId", "createdAt")
      VALUES (${id}, ${jobId}, ${user.id}, NOW())
    `;

    return NextResponse.json({ success: true, id }, { status: 201 });
  } catch (error) {
    console.error('POST saved-jobs error:', error);
    return NextResponse.json({ error: 'Failed to save job' }, { status: 500 });
  }
}

/**
 * DELETE /api/saved-jobs?jobId=<id>
 * Removes a saved job for the authenticated user.
 */
export async function DELETE(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const jobId = searchParams.get('jobId');

    if (!jobId) {
      return NextResponse.json({ error: 'jobId query param is required' }, { status: 400 });
    }

    await sql`
      DELETE FROM saved_jobs
      WHERE "jobSeekerId" = ${user.id} AND "jobId" = ${jobId}
    `;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE saved-jobs error:', error);
    return NextResponse.json({ error: 'Failed to unsave job' }, { status: 500 });
  }
}
