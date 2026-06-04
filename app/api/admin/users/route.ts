import { NextRequest, NextResponse } from 'next/server';
import { neon } from '@neondatabase/serverless';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { newId } from '@/lib/db/ids';
import { createAuditLog } from '@/lib/services/auditLogService';
import { sendAdminCreatedAccountEmail } from '@/lib/email/send';

export const runtime = 'nodejs';

const sql = neon(process.env.DATABASE_URL!);
const SECRET = process.env.JWT_SECRET || 'secret';

async function getAdminUser(req: NextRequest) {
  const token = (await cookies()).get('auth_token')?.value;
  if (!token) return null;
  try {
    const user = jwt.verify(token, SECRET) as { id: string; role: string; name: string; email: string };
    if (user.role !== 'admin') return null;
    return user;
  } catch {
    return null;
  }
}

// GET /api/admin/users — list all users with pagination + filters
export async function GET(request: NextRequest) {
  const admin = await getAdminUser(request);
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10));
  const limit = Math.min(100, parseInt(searchParams.get('limit') ?? '20', 10));
  const offset = (page - 1) * limit;
  const role = searchParams.get('role');
  const search = searchParams.get('search');
  const isActive = searchParams.get('isActive');

  const users = await sql`
    SELECT
      u.id, u.email, u.name, u.role, u."isActive", u."emailVerified", u."createdAt", u."updatedAt",
      CASE
        WHEN u.role = 'job_seeker' THEN (SELECT "profileComplete" FROM job_seeker_profiles WHERE "userId" = u.id LIMIT 1)
        ELSE NULL
      END as "profileComplete",
      CASE
        WHEN u.role = 'employer' THEN (SELECT "companyName" FROM employer_profiles WHERE "userId" = u.id LIMIT 1)
        ELSE NULL
      END as "companyName"
    FROM users u
    WHERE
      (${role ?? null} IS NULL OR u.role = ${role ?? null})
      AND (${search ?? null} IS NULL OR (u.name ILIKE ${'%' + (search ?? '') + '%'} OR u.email ILIKE ${'%' + (search ?? '') + '%'}))
      AND (${isActive ?? null} IS NULL OR u."isActive" = ${isActive === 'true'})
    ORDER BY u."createdAt" DESC
    LIMIT ${limit} OFFSET ${offset}
  `;

  const [countRow] = await sql`
    SELECT COUNT(*) as count
    FROM users u
    WHERE
      (${role ?? null} IS NULL OR u.role = ${role ?? null})
      AND (${search ?? null} IS NULL OR (u.name ILIKE ${'%' + (search ?? '') + '%'} OR u.email ILIKE ${'%' + (search ?? '') + '%'}))
      AND (${isActive ?? null} IS NULL OR u."isActive" = ${isActive === 'true'})
  `;

  return NextResponse.json({
    users,
    total: parseInt(countRow.count, 10),
    page,
    limit,
  });
}

// POST /api/admin/users — create employer account (admin-only, forces password change)
export async function POST(request: NextRequest) {
  const admin = await getAdminUser(request);
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const { email, name, role = 'employer', companyName, tempPassword } = body;

  if (!email || !name || !tempPassword) {
    return NextResponse.json({ error: 'email, name, and tempPassword are required' }, { status: 400 });
  }

  const existing = await sql`SELECT id FROM users WHERE email = ${email}`;
  if (existing.length > 0) {
    return NextResponse.json({ error: 'User already exists' }, { status: 409 });
  }

  const hashedPassword = await bcrypt.hash(tempPassword, 12);
  const userId = newId('usr');

  await sql`
    INSERT INTO users (id, email, password, name, role, "isActive", "emailVerified", "mustChangePassword", "createdAt", "updatedAt")
    VALUES (${userId}, ${email}, ${hashedPassword}, ${name}, ${role}, true, false, true, NOW(), NOW())
  `;

  if (role === 'employer') {
    const empId = newId('emp');
    await sql`
      INSERT INTO employer_profiles (id, "userId", "companyName", "createdAt", "updatedAt")
      VALUES (${empId}, ${userId}, ${companyName ?? name}, NOW(), NOW())
    `;
  }

  await createAuditLog({
    userId: admin.id,
    action: 'ADMIN_CREATE_USER',
    entityType: 'user',
    entityId: userId,
    newValues: { email, name, role },
    ipAddress: request.headers.get('x-forwarded-for') ?? undefined,
    userAgent: request.headers.get('user-agent') ?? undefined,
  });

  // Send credentials email to newly created employer
  try {
    await sendAdminCreatedAccountEmail(email, name, tempPassword);
  } catch (emailErr) {
    console.warn('Failed to send admin-created account email (non-fatal):', emailErr);
  }

  return NextResponse.json({ success: true, userId }, { status: 201 });
}

