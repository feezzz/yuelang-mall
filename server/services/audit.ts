import { getDb, nowFormatted } from '../db/database.js';

export interface AuditActor {
  username: string;
  displayName: string;
}

export async function recordAudit(
  actor: AuditActor,
  action: string,
  targetType: string,
  targetId = '',
  detail = '',
) {
  const db = getDb();
  await db.run(
    `INSERT INTO audit_logs (actor_username, actor_name, action, target_type, target_id, detail, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [actor.username, actor.displayName, action, targetType, targetId, detail, nowFormatted()],
  );
}
