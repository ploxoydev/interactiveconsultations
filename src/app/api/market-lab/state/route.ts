import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/auth';
import { createAdminClient } from '@/lib/db/admin';
import { IS_DEV_MOCK } from '@/lib/dev-mock';

export interface MarketLabStatePayload {
  levelsBySymbol?: Record<string, unknown[]>;
  watchlist?: string[];
  prefs?: Record<string, unknown>;
}

const g = globalThis as typeof globalThis & {
  __alphaMarketLabState?: Record<string, MarketLabStatePayload>;
};

function hasSupabaseAdmin() {
  return Boolean(!IS_DEV_MOCK && process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export async function GET() {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  if (hasSupabaseAdmin()) {
    try {
      const db = createAdminClient();
      const { data, error } = await db
        .from('market_lab_state')
        .select('levels_by_symbol, watchlist, prefs')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!error && data) {
        return NextResponse.json({
          persisted: 'supabase',
          state: {
            levelsBySymbol: data.levels_by_symbol ?? {},
            watchlist: Array.isArray(data.watchlist) ? data.watchlist : [],
            prefs: data.prefs ?? {},
          },
        });
      }
    } catch {
      // fall back cleanly
    }
  }

  return NextResponse.json({
    persisted: 'local',
    state: g.__alphaMarketLabState?.[user.id] ?? null,
  });
}

export async function PUT(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: MarketLabStatePayload;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  if (!g.__alphaMarketLabState) g.__alphaMarketLabState = {};
  const merged: MarketLabStatePayload = {
    ...(g.__alphaMarketLabState[user.id] ?? {}),
    ...body,
  };
  g.__alphaMarketLabState[user.id] = merged;

  if (hasSupabaseAdmin()) {
    try {
      const db = createAdminClient();
      const { error } = await db.from('market_lab_state').upsert({
        user_id: user.id,
        levels_by_symbol: merged.levelsBySymbol ?? {},
        watchlist: merged.watchlist ?? [],
        prefs: merged.prefs ?? {},
        updated_at: new Date().toISOString(),
      });
      if (!error) return NextResponse.json({ ok: true, persisted: 'supabase' });
    } catch {
      // fall back cleanly
    }
  }

  return NextResponse.json({ ok: true, persisted: 'local' });
}
