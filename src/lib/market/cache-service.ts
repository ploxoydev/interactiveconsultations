import { HybridLiveMarketProvider } from '@/lib/market/hybrid-provider';
import type { DataProvenance, DataStatus, FundamentalsData, QuoteData } from '@/lib/market/provider';

export interface MarketCacheState {
  quotes: Record<string, QuoteData>;
  fundamentals: Record<string, FundamentalsData>;
  lastUpdated: string;
  sourceTimestamp: string | null;
}

const g = globalThis as unknown as {
  __ALPHA_MARKET_CACHE__?: MarketCacheState;
};

export const DEFAULT_REFRESH_SECONDS = Math.max(
  15,
  Number(process.env.MARKET_REFRESH_SECONDS) || 60
);

export const DEFAULT_MARKET_SYMBOLS = [
  'SPY', 'QQQ', 'VTI', 'IWM', 'TLT', 'GLD',
  'AAPL', 'NVDA', 'MSFT', 'GOOGL', 'AMZN', 'TSLA', 'META', 'AMD', 'PLTR',
  'JNJ', 'KO', 'BRK-B', 'KSPI', 'KAP',
];

export const RESEARCH_DISCLAIMER =
  'Данные Yahoo Finance (неофициальный фид): возможна задержка котировок; предназначено только для аналитических консультаций и исследований (не является реальным биржевым фидом).';

export function getMarketCache(): MarketCacheState | null {
  return g.__ALPHA_MARKET_CACHE__ ?? null;
}

export function buildProvenance(params: {
  providerName: string;
  quotesList: QuoteData[];
  retrievedAt: string;
  sourceTimestamp: string | null;
  isStaleFallback: boolean;
  refreshIntervalSeconds: number;
}): DataProvenance {
  const hasLive = params.quotesList.some((q) => q.dataStatus === 'delayed' && q.price > 0);
  const dataStatus: DataStatus = hasLive ? 'delayed' : 'demo';
  const cacheAgeSeconds = Math.max(
    0,
    Math.round((Date.now() - new Date(params.retrievedAt).getTime()) / 1000)
  );

  return {
    provider: params.providerName,
    dataStatus,
    sourceTimestamp: params.sourceTimestamp,
    retrievedAt: params.retrievedAt,
    cacheAgeSeconds,
    currency: 'USD',
    isStaleFallback: params.isStaleFallback,
    refreshIntervalSeconds: params.refreshIntervalSeconds,
    disclaimer: RESEARCH_DISCLAIMER,
  };
}

export async function refreshMarketSymbols(symbols: string[], mergeWithExisting = true) {
  const provider = new HybridLiveMarketProvider();
  const [quotes, fundamentals] = await Promise.all([
    provider.getQuotes(symbols),
    provider.getFundamentals(symbols),
  ]);

  const quotesMap: Record<string, QuoteData> = {};
  const fundMap: Record<string, FundamentalsData> = {};
  let latestSourceTs: string | null = null;

  for (const q of quotes) {
    quotesMap[q.symbol.toUpperCase()] = q;
    if (q.sourceTimestamp && (!latestSourceTs || q.sourceTimestamp > latestSourceTs)) {
      latestSourceTs = q.sourceTimestamp;
    }
  }
  for (const f of fundamentals) {
    fundMap[f.symbol.toUpperCase()] = f;
  }

  const now = new Date().toISOString();
  g.__ALPHA_MARKET_CACHE__ = {
    quotes: mergeWithExisting ? { ...g.__ALPHA_MARKET_CACHE__?.quotes, ...quotesMap } : quotesMap,
    fundamentals: mergeWithExisting
      ? { ...g.__ALPHA_MARKET_CACHE__?.fundamentals, ...fundMap }
      : fundMap,
    lastUpdated: now,
    sourceTimestamp: latestSourceTs ?? g.__ALPHA_MARKET_CACHE__?.sourceTimestamp ?? null,
  };

  return {
    providerName: provider.name,
    quotesMap,
    fundMap,
    quotes,
    retrievedAt: now,
    sourceTimestamp: g.__ALPHA_MARKET_CACHE__.sourceTimestamp,
  };
}
