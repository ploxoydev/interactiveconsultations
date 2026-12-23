import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/auth';
import { createAdminClient } from '@/lib/db/admin';
import { IS_DEV_MOCK } from '@/lib/dev-mock';

function hasSupabaseAdmin() {
  return Boolean(!IS_DEV_MOCK && process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export async function GET(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const requestedClientId = req.nextUrl.searchParams.get('clientId');
  const targetUserId = user.role === 'admin' && requestedClientId ? requestedClientId : user.id;

  if (hasSupabaseAdmin()) {
    try {
      const db = createAdminClient();
      const [ideasRes, snapsRes] = await Promise.all([
        db
          .from('journal_scouting_ideas')
          .select('*')
          .eq('user_id', targetUserId)
          .order('created_at', { ascending: false }),
        db
          .from('journal_equity_snapshots')
          .select('*')
          .eq('user_id', targetUserId)
          .order('snapshot_date', { ascending: true }),
      ]);

      if (!ideasRes.error && !snapsRes.error) {
        return NextResponse.json({
          persisted: 'supabase',
          ideas: (ideasRes.data ?? []).map((r) => ({
            id: String(r.id),
            symbol: String(r.symbol),
            direction: r.direction === 'short' ? 'short' : 'long',
            entry: String(r.entry ?? ''),
            stop: String(r.stop ?? ''),
            target: String(r.target ?? ''),
            note: String(r.note ?? ''),
            status: String(r.status ?? 'watching'),
            createdAt: String(r.created_at ?? '').split('T')[0],
          })),
          snapshots: (snapsRes.data ?? []).map((r) => ({
            id: String(r.id),
            date: String(r.snapshot_date),
            equity: Number(r.equity),
            note: String(r.note ?? ''),
          })),
        });
      }
    } catch {
      // fall back cleanly
    }
  }

  return NextResponse.json({ persisted: 'local', ideas: null, snapshots: null });
}

export async function PUT(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: {
    type?: 'ideas' | 'snapshots';
    items?: Array<Record<string, unknown>>;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  if (!hasSupabaseAdmin() || !body.type || !Array.isArray(body.items)) {
    return NextResponse.json({ ok: true, persisted: 'local' });
  }

  try {
    const db = createAdminClient();
    if (body.type === 'ideas') {
      const { error: delErr } = await db
        .from('journal_scouting_ideas')
        .delete()
        .eq('user_id', user.id);
      if (delErr) return NextResponse.json({ ok: true, persisted: 'local' });
      if (body.items.length > 0) {
        await db.from('journal_scouting_ideas').insert(
          body.items.map((it) => ({
            id: String(it.id),
            user_id: user.id,
            symbol: String(it.symbol || '').toUpperCase(),
            direction: it.direction === 'short' ? 'short' : 'long',
            entry: String(it.entry ?? ''),
            stop: String(it.stop ?? ''),
            target: String(it.target ?? ''),
            note: String(it.note ?? ''),
            status: String(it.status ?? 'watching'),
          }))
        );
      }
      return NextResponse.json({ ok: true, persisted: 'supabase' });
    }

    if (body.type === 'snapshots') {
      const { error: delErr } = await db
        .from('journal_equity_snapshots')
        .delete()
        .eq('user_id', user.id);
      if (delErr) return NextResponse.json({ ok: true, persisted: 'local' });
      if (body.items.length > 0) {
        await db.from('journal_equity_snapshots').insert(
          body.items.map((it) => ({
            id: String(it.id),
            user_id: user.id,
            snapshot_date: String(it.date),
            equity: Number(it.equity) || 0,
            note: String(it.note ?? ''),
          }))
        );
      }
      return NextResponse.json({ ok: true, persisted: 'supabase' });
    }
  } catch {
    // fall back cleanly
  }

  return NextResponse.json({ ok: true, persisted: 'local' });
}
