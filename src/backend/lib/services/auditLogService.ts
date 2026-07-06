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
    const rows = await sql`
      SELECT * FROM audit_logs
      ORDER BY timestamp DESC
      LIMIT ${limit}
      OFFSET ${offset}
    `;

    return rows.filter(r => {
      if (filters.userId && String(r['userId']) !== filters.userId) return false;
      if (filters.action && r.action !== filters.action) return false;
      if (filters.entityType && r['entityType'] !== filters.entityType) return false;
      if (filters.startDate && new Date(String(r.timestamp)) < filters.startDate) return false;
      if (filters.endDate && new Date(String(r.timestamp)) > filters.endDate) return false;
      return true;
    });
  } catch (error) {
    console.error('Failed to get audit logs:', error);
    return [];
  }
}

export async function countAuditLogs(): Promise<number> {
  try {
    const rows = await sql`SELECT COUNT(*) AS count FROM audit_logs`;
    return parseInt(String(rows[0]?.count ?? '0'), 10);
  } catch (error) {
    console.error('Failed to count audit logs:', error);
    return 0;
  }
}
