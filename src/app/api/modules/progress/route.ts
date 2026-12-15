import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/db/supabase-server';
import { updateProgressSchema } from '@/lib/validators/schemas';

async function getAuthUser() {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  return user ? { supabase, user } : null;
}

// GET /api/modules/progress?module_id=...
export async function GET(req: NextRequest) {
  const auth = await getAuthUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const moduleId = searchParams.get('module_id');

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

  const { data, error } = await auth.supabase
    .from('module_progress')
    .upsert(
      {
        user_id: auth.user.id,
        module_id,
        status,
        last_block_id: last_block_id ?? null,
        completed_at: status === 'done' ? new Date().toISOString() : null,
      },
      { onConflict: 'user_id,module_id' }
    )
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ progress: data });
}
