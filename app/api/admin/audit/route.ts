import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { getAuditLogs, countAuditLogs } from '@backend/lib/services/auditLogService';

const SECRET = process.env.JWT_SECRET || 'secret';

async function getAdminUser() {
  const token = (await cookies()).get('auth_token')?.value;
  if (!token) return null;
  try {
    const user = jwt.verify(token, SECRET) as { id: string; role: string };
    if (user.role !== 'admin') return null;
    return user;
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const user = await getAdminUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const userId = searchParams.get('userId') ?? undefined;
  const action = searchParams.get('action') ?? undefined;
  const entityType = searchParams.get('entityType') ?? undefined;
  const startDateStr = searchParams.get('startDate');
  const endDateStr = searchParams.get('endDate');
  const limit = Math.min(100, parseInt(searchParams.get('limit') ?? '50', 10));
  const offset = parseInt(searchParams.get('offset') ?? '0', 10);

  const filters = {
    userId,
    action,
    entityType,
    startDate: startDateStr ? new Date(startDateStr) : undefined,
    endDate: endDateStr ? new Date(endDateStr) : undefined,
    limit,
    offset,
  };

  const [logs, total] = await Promise.all([
    getAuditLogs(filters),
    countAuditLogs(filters),
  ]);

  return NextResponse.json({ logs, total, limit, offset });
}
