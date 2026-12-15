import { NextRequest, NextResponse } from 'next/server';
import { HybridLiveMarketProvider } from '@/lib/market/hybrid-provider';
import {
  DEFAULT_MARKET_SYMBOLS,
  DEFAULT_REFRESH_SECONDS,
  buildProvenance,
  getMarketCache,
  refreshMarketSymbols,
} from '@/lib/market/cache-service';
import type { FundamentalsData, QuoteData } from '@/lib/market/provider';

export async function GET(req: NextRequest) {
  const symbolParam = req.nextUrl.searchParams.get('symbols');
  const symbols = symbolParam
    ? symbolParam.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean)
    : DEFAULT_MARKET_SYMBOLS;
  const forceRefresh = req.nextUrl.searchParams.get('refresh') === 'true';
  const reqIntervalSec = Number(req.nextUrl.searchParams.get('refreshSeconds'));
  const refreshIntervalSeconds =
    Number.isFinite(reqIntervalSec) && reqIntervalSec >= 15 && reqIntervalSec <= 600
      ? Math.round(reqIntervalSec)
      : DEFAULT_REFRESH_SECONDS;

  const cache = getMarketCache();

  try {
    const provider = new HybridLiveMarketProvider();

    const isCacheFresh =
      !forceRefresh &&
      cache !== null &&
      Date.now() - new Date(cache.lastUpdated).getTime() < refreshIntervalSeconds * 1000;

    const allCached =
      isCacheFresh &&
      symbols.every((s) => Boolean(cache?.quotes[s] && cache?.fundamentals[s]));

    if (allCached && cache) {
      const filteredQuotes: Record<string, QuoteData> = {};
      const filteredFundamentals: Record<string, FundamentalsData> = {};
      for (const s of symbols) {
        if (cache.quotes[s]) filteredQuotes[s] = cache.quotes[s];
        if (cache.fundamentals[s]) filteredFundamentals[s] = cache.fundamentals[s];
      }
      return NextResponse.json({
        quotes: filteredQuotes,
        fundamentals: filteredFundamentals,
        lastUpdated: cache.lastUpdated,
        source: provider.name,
        cached: true,
        provenance: buildProvenance({
          providerName: provider.name,
          quotesList: Object.values(filteredQuotes),
          retrievedAt: cache.lastUpdated,
          sourceTimestamp: cache.sourceTimestamp,
          isStaleFallback: false,
          refreshIntervalSeconds,
        }),
      });
    }

    const refreshed = await refreshMarketSymbols(symbols, true);

    return NextResponse.json({
      quotes: refreshed.quotesMap,
      fundamentals: refreshed.fundMap,
      lastUpdated: refreshed.retrievedAt,
      source: refreshed.providerName,
      cached: false,
      provenance: buildProvenance({
        providerName: refreshed.providerName,
        quotesList: refreshed.quotes,
        retrievedAt: refreshed.retrievedAt,
        sourceTimestamp: refreshed.sourceTimestamp,
        isStaleFallback: false,
        refreshIntervalSeconds,
      }),
    });
  } catch (error: unknown) {
    if (cache) {
      return NextResponse.json({
        quotes: cache.quotes,
        fundamentals: cache.fundamentals,
        lastUpdated: cache.lastUpdated,
        source: 'Cached Fallback',
        cached: true,
        provenance: buildProvenance({
          providerName: 'Yahoo Finance (Stale Cache Fallback)',
          quotesList: Object.values(cache.quotes),
          retrievedAt: cache.lastUpdated,
          sourceTimestamp: cache.sourceTimestamp,
          isStaleFallback: true,
          refreshIntervalSeconds,
        }),
      });
    }

    const msg = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { error: 'Failed to fetch market data', details: msg },
      { status: 500 },
    );
  }
}

export async function POST() {
  try {
    const refreshed = await refreshMarketSymbols(DEFAULT_MARKET_SYMBOLS, true);
    return NextResponse.json({
      success: true,
      symbolsUpdated: DEFAULT_MARKET_SYMBOLS.length,
      lastUpdated: refreshed.retrievedAt,
      provenance: buildProvenance({
        providerName: refreshed.providerName,
        quotesList: refreshed.quotes,
        retrievedAt: refreshed.retrievedAt,
        sourceTimestamp: refreshed.sourceTimestamp,
        isStaleFallback: false,
        refreshIntervalSeconds: DEFAULT_REFRESH_SECONDS,
      }),
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Refresh failed';
    return NextResponse.json(
      { error: 'Refresh failed', details: msg },
      { status: 500 },
    );
  }
}
