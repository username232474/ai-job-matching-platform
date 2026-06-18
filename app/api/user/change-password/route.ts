export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { neon } from '@neondatabase/serverless';
import bcrypt from 'bcryptjs';
import { getCurrentUser } from '@/lib/auth/get-user';
import { createAuditLog } from '@/lib/services/auditLogService';

const sql = neon(process.env.DATABASE_URL!);

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const { currentPassword, newPassword } = body;

  if (!currentPassword || !newPassword) {
    return NextResponse.json({ error: 'currentPassword and newPassword are required' }, { status: 400 });
  }
  if (newPassword.length < 8) {
    return NextResponse.json({ error: 'New password must be at least 8 characters' }, { status: 400 });
  }

  let rows;
  try {
    rows = await sql`SELECT password FROM users WHERE id = ${user.id}`;
  } catch {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }
  if (!rows.length) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  const isValid = await bcrypt.compare(currentPassword, String(rows[0].password));
  if (!isValid) return NextResponse.json({ error: 'Current password is incorrect' }, { status: 400 });

  const newHash = await bcrypt.hash(newPassword, 12);
  await sql`
    UPDATE users
    SET password = ${newHash}, "updatedAt" = NOW()
    WHERE id = ${user.id}
  `;

  await createAuditLog({
    userId: user.id,
    action: 'USER_CHANGE_PASSWORD',
    entityType: 'user',
    entityId: user.id,
    ipAddress: request.headers.get('x-forwarded-for') ?? undefined,
    userAgent: request.headers.get('user-agent') ?? undefined,
  });

  return NextResponse.json({ success: true, message: 'Password changed successfully.' });
}
