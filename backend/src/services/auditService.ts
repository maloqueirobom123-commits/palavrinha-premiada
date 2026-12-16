import db from '../config/database';

interface AuditEntry {
  actorType: 'admin' | 'user' | 'system';
  actorId?: string;
  action: string;
  entityType?: string;
  entityId?: string;
  details?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
}

export async function logAudit(entry: AuditEntry): Promise<void> {
  try {
    await db.query(
      `INSERT INTO audit_logs (actor_type, actor_id, action, entity_type, entity_id, details, ip_address, user_agent)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        entry.actorType,
        entry.actorId || null,
        entry.action,
        entry.entityType || null,
        entry.entityId || null,
        JSON.stringify(entry.details || {}),
        entry.ipAddress || null,
        entry.userAgent || null,
      ]
    );
  } catch (error) {
    console.error('Failed to write audit log:', error);
  }
}
