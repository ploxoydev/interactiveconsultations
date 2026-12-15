import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/db/supabase-server';
import { logAuditEvent } from '@/lib/audit';
import { updateEntitlementSchema } from '@/lib/validators/schemas';

async function getAdminUser() {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase
    .from('profiles')
    .select('id, role')
    .eq('id', user.id)
    .single();
  if (!profile || profile.role !== 'admin') return null;
  return { supabase, profile };
}

// POST /api/admin/entitlements — grant or revoke access
export async function POST(req: NextRequest) {
  const admin = await getAdminUser();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const result = updateEntitlementSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json(
      { error: result.error.errors[0]?.message ?? 'Validation error' },
      { status: 400 }
    );
  }

  const { user_id, topic_id, action, expires_at } = result.data;

  try {
    if (action === 'grant') {
      const { error } = await admin.supabase
        .from('entitlements')
        .upsert(
          {
            user_id,
            topic_id,
            granted_by: admin.profile.id,
            expires_at: expires_at ?? null,
          },
          { onConflict: 'user_id,topic_id' }
        );
      if (error) throw error;
    } else {
      const { error } = await admin.supabase
        .from('entitlements')
        .delete()
        .eq('user_id', user_id)
        .eq('topic_id', topic_id);
      if (error) throw error;
    }

    await logAuditEvent(admin.profile.id, `${action}_entitlement`, user_id, {
      topic_id,
      expires_at,
    });

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    console.error('[admin/entitlements POST]', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Внутренняя ошибка' },
      { status: 500 }
    );
  }
}
