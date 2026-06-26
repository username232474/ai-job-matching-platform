export const runtime = 'nodejs';

import { sql } from '@backend/lib/db/client';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

const SECRET = process.env.JWT_SECRET || 'secret';

async function getUser() {
  const token = (await cookies()).get('auth_token')?.value;
  if (!token) return null;
  try {
    return jwt.verify(token, SECRET) as { id: string; role: string };
  } catch {
    return null;
  }
}

export async function GET() {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized - Please login' }, { status: 401 });
    }

    if (user.role !== 'employer' && user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized - Employers only' }, { status: 403 });
    }

    // jobs."employerId" stores employer_profiles.id, NOT users.id.
    // We must join through employer_profiles to filter by the logged-in user.
    const jobs = await sql`
      SELECT
        j.*,
        ep."companyName",
        COUNT(a.id)::int AS "applicantCount"
      FROM jobs j
      JOIN employer_profiles ep ON ep.id = j."employerId"
      LEFT JOIN applications a ON a."jobId" = j.id
      WHERE ep."userId" = ${user.id}
      GROUP BY j.id, ep."companyName"
      ORDER BY j."createdAt" DESC
    `;

    const totalJobs = jobs.length;
    const activeJobs = jobs.filter((j) => j.isActive === true).length;
    const totalApplications = jobs.reduce(
      (sum, j) => sum + Number(j.applicantCount ?? 0),
      0
    );

    return NextResponse.json({ jobs, totalJobs, activeJobs, totalApplications });
  } catch (error) {
    console.error('Error fetching employer jobs:', error);
    return NextResponse.json({ error: 'Failed to fetch jobs' }, { status: 500 });
  }
}
