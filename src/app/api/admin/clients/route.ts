import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/db/supabase-server';
import { createAdminClient } from '@/lib/db/admin';
import { logAuditEvent } from '@/lib/audit';
import { createClientSchema } from '@/lib/validators/schemas';
import { z } from 'zod';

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

// GET /api/admin/clients — list all clients with entitlements
export async function GET(_req: NextRequest) {
  const admin = await getAdminUser();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const [{ data: profiles }, { data: entitlements }] = await Promise.all([
    admin.supabase
      .from('profiles')
      .select('id, email, full_name, last_seen_at, created_at')
      .eq('role', 'client')
      .order('created_at', { ascending: false }),
    admin.supabase
      .from('entitlements')
      .select('user_id, topic_id, expires_at, granted_at'),
  ]);

  const entMap = new Map<string, { topic_id: string; expires_at: string | null; granted_at: string }[]>();
  for (const row of entitlements ?? []) {
    const list = entMap.get(row.user_id) ?? [];
    list.push({ topic_id: row.topic_id, expires_at: row.expires_at, granted_at: row.granted_at });
    entMap.set(row.user_id, list);
  }

  const clients = (profiles ?? []).map((c) => ({
    ...c,
    entitlements: entMap.get(c.id) ?? [],
  }));

  return NextResponse.json({ clients });
}

// POST /api/admin/clients — create new client
export async function POST(req: NextRequest) {
  const admin = await getAdminUser();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const result = createClientSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json(
      { error: result.error.errors[0]?.message ?? 'Validation error' },
      { status: 400 }
    );
  }

  const { email, full_name } = result.data;

  try {
    const adminClient = createAdminClient();

    // Create auth user (no password — magic link only)
    const { data: authData, error: authError } = await adminClient.auth.admin.createUser({
      email,
      email_confirm: true,
      user_metadata: { full_name },
    });

    if (authError) {
      if (authError.message.includes('already registered')) {
        return NextResponse.json(
          { error: 'Пользователь с таким email уже существует' },
          { status: 409 }
        );
      }
      throw authError;
    }

    // Upsert profile (safe even when auth.users trigger already inserted the row)
    const { data: profile, error: profileError } = await adminClient
      .from('profiles')
      .upsert(
        {
          id: authData.user.id,
          email: email.toLowerCase(),
          full_name,
          role: 'client',
        },
        { onConflict: 'id' }
      )
      .select()
      .single();

    if (profileError) throw profileError;

    await logAuditEvent(admin.profile.id, 'create_client', authData.user.id, { email, full_name });

    return NextResponse.json({ profile }, { status: 201 });
  } catch (err: unknown) {
    console.error('[admin/clients POST]', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Внутренняя ошибка' },
      { status: 500 }
    );
  }
}
