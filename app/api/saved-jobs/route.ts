export const runtime = 'nodejs';

import { sql } from '@backend/lib/db/client';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@backend/lib/auth/get-user';
import { newId } from '@backend/lib/db/ids';

// GET /api/saved-jobs
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // confirmed: saved_jobs(id, jobId, jobSeekerId, createdAt)
    const rows = await sql`
      SELECT
        sj.id            AS "savedId",
        sj."createdAt"   AS "savedAt",
        j.id             AS "jobId",
        j.title,
        j.description,
        j.location,
        j."jobType",
        j."experienceLevel",
        j."salaryMin",
        j."salaryMax",
        j."isActive",
        j."applicationDeadline",
        j."createdAt"    AS "jobCreatedAt",
        COALESCE(ep."companyName", 'Unknown Company') AS "companyName"
      FROM saved_jobs sj
      JOIN jobs j ON j.id = sj."jobId"
      LEFT JOIN employer_profiles ep ON ep.id = j."employerId"
      WHERE sj."jobSeekerId" = ${user.id}
      ORDER BY sj."createdAt" DESC
    `;

    const savedJobs = rows.map(r => ({
      savedId: String(r['savedId']),
      savedAt: String(r['savedAt']),
      job: {
        id:                  String(r['jobId']),
        title:               String(r.title ?? ''),
        companyName:         String(r['companyName'] ?? ''),
        location:            r.location ? String(r.location) : null,
        jobType:             r['jobType'] ? String(r['jobType']) : null,
        experienceLevel:     r['experienceLevel'] ? String(r['experienceLevel']) : null,
        salaryMin:           r['salaryMin'] != null ? Number(r['salaryMin']) : null,
        salaryMax:           r['salaryMax'] != null ? Number(r['salaryMax']) : null,
        isActive:            Boolean(r['isActive'] ?? true),
        applicationDeadline: r['applicationDeadline'] ?? null,
        createdAt:           String(r['jobCreatedAt'] ?? ''),
      },
    }));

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

    const jobs = await sql`SELECT id FROM jobs WHERE id = ${jobId} AND "isActive" = true`;
    if (jobs.length === 0) return NextResponse.json({ error: 'Job not found' }, { status: 404 });

    const existing = await sql`
      SELECT id FROM saved_jobs WHERE "jobSeekerId" = ${user.id} AND "jobId" = ${jobId}
    `;
    if (existing.length > 0) return NextResponse.json({ success: true, already: true });

    await sql`
      INSERT INTO saved_jobs (id, "jobId", "jobSeekerId", "createdAt")
      VALUES (${newId('sj')}, ${jobId}, ${user.id}, NOW())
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

    await sql`DELETE FROM saved_jobs WHERE "jobSeekerId" = ${user.id} AND "jobId" = ${jobId}`;
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE saved-jobs error:', error);
    return NextResponse.json({ error: 'Failed to unsave job', details: String(error) }, { status: 500 });
  }
}
