export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@backend/lib/db/client';
import { getCurrentUser } from '@backend/lib/auth/get-user';
import { createAuditLog } from '@backend/lib/services/auditLogService';
import { cookies } from 'next/headers';


// GET /api/user/gdpr — export all personal data for the current user (GDPR Article 20)
export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const [profile] = await sql`SELECT * FROM users WHERE id = ${user.id}`;
    const [seekerProfile] = await sql`SELECT * FROM job_seeker_profiles WHERE "userId" = ${user.id}`;
    const [employerProfile] = await sql`SELECT * FROM employer_profiles WHERE "userId" = ${user.id}`;
    const skills = await sql`
      SELECT s.name, js.proficiency, js."yearsOfExperience"
      FROM job_seeker_skills js
      JOIN skills s ON s.id = js."skillId"
      WHERE js."jobSeekerId" = (SELECT id FROM job_seeker_profiles WHERE "userId" = ${user.id} LIMIT 1)
    `;
    const experience = await sql`SELECT we.* FROM work_experiences we JOIN job_seeker_profiles jsp ON jsp.id = we."jobSeekerId" WHERE jsp."userId" = ${user.id}`;
    const education = await sql`SELECT * FROM education WHERE "jobSeekerId" = ${user.id}`;
    const applications = await sql`
      SELECT a.*, j.title as "jobTitle", j.location
      FROM applications a
      JOIN jobs j ON j.id = a.jobId
      WHERE "jobSeekerId" = ${user.id}
    `;
    const notifications = await sql`SELECT * FROM notifications WHERE "userId" = ${user.id} LIMIT 100`;
    const savedJobs = await sql`
      SELECT sj.*, j.title, j.location
      FROM saved_jobs sj
      JOIN jobs j ON j.id = sj."jobId"
      WHERE sj."jobSeekerId" = ${user.id}
    `;
    const searchEvents = await sql`SELECT * FROM search_events WHERE "userId" = ${user.id} ORDER BY "createdAt" DESC LIMIT 200`;

    // Redact sensitive fields
    const sanitizedProfile = { ...profile };
    delete sanitizedProfile.password;

    const exportData = {
      exportedAt: new Date().toISOString(),
      gdprNote: 'This is your personal data export under GDPR Article 20 (Right to Data Portability).',
      account: sanitizedProfile,
      profile: seekerProfile ?? employerProfile ?? null,
      skills,
      workExperience: experience,
      education,
      applications,
      savedJobs,
      notifications,
      searchHistory: searchEvents,
    };

    await createAuditLog({
      userId: user.id,
      action: 'GDPR_EXPORT',
      entityType: 'user',
      entityId: user.id,
      ipAddress: request.headers.get('x-forwarded-for') ?? undefined,
      userAgent: request.headers.get('user-agent') ?? undefined,
    });

    return new NextResponse(JSON.stringify(exportData, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="my-data-${user.id}.json"`,
      },
    });
  } catch (error) {
    console.error('GDPR export error:', error);
    return NextResponse.json({ error: 'Failed to export data' }, { status: 500 });
  }
}

// DELETE /api/user/gdpr — permanently delete account and all data (GDPR Article 17)
export async function DELETE(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await request.json().catch(() => ({}));
    if (body.confirm !== 'DELETE_MY_ACCOUNT') {
      return NextResponse.json(
        { error: 'Confirmation required. Send { "confirm": "DELETE_MY_ACCOUNT" }' },
        { status: 400 }
      );
    }

    // Log before deleting
    await createAuditLog({
      userId: user.id,
      action: 'GDPR_DELETE',
      entityType: 'user',
      entityId: user.id,
      ipAddress: request.headers.get('x-forwarded-for') ?? undefined,
      userAgent: request.headers.get('user-agent') ?? undefined,
    });

    // Delete in dependency order
    await sql`DELETE FROM recommendation_events WHERE "userId" = ${user.id}`;
    await sql`DELETE FROM notifications WHERE "userId" = ${user.id}`;
    await sql`DELETE FROM saved_jobs WHERE "jobSeekerId" = ${user.id}`;
    await sql`DELETE FROM saved_searches WHERE "userId" = ${user.id}`;
    await sql`DELETE FROM applications WHERE "jobSeekerId" = ${user.id}`;
    await sql`DELETE FROM refresh_tokens WHERE "userId" = ${user.id}`;
    await sql`DELETE FROM password_reset_tokens WHERE "userId" = ${user.id}`;
    await sql`DELETE FROM email_verification_tokens WHERE "userId" = ${user.id}`;
    await sql`DELETE FROM work_experiences WHERE "jobSeekerId" IN (SELECT id FROM job_seeker_profiles WHERE "userId" = ${user.id})`;
    await sql`DELETE FROM education WHERE "jobSeekerId" = ${user.id}`;
    const seekerProfile = await sql`SELECT id FROM job_seeker_profiles WHERE "userId" = ${user.id}`;
    if (seekerProfile.length) {
      await sql`DELETE FROM job_seeker_skills WHERE "jobSeekerId" = ${seekerProfile[0].id}`;
    }
    await sql`DELETE FROM job_seeker_profiles WHERE "userId" = ${user.id}`;
    await sql`DELETE FROM employer_profiles WHERE "userId" = ${user.id}`;
    await sql`DELETE FROM users WHERE id = ${user.id}`;

    // Clear auth cookies
    const cookieStore = await cookies();
    cookieStore.delete('auth_token');
    cookieStore.delete('refresh_token');

    return NextResponse.json({
      success: true,
      message: 'Your account and all associated data have been permanently deleted.',
    });
  } catch (error) {
    console.error('GDPR delete error:', error);
    return NextResponse.json({ error: 'Failed to delete account' }, { status: 500 });
  }
}
