import { NextRequest, NextResponse } from 'next/server';
import { HybridLiveMarketProvider } from '@/lib/market/hybrid-provider';
import type { DataProvenance, HistoricalBar } from '@/lib/market/provider';

interface HistoryCacheEntry {
  bars: HistoricalBar[];
  provenance: DataProvenance;
  expiresAt: number;
}

const g = globalThis as unknown as {
  __ALPHA_HISTORY_CACHE__?: Map<string, HistoryCacheEntry>;
};

if (!g.__ALPHA_HISTORY_CACHE__) {
  g.__ALPHA_HISTORY_CACHE__ = new Map();
}

const HISTORY_TTL_SECONDS = Math.max(30, Number(process.env.MARKET_REFRESH_SECONDS) || 60);

export async function GET(req: NextRequest) {
  const symbol = (req.nextUrl.searchParams.get('symbol') || 'QQQ').trim().toUpperCase();
  const range = (req.nextUrl.searchParams.get('range') || '6mo').trim();
  const interval = (req.nextUrl.searchParams.get('interval') || '1d').trim();
  const force = req.nextUrl.searchParams.get('refresh') === 'true';

  const cacheKey = `${symbol}:${range}:${interval}`;
  const cached = g.__ALPHA_HISTORY_CACHE__?.get(cacheKey);

  if (!force && cached && cached.expiresAt > Date.now()) {
    const cacheAgeSeconds = Math.max(
      0,
      Math.round((Date.now() - new Date(cached.provenance.retrievedAt).getTime()) / 1000)
    );
    return NextResponse.json({
      symbol,
      range,
      interval,
      bars: cached.bars,
      cached: true,
      provenance: {
        ...cached.provenance,
        cacheAgeSeconds,
      },
    });
  }

  try {
    const provider = new HybridLiveMarketProvider();
    const res = await provider.getOhlcvRange(symbol, range, interval);
    const retrievedAt = new Date().toISOString();

    const provenance: DataProvenance = {
      provider: provider.name,
      dataStatus: res.dataStatus,
      sourceTimestamp: res.sourceTimestamp,
      retrievedAt,
      cacheAgeSeconds: 0,
      currency: res.currency,
      isStaleFallback: false,
      refreshIntervalSeconds: HISTORY_TTL_SECONDS,
      limitationNote: res.limitationNote,
      disclaimer:
        res.dataStatus === 'demo'
          ? 'Демонстрационные исторические свечи (внешний источник недоступен).'
          : 'Исторические и отложенные свечи Yahoo Finance для аналитики и построения уровней.',
    };

    g.__ALPHA_HISTORY_CACHE__?.set(cacheKey, {
      bars: res.bars,
      provenance,
      expiresAt: Date.now() + HISTORY_TTL_SECONDS * 1000,
    });

    return NextResponse.json({
      symbol,
      range,
      interval,
      bars: res.bars,
      cached: false,
      provenance,
    });
  } catch (err: unknown) {
    if (cached) {
      return NextResponse.json({
        symbol,
        range,
        interval,
        bars: cached.bars,
        cached: true,
        provenance: {
          ...cached.provenance,
          isStaleFallback: true,
          cacheAgeSeconds: Math.round((Date.now() - new Date(cached.provenance.retrievedAt).getTime()) / 1000),
        },
      });
    }
    const msg = err instanceof Error ? err.message : 'History fetch failed';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
