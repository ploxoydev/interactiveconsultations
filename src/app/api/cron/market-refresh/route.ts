import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/auth';
import { DEFAULT_MARKET_SYMBOLS, refreshMarketSymbols } from '@/lib/market/cache-service';

async function handleCronRefresh(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get('authorization');

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    const user = await getUser();
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized cron call' }, { status: 401 });
    }
  }

  try {
    const refreshed = await refreshMarketSymbols(DEFAULT_MARKET_SYMBOLS, true);
    return NextResponse.json({
      ok: true,
      symbolsUpdated: Object.keys(refreshed.quotesMap).length,
      retrievedAt: refreshed.retrievedAt,
      sourceTimestamp: refreshed.sourceTimestamp,
      provider: refreshed.providerName,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Cron refresh error';
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  return handleCronRefresh(req);
}

export async function POST(req: NextRequest) {
  return handleCronRefresh(req);
}
