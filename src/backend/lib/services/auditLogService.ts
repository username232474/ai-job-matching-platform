import { sql } from '@backend/lib/db/client';

export interface AuditLogEntry {
  userId?: string;
  action: string;
  entityType?: string;
  entityId?: string;
  oldValues?: Record<string, unknown>;
  newValues?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}

export async function createAuditLog(entry: AuditLogEntry): Promise<void> {
  try {
    await sql`
      INSERT INTO audit_logs (
        "userId", action, "entityType", "entityId",
        "oldValues", "newValues", "ipAddress", "userAgent", timestamp
      ) VALUES (
        ${entry.userId ?? null},
        ${entry.action},
        ${entry.entityType ?? null},
        ${entry.entityId ?? null},
        ${entry.oldValues ? JSON.stringify(entry.oldValues) : null},
        ${entry.newValues ? JSON.stringify(entry.newValues) : null},
        ${entry.ipAddress ?? null},
        ${entry.userAgent ?? null},
        NOW()
      )
    `;
  } catch (error) {
    // Never throw — audit logging must never break main flows
    console.error('Failed to create audit log:', error);
  }
}

export async function getAuditLogs(filters: {
  userId?: string;
  action?: string;
  entityType?: string;
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  offset?: number;
}) {
  const limit = filters.limit ?? 50;
  const offset = filters.offset ?? 0;

  try {
    // Build filter conditions in SQL for correct pagination
    const rows = await sql`
      SELECT * FROM audit_logs
      WHERE 1=1
        ${filters.userId     ? sql`AND "userId" = ${filters.userId}`          : sql``}
        ${filters.action     ? sql`AND action = ${filters.action}`            : sql``}
        ${filters.entityType ? sql`AND "entityType" = ${filters.entityType}` : sql``}
        ${filters.startDate  ? sql`AND timestamp >= ${filters.startDate}`    : sql``}
        ${filters.endDate    ? sql`AND timestamp <= ${filters.endDate}`      : sql``}
      ORDER BY timestamp DESC
      LIMIT ${limit}
      OFFSET ${offset}
    `;
    return rows;
  } catch (error) {
    console.error('Failed to get audit logs:', error);
    return [];
  }
}

export async function countAuditLogs(filters?: {
  userId?: string;
  action?: string;
  entityType?: string;
  startDate?: Date;
  endDate?: Date;
}): Promise<number> {
  try {
    const rows = await sql`
      SELECT COUNT(*) AS count FROM audit_logs
      WHERE 1=1
        ${filters?.userId     ? sql`AND "userId" = ${filters.userId}`          : sql``}
        ${filters?.action     ? sql`AND action = ${filters.action}`            : sql``}
        ${filters?.entityType ? sql`AND "entityType" = ${filters.entityType}` : sql``}
        ${filters?.startDate  ? sql`AND timestamp >= ${filters.startDate}`    : sql``}
        ${filters?.endDate    ? sql`AND timestamp <= ${filters.endDate}`      : sql``}
    `;
    return parseInt(String(rows[0]?.count ?? '0'), 10);
  } catch (error) {
    console.error('Failed to count audit logs:', error);
    return 0;
  }
}
