export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { neon } from '@neondatabase/serverless';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import { createAuditLog } from '@/lib/services/auditLogService';
import { sendAdminCreatedAccountEmail } from '@/lib/email/send';

const sql = neon(process.env.DATABASE_URL!, {
  fetchConnectionCache: true,
  connectionTimeoutMillis: 30000,
});
const SECRET = process.env.JWT_SECRET || 'secret';

async function getAdminUser() {
  const token = (await cookies()).get('auth_token')?.value;
  if (!token) return null;
  try {
    const u = jwt.verify(token, SECRET) as { id: string; role: string; name: string; email: string };
    return u.role === 'admin' ? u : null;
  } catch { return null; }
}

// GET /api/admin/users
export async function GET(request: NextRequest) {
  const admin = await getAdminUser();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10));
  const limit = Math.min(100, parseInt(searchParams.get('limit') ?? '20', 10));
  const offset = (page - 1) * limit;
  const role = searchParams.get('role') ?? null;
  const search = searchParams.get('search') ?? null;
  const isActiveParam = searchParams.get('isActive') ?? null;

  try {
    // Build filters in JS to avoid Neon null type inference issues
    let users = await sql`
      SELECT
        u.id, u.email, u.name, u.role, u.is_active, u.created_at,
        CASE WHEN u.role = 'employer'
          THEN (SELECT company_name FROM employer_profiles WHERE user_id = u.id LIMIT 1)
          ELSE NULL END as company_name
      FROM users u
      ORDER BY u.created_at DESC
    `;

    // Filter in JS
    if (role) users = users.filter(u => u.role === role);
    if (search) users = users.filter(u => String(u.name).toLowerCase().includes(search.toLowerCase()) || String(u.email).toLowerCase().includes(search.toLowerCase()));
    if (isActiveParam !== null) users = users.filter(u => u.is_active === (isActiveParam === 'true'));

    const total = users.length;
    const paged = users.slice(offset, offset + limit);

    return NextResponse.json({ users: paged, total, page, limit });
  } catch (error) {
    console.error('Admin users GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 });
  }
}

// POST /api/admin/users — create employer account
export async function POST(request: NextRequest) {
  const admin = await getAdminUser();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { email, name, role = 'employer', companyName, tempPassword } = await request.json();
  if (!email || !name || !tempPassword) {
    return NextResponse.json({ error: 'email, name, and tempPassword are required' }, { status: 400 });
  }

  const existing = await sql`SELECT id FROM users WHERE email = ${email}`;
  if (existing.length > 0) return NextResponse.json({ error: 'User already exists' }, { status: 409 });

  const hashedPassword = await bcrypt.hash(tempPassword, 12);

  await sql`
    INSERT INTO users (id, email, password, name, role, "isActive", "createdAt", "updatedAt")
    VALUES (${randomUUID()}, ${email}, ${hashedPassword}, ${name}, ${role}, true, NOW(), NOW())
  `;

  const [newUser] = await sql`SELECT id FROM users WHERE email = ${email} LIMIT 1`;
  const userId = String(newUser.id);

  if (role === 'employer') {
    await sql`
      INSERT INTO employer_profiles (user_id, company_name, created_at, updated_at)
      VALUES (${newUser.id}, ${companyName ?? name}, NOW(), NOW())
    `;
  }

  await createAuditLog({ userId: admin.id, action: 'ADMIN_CREATE_USER', entityType: 'user', entityId: userId, newValues: { email, name, role } });

  try { await sendAdminCreatedAccountEmail(email, name, tempPassword); } catch {}

  return NextResponse.json({ success: true, userId }, { status: 201 });
}

// PATCH /api/admin/users
export async function PATCH(request: NextRequest) {
  const admin = await getAdminUser();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { userId, action, name, role } = await request.json();
  if (!userId) return NextResponse.json({ error: 'userId is required' }, { status: 400 });

  const userRows = await sql`SELECT * FROM users WHERE id = ${userId}`;
  if (!userRows.length) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  let auditAction = 'ADMIN_UPDATE_USER';

  if (action === 'activate') {
    await sql`UPDATE users SET is_active = true, updated_at = NOW() WHERE id = ${userId}`;
    auditAction = 'ADMIN_ACTIVATE_USER';
  } else if (action === 'deactivate') {
    if (String(userId) === String(admin.id)) return NextResponse.json({ error: 'Cannot deactivate your own account' }, { status: 400 });
    await sql`UPDATE users SET is_active = false, updated_at = NOW() WHERE id = ${userId}`;
    await sql`DELETE FROM refresh_tokens WHERE user_id = ${userId}`;
    auditAction = 'ADMIN_DEACTIVATE_USER';
  } else if (action === 'changeRole') {
    if (!role) return NextResponse.json({ error: 'role is required' }, { status: 400 });
    await sql`UPDATE users SET role = ${role}, updated_at = NOW() WHERE id = ${userId}`;
    auditAction = 'ADMIN_CHANGE_ROLE';
  } else if (name) {
    await sql`UPDATE users SET name = ${name}, updated_at = NOW() WHERE id = ${userId}`;
  }

  await createAuditLog({ userId: admin.id, action: auditAction, entityType: 'user', entityId: String(userId), newValues: { action, name, role } });
  return NextResponse.json({ success: true });
}

// DELETE /api/admin/users?userId=xxx
export async function DELETE(request: NextRequest) {
  const admin = await getAdminUser();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const userId = new URL(request.url).searchParams.get('userId');
  if (!userId) return NextResponse.json({ error: 'userId is required' }, { status: 400 });
  if (String(userId) === String(admin.id)) return NextResponse.json({ error: 'Cannot delete your own account' }, { status: 400 });

  const userRows = await sql`SELECT * FROM users WHERE id = ${userId}`;
  if (!userRows.length) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  await createAuditLog({ userId: admin.id, action: 'ADMIN_DELETE_USER', entityType: 'user', entityId: userId, oldValues: { email: userRows[0].email, role: userRows[0].role } });

  await sql`DELETE FROM recommendation_events WHERE user_id = ${userId}`;
  await sql`DELETE FROM notifications WHERE user_id = ${userId}`;
  await sql`DELETE FROM saved_jobs WHERE user_id = ${userId}`;
  await sql`DELETE FROM saved_searches WHERE user_id = ${userId}`;
  await sql`DELETE FROM applications WHERE seeker_id = ${userId}`;
  await sql`DELETE FROM refresh_tokens WHERE user_id = ${userId}`;
  await sql`DELETE FROM password_reset_tokens WHERE user_id = ${userId}`;
  await sql`DELETE FROM work_experiences WHERE user_id = ${userId}`;
  await sql`DELETE FROM education WHERE user_id = ${userId}`;
  await sql`DELETE FROM job_seeker_profiles WHERE user_id = ${userId}`;
  await sql`DELETE FROM employer_profiles WHERE user_id = ${userId}`;
  await sql`DELETE FROM users WHERE id = ${userId}`;

  return NextResponse.json({ success: true });
}
