import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/auth';
import { createAdminClient } from '@/lib/db/admin';
import { IS_DEV_MOCK } from '@/lib/dev-mock';

export interface StoredPortfolioPosition {
  id: string;
  symbol: string;
  shares: number;
  avgPrice: number;
  sector?: string;
}

const g = globalThis as typeof globalThis & {
  __alphaPortfolioPositions?: Record<string, StoredPortfolioPosition[]>;
};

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
      const { data, error } = await db
        .from('portfolio_positions')
        .select('id, symbol, shares, avg_price, sector')
        .eq('user_id', targetUserId)
        .order('created_at', { ascending: true });

      if (!error && data) {
        return NextResponse.json({
          persisted: 'supabase',
          positions: data.map((r) => ({
            id: String(r.id),
            symbol: String(r.symbol),
            shares: Number(r.shares),
            avgPrice: Number(r.avg_price),
            sector: r.sector ? String(r.sector) : undefined,
          })),
        });
      }
    } catch {
      // fall back cleanly if migration not yet run
    }
  }

  return NextResponse.json({
    persisted: 'local',
    positions: g.__alphaPortfolioPositions?.[targetUserId] ?? null,
  });
}

export async function PUT(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: { positions?: StoredPortfolioPosition[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const positions = Array.isArray(body.positions)
    ? body.positions.filter(
        (p) =>
          p &&
          typeof p.id === 'string' &&
          typeof p.symbol === 'string' &&
          Number(p.shares) > 0 &&
          Number(p.avgPrice) > 0
      )
    : [];

  if (!g.__alphaPortfolioPositions) g.__alphaPortfolioPositions = {};
  g.__alphaPortfolioPositions[user.id] = positions;

  if (hasSupabaseAdmin()) {
    try {
      const db = createAdminClient();
      const { error: delErr } = await db
        .from('portfolio_positions')
        .delete()
        .eq('user_id', user.id);

      if (!delErr) {
        if (positions.length > 0) {
          await db.from('portfolio_positions').insert(
            positions.map((p) => ({
              id: p.id,
              user_id: user.id,
              symbol: p.symbol.trim().toUpperCase(),
              shares: Number(p.shares),
              avg_price: Number(p.avgPrice),
              sector: p.sector || null,
              updated_at: new Date().toISOString(),
            }))
          );
        }
        return NextResponse.json({ ok: true, persisted: 'supabase' });
      }
    } catch {
      // fall back cleanly
    }
  }

  return NextResponse.json({ ok: true, persisted: 'local' });
}
