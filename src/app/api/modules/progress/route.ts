import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/db/supabase-server';
import { updateProgressSchema } from '@/lib/validators/schemas';
import { IS_DEV_MOCK, getUser } from '@/lib/auth';
import { getMockProgressForUser, upsertMockProgress } from '@/lib/progress/mock-progress';

async function getAuthUser() {
  if (IS_DEV_MOCK) {
    const user = await getUser();
    return user ? { supabase: null, user } : null;
  }
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user ? { supabase, user } : null;
}

// GET /api/modules/progress?module_id=...
export async function GET(req: NextRequest) {
  const auth = await getAuthUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const moduleId = searchParams.get('module_id') ?? undefined;

  if (IS_DEV_MOCK || !auth.supabase) {
    return NextResponse.json({ progress: getMockProgressForUser(auth.user.id, moduleId) });
  }

  let query = auth.supabase
    .from('module_progress')
    .select('*')
    .eq('user_id', auth.user.id);

  if (moduleId) query = query.eq('module_id', moduleId);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ progress: data ?? [] });
}

// POST /api/modules/progress
export async function POST(req: NextRequest) {
  const auth = await getAuthUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const result = updateProgressSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json(
      { error: result.error.errors[0]?.message },
      { status: 400 }
    );
  }

  const { module_id, status, last_block_id } = result.data;

  if (IS_DEV_MOCK || !auth.supabase) {
    const entry = upsertMockProgress({
      user_id: auth.user.id,
      module_id,
      status,
      last_block_id: last_block_id ?? null,
    });
    return NextResponse.json({ progress: entry });
  }

  // Prevent downgrading an already completed module back to 'in_progress'
  const { data: existing } = await auth.supabase
    .from('module_progress')
    .select('status, completed_at, last_block_id')
    .eq('user_id', auth.user.id)
    .eq('module_id', module_id)
    .maybeSingle();

  const isAlreadyDone = existing?.status === 'done';
  const nextStatus = isAlreadyDone && status === 'in_progress' ? 'done' : status;
  const nextCompletedAt =
    nextStatus === 'done'
      ? existing?.completed_at ?? new Date().toISOString()
      : null;
  const nextLastBlockId =
    last_block_id !== undefined ? last_block_id : existing?.last_block_id ?? null;

  const { data, error } = await auth.supabase
    .from('module_progress')
    .upsert(
      {
        user_id: auth.user.id,
        module_id,
        status: nextStatus,
        last_block_id: nextLastBlockId,
        completed_at: nextCompletedAt,
      },
      { onConflict: 'user_id,module_id' }
    )
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Update last_seen_at so admin sees fresh activity (best-effort)
  await auth.supabase
    .from('profiles')
    .update({ last_seen_at: new Date().toISOString() })
    .eq('id', auth.user.id);

  return NextResponse.json({ progress: data });
}
