import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);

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
        user_id, action, entity_type, entity_id,
        old_values, new_values, ip_address, user_agent, created_at
      ) VALUES (
        ${entry.userId ? parseInt(entry.userId, 10) : null},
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
      SELECT *
      FROM audit_logs
      WHERE (${filters.userId ?? null} IS NULL OR user_id = ${filters.userId ? parseInt(filters.userId, 10) : null})
        AND (${filters.action ?? null} IS NULL OR action = ${filters.action ?? null})
        AND (${filters.entityType ?? null} IS NULL OR entity_type = ${filters.entityType ?? null})
        AND (${filters.startDate?.toISOString() ?? null} IS NULL OR created_at >= ${filters.startDate?.toISOString() ?? null}::timestamptz)
        AND (${filters.endDate?.toISOString() ?? null} IS NULL OR created_at <= ${filters.endDate?.toISOString() ?? null}::timestamptz)
      ORDER BY created_at DESC
      LIMIT ${limit}
      OFFSET ${offset}
    `;
    return rows;
  } catch (error) {
    console.error('Failed to get audit logs:', error);
    return [];
  }
}

export async function countAuditLogs(filters: {
  userId?: string;
  action?: string;
  entityType?: string;
  startDate?: Date;
  endDate?: Date;
}): Promise<number> {
  try {
    const rows = await sql`
      SELECT COUNT(*) as count
      FROM audit_logs
      WHERE (${filters.userId ?? null} IS NULL OR user_id = ${filters.userId ? parseInt(filters.userId, 10) : null})
        AND (${filters.action ?? null} IS NULL OR action = ${filters.action ?? null})
        AND (${filters.entityType ?? null} IS NULL OR entity_type = ${filters.entityType ?? null})
        AND (${filters.startDate?.toISOString() ?? null} IS NULL OR created_at >= ${filters.startDate?.toISOString() ?? null}::timestamptz)
        AND (${filters.endDate?.toISOString() ?? null} IS NULL OR created_at <= ${filters.endDate?.toISOString() ?? null}::timestamptz)
    `;
    return parseInt(rows[0]?.count ?? '0', 10);
  } catch (error) {
    console.error('Failed to count audit logs:', error);
    return 0;
  }
}
