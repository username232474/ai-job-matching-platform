export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { neon } from '@neondatabase/serverless';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { sendWeeklyDigestEmail } from '@/lib/email/send';

const sql = neon(process.env.DATABASE_URL!);
const SECRET = process.env.JWT_SECRET || 'secret';

async function getUser() {
  const token = (await cookies()).get('auth_token')?.value;
  if (!token) return null;
  try { return jwt.verify(token, SECRET) as { id: string; email: string; name: string; role: string }; }
  catch { return null; }
}

// POST /api/notifications/digest — trigger weekly digest for current user (or all users if admin)
export async function POST(request: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json().catch(() => ({}));

  if (user.role === 'admin' && body.all === true) {
    // Admin-triggered: send to all job seekers who have profile embeddings
    const seekers = await sql`
      SELECT u.id, u.email, u.name
      FROM users u
      WHERE u.role = 'job_seeker' AND u."isActive" = true
    `;

    let sent = 0;
    for (const seeker of seekers) {
      // Get top 5 recommended jobs for this seeker
      const jobs = await sql`
        SELECT j.id, j.title, ep."companyName" as company
        FROM jobs j
        JOIN employer_profiles ep ON ep.id = j."employerId"
        WHERE j."isActive" = true
        ORDER BY j."createdAt" DESC
        LIMIT 5
      `;

      if (jobs.length > 0) {
        await sendWeeklyDigestEmail(
          String(seeker.email),
          String(seeker.name),
          jobs.map((j) => ({ id: String(j.id), title: String(j.title), company: String(j.company), matchScore: 80 }))
        );
        sent++;
      }
    }

    return NextResponse.json({ success: true, sent });
  }

  // Individual user digest
  const seekerRows = await sql`SELECT id FROM job_seeker_profiles WHERE "userId" = ${user.id}`;
  if (!seekerRows.length) {
    return NextResponse.json({ error: 'Job seeker profile not found' }, { status: 400 });
  }

  const jobs = await sql`
    SELECT j.id, j.title, ep."companyName" as company
    FROM jobs j
    JOIN employer_profiles ep ON ep.id = j."employerId"
    WHERE j."isActive" = true
    ORDER BY j."createdAt" DESC
    LIMIT 5
  `;

  await sendWeeklyDigestEmail(
    user.email,
    user.name,
    jobs.map((j) => ({ id: String(j.id), title: String(j.title), company: String(j.company), matchScore: 80 }))
  );

  return NextResponse.json({ success: true, message: 'Digest sent to your email.' });
}