// PATCH /api/admin/users — activate, deactivate, or update a user
export async function PATCH(request: NextRequest) {
  const admin = await getAdminUser(request);
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const { userId, action, name, role } = body;

  if (!userId) {
    return NextResponse.json({ error: 'userId is required' }, { status: 400 });
  }

  const userRows = await sql`SELECT * FROM users WHERE id = ${userId}`;
  if (userRows.length === 0) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }
  const targetUser = userRows[0];

  let auditAction = 'ADMIN_UPDATE_USER';
  const oldValues: Record<string, unknown> = { isActive: targetUser.isActive, role: targetUser.role };

  if (action === 'activate') {
    await sql`UPDATE users SET "isActive" = true, "updatedAt" = NOW() WHERE id = ${userId}`;
    auditAction = 'ADMIN_ACTIVATE_USER';
  } else if (action === 'deactivate') {
    if (userId === admin.id) {
      return NextResponse.json({ error: 'Cannot deactivate your own account' }, { status: 400 });
    }
    await sql`UPDATE users SET "isActive" = false, "updatedAt" = NOW() WHERE id = ${userId}`;
    // Invalidate all sessions
    await sql`DELETE FROM refresh_tokens WHERE "userId" = ${userId}`;
    auditAction = 'ADMIN_DEACTIVATE_USER';
  } else if (action === 'changeRole') {
    if (!role) return NextResponse.json({ error: 'role is required' }, { status: 400 });
    await sql`UPDATE users SET role = ${role}, "updatedAt" = NOW() WHERE id = ${userId}`;
    auditAction = 'ADMIN_CHANGE_ROLE';
  } else {
    // General field update
    if (name) {
      await sql`UPDATE users SET name = ${name}, "updatedAt" = NOW() WHERE id = ${userId}`;
    }
  }

  await createAuditLog({
    userId: admin.id,
    action: auditAction,
    entityType: 'user',
    entityId: userId,
    oldValues,
    newValues: { action, name, role },
    ipAddress: request.headers.get('x-forwarded-for') ?? undefined,
    userAgent: request.headers.get('user-agent') ?? undefined,
  });

  return NextResponse.json({ success: true });
}

// DELETE /api/admin/users?userId=xxx — permanently delete a user
export async function DELETE(request: NextRequest) {
  const admin = await getAdminUser(request);
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const userId = searchParams.get('userId');

  if (!userId) {
    return NextResponse.json({ error: 'userId is required' }, { status: 400 });
  }

  if (userId === admin.id) {
    return NextResponse.json({ error: 'Cannot delete your own account' }, { status: 400 });
  }

  const userRows = await sql`SELECT * FROM users WHERE id = ${userId}`;
  if (userRows.length === 0) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  await createAuditLog({
    userId: admin.id,
    action: 'ADMIN_DELETE_USER',
    entityType: 'user',
    entityId: userId,
    oldValues: { email: userRows[0].email, role: userRows[0].role },
    ipAddress: request.headers.get('x-forwarded-for') ?? undefined,
    userAgent: request.headers.get('user-agent') ?? undefined,
  });

  // Delete in dependency order
  await sql`DELETE FROM recommendation_events WHERE "userId" = ${userId}`;
  await sql`DELETE FROM notifications WHERE "userId" = ${userId}`;
  await sql`DELETE FROM saved_jobs WHERE "jobSeekerId" = ${userId}`;
  await sql`DELETE FROM saved_searches WHERE "userId" = ${userId}`;
  await sql`DELETE FROM applications WHERE "jobSeekerId" = ${userId}`;
  await sql`DELETE FROM refresh_tokens WHERE "userId" = ${userId}`;
  await sql`DELETE FROM password_reset_tokens WHERE "userId" = ${userId}`;
  await sql`DELETE FROM work_experiences WHERE "jobSeekerId" = ${userId}`;
  await sql`DELETE FROM education WHERE "jobSeekerId" = ${userId}`;
  await sql`DELETE FROM job_seeker_skills WHERE "jobSeekerId" = (SELECT id FROM job_seeker_profiles WHERE "userId" = ${userId} LIMIT 1)`;
  await sql`DELETE FROM job_seeker_profiles WHERE "userId" = ${userId}`;
  await sql`DELETE FROM employer_profiles WHERE "userId" = ${userId}`;
  await sql`DELETE FROM users WHERE id = ${userId}`;

  return NextResponse.json({ success: true });
}
