import { createServerClient } from './db/supabase-server';

export async function logAuditEvent(
  actorId: string,
  action: string,
  targetId?: string | null,
  meta?: Record<string, unknown>
) {
  try {
    const supabase = await createServerClient();
    await supabase.from('audit_log').insert({
      actor_id: actorId,
      action,
      target_id: targetId ?? null,
      meta: meta ?? {},
    });
  } catch (err) {
    // Audit log failure should not break the main flow
    console.error('[audit]', err);
  }
}
