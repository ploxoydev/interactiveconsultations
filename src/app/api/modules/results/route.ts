import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/db/supabase-server';
import { saveResultSchema } from '@/lib/validators/schemas';

async function getAuthUser() {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  return user ? { supabase, user } : null;
}

// GET /api/modules/results?module_id=...&widget_key=...
export async function GET(req: NextRequest) {
  const auth = await getAuthUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const moduleId = searchParams.get('module_id');
  const widgetKey = searchParams.get('widget_key');

  let query = auth.supabase
    .from('interactive_results')
    .select('*')
    .eq('user_id', auth.user.id)
    .order('created_at', { ascending: false });

  if (moduleId) query = query.eq('module_id', moduleId);
  if (widgetKey) query = query.eq('widget_key', widgetKey);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ results: data ?? [] });
}

// POST /api/modules/results
export async function POST(req: NextRequest) {
  const auth = await getAuthUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const result = saveResultSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json(
      { error: result.error.errors[0]?.message },
      { status: 400 }
    );
  }

  const { module_id, widget_key, payload, score } = result.data;

  // Try to find existing result first
  const { data: existing } = await auth.supabase
    .from('interactive_results')
    .select('id')
    .eq('user_id', auth.user.id)
    .eq('module_id', module_id)
    .eq('widget_key', widget_key)
    .maybeSingle();

  let data, error;
  if (existing) {
    ({ data, error } = await auth.supabase
      .from('interactive_results')
      .update({ payload, score: score ?? null, updated_at: new Date().toISOString() })
      .eq('id', existing.id)
      .select()
      .single());
  } else {
    ({ data, error } = await auth.supabase
      .from('interactive_results')
      .insert({ user_id: auth.user.id, module_id, widget_key, payload, score: score ?? null })
      .select()
      .single());
  }

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ result: data });
}
