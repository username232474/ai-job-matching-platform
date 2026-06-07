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
    // Use simple queries without complex null-conditional patterns
    const rows = await sql`
      SELECT * FROM audit_logs
      ORDER BY created_at DESC
      LIMIT ${limit}
      OFFSET ${offset}
    `;
    // Filter in JS to avoid Neon type inference issues with null params
    return rows.filter(r => {
      if (filters.userId && String(r.user_id) !== filters.userId) return false;
      if (filters.action && r.action !== filters.action) return false;
      if (filters.entityType && r.entity_type !== filters.entityType) return false;
      if (filters.startDate && new Date(String(r.created_at)) < filters.startDate) return false;
      if (filters.endDate && new Date(String(r.created_at)) > filters.endDate) return false;
      return true;
    });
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
    const rows = await sql`SELECT COUNT(*) as count FROM audit_logs`;
    return parseInt(rows[0]?.count ?? '0', 10);
  } catch (error) {
    console.error('Failed to count audit logs:', error);
    return 0;
  }
}
