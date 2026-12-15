// ============================================================
// Live Market Provider (Yahoo Finance Open API)
// Provides 100% free, real-time market data without API keys.
// Falls back gracefully to mock data if network is unavailable.
// ============================================================

import type { MarketDataProvider, QuoteData, FundamentalsData, HistoricalBar, OhlcvResult } from './provider';

const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36';

interface CrumbSession {
  cookie: string;
  crumb: string;
  expiresAt: number;
}

let sessionCache: CrumbSession | null = null;

async function getCrumbSession(): Promise<CrumbSession | null> {
  if (sessionCache && sessionCache.expiresAt > Date.now()) {
    return sessionCache;
  }

  try {
    const cookieRes = await fetch('https://fc.yahoo.com', {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(5000),
    });
    const rawCookies = typeof cookieRes.headers.getSetCookie === 'function'
      ? cookieRes.headers.getSetCookie()
      : [cookieRes.headers.get('set-cookie')].filter((c): c is string => Boolean(c));
    const cookie = rawCookies.map((c) => c.split(';')[0]).join('; ');
    if (!cookie) return null;

    const crumbRes = await fetch('https://query1.finance.yahoo.com/v1/test/getcrumb', {
      headers: {
        'User-Agent': USER_AGENT,
        'Cookie': cookie,
      },
      signal: AbortSignal.timeout(5000),
    });
    const crumb = (await crumbRes.text()).trim();

    if (!crumb || crumb.includes('error') || crumb.length > 50) {
      return null;
    }

    sessionCache = {
      cookie,
      crumb,
      expiresAt: Date.now() + 1000 * 60 * 60 * 12, // 12 hours
    };
    return sessionCache;
  } catch {
    return null;
  }
}

export class YahooFinanceProvider implements MarketDataProvider {
  readonly name = 'Yahoo Finance (Live)';

  /**
   * Normalize symbol for Yahoo Finance
   * e.g. BRK.B -> BRK-B, KAP -> KAP.IL
   */
  private normalizeSymbol(s: string): string {
    const clean = s.trim().toUpperCase().replace('.', '-').replace('/', '-');
    if (clean === 'KAP') return 'KAP.IL';
    return clean;
  }

  async getQuotes(symbols: string[]): Promise<QuoteData[]> {
    const normSymbols = symbols.map((s) => this.normalizeSymbol(s));
    const session = await getCrumbSession();

    if (session) {
      try {
        const url = `https://query1.finance.yahoo.com/v7/finance/quote?symbols=${normSymbols.join(',')}&crumb=${encodeURIComponent(session.crumb)}`;
        const res = await fetch(url, {
          headers: {
            'User-Agent': USER_AGENT,
            'Cookie': session.cookie,
          },
          signal: AbortSignal.timeout(6000),
        });

        if (res.ok) {
          const json = await res.json();
          const list = json.quoteResponse?.result || [];
          const map = new Map<string, any>();
          for (const item of list) {
            map.set(item.symbol.toUpperCase(), item);
          }

          return symbols.map((orig) => {
            const norm = this.normalizeSymbol(orig);
            const item = map.get(norm);
            if (item && Number(item.regularMarketPrice ?? 0) > 0) {
              return {
                symbol: orig,
                price: Number(item.regularMarketPrice),
                changePct: Number(item.regularMarketChangePercent ?? 0),
                name: item.shortName || item.longName || orig,
                sector: item.sector,
                currency: item.currency || 'USD',
                sourceTimestamp: typeof item.regularMarketTime === 'number'
                  ? new Date(item.regularMarketTime * 1000).toISOString()
                  : null,
                dataStatus: 'delayed' as const,
              };
            }
            return { symbol: orig, price: 0, changePct: 0, name: orig };
          });
        }
      } catch {
        // Fall back to chart endpoints below
      }
    }

    // Fallback: use /v8/finance/chart endpoint (doesn't require crumb)
    const quotes = await Promise.all(
      symbols.map(async (orig) => {
        try {
          const norm = this.normalizeSymbol(orig);
          const url = `https://query1.finance.yahoo.com/v8/finance/chart/${norm}?interval=1d&range=1d`;
          const res = await fetch(url, {
            headers: { 'User-Agent': USER_AGENT },
            signal: AbortSignal.timeout(4000),
          });
          if (res.ok) {
            const data = await res.json();
            const meta = data.chart?.result?.[0]?.meta;
            if (meta) {
              const price = meta.regularMarketPrice ?? 0;
              const prev = meta.chartPreviousClose ?? price;
              const changePct = prev > 0 ? ((price - prev) / prev) * 100 : 0;
              return {
                symbol: orig,
                price,
                changePct,
                name: meta.shortName || meta.longName || orig,
                sector: undefined,
                currency: meta.currency || 'USD',
                sourceTimestamp: typeof meta.regularMarketTime === 'number'
                  ? new Date(meta.regularMarketTime * 1000).toISOString()
                  : null,
                dataStatus: 'delayed' as const,
              };
            }
          }
        } catch {
          // ignore
        }
        return { symbol: orig, price: 0, changePct: 0, name: orig };
      })
    );

    return quotes;
  }

  async getFundamentals(symbols: string[]): Promise<FundamentalsData[]> {
    const normSymbols = symbols.map((s) => this.normalizeSymbol(s));
    const session = await getCrumbSession();

    if (session) {
      try {
        // 1. Batch v7 quote for base marketCap, trailingPE, dividendYield, name
        const quoteMap = new Map<string, any>();
        try {
          const v7Url = `https://query1.finance.yahoo.com/v7/finance/quote?symbols=${normSymbols.join(',')}&crumb=${encodeURIComponent(session.crumb)}`;
          const v7Res = await fetch(v7Url, {
            headers: { 'User-Agent': USER_AGENT, 'Cookie': session.cookie },
            signal: AbortSignal.timeout(6000),
          });
          if (v7Res.ok) {
            const v7Json = await v7Res.json();
            for (const item of v7Json.quoteResponse?.result || []) {
              quoteMap.set(item.symbol.toUpperCase(), item);
            }
          }
        } catch {
          // ignore v7 failure
        }

        // 2. Parallel quoteSummary for detailed financial statements (FCF, Debt/EBITDA, margins, PEG, Cash, Revenue)
        const results = await Promise.all(
          symbols.map(async (orig) => {
            const norm = this.normalizeSymbol(orig);
            const v7Item = quoteMap.get(norm);
            let summary: any = null;

            try {
              const sumUrl = `https://query1.finance.yahoo.com/v10/finance/quoteSummary/${norm}?modules=financialData,defaultKeyStatistics,summaryDetail,assetProfile&crumb=${encodeURIComponent(session.crumb)}`;
              const sumRes = await fetch(sumUrl, {
                headers: { 'User-Agent': USER_AGENT, 'Cookie': session.cookie },
                signal: AbortSignal.timeout(6000),
              });
              if (sumRes.ok) {
                const sumJson = await sumRes.json();
                summary = sumJson.quoteSummary?.result?.[0] ?? null;
              }
            } catch {
              // ignore per-symbol summary failure
            }

            const fin = summary?.financialData;
            const stats = summary?.defaultKeyStatistics;
            const sumDet = summary?.summaryDetail;
            const prof = summary?.assetProfile;

            // Only scale statement figures to billions USD if financialCurrency is USD
            // (foreign GDRs like KSPI/KAP report statements in KZT while trading in USD)
            const isUsdStatements = !fin?.financialCurrency || fin.financialCurrency === 'USD';
            const toB = (val?: number | null) =>
              isUsdStatements && typeof val === 'number' && !isNaN(val) ? Math.round((val / 1e9) * 10) / 10 : null;

            const totalDebtRaw = fin?.totalDebt?.raw;
            const ebitdaRaw = fin?.ebitda?.raw;
            const debtEbitda =
              typeof totalDebtRaw === 'number' && typeof ebitdaRaw === 'number' && ebitdaRaw > 0
                ? Math.round((totalDebtRaw / ebitdaRaw) * 10) / 10
                : null;

            const cashB = toB(fin?.totalCash?.raw);
            const debtB = toB(totalDebtRaw);
            const netDebtB =
              cashB !== null && debtB !== null ? Math.round((debtB - cashB) * 10) / 10 : null;

            const ocfB = toB(fin?.operatingCashflow?.raw);
            const fcfB = toB(fin?.freeCashflow?.raw);
            const capexB =
              ocfB !== null && fcfB !== null && ocfB >= fcfB
                ? Math.round((ocfB - fcfB) * 10) / 10
                : null;

            const peRaw = sumDet?.trailingPE?.raw ?? v7Item?.trailingPE;
            const pegRaw = stats?.trailingPegRatio?.raw ?? stats?.pegRatio?.raw ?? v7Item?.pegRatio;
            const divRaw = sumDet?.trailingAnnualDividendYield?.raw ?? sumDet?.dividendYield?.raw ?? v7Item?.trailingAnnualDividendYield;

            return {
              symbol: orig,
              name: v7Item?.shortName || v7Item?.longName || orig,
              pe: typeof peRaw === 'number' ? Number(peRaw.toFixed(1)) : null,
              peg: typeof pegRaw === 'number' ? Number(pegRaw.toFixed(2)) : null,
              marketCap: sumDet?.marketCap?.raw ?? v7Item?.marketCap ?? null,
              dividendYield: typeof divRaw === 'number' ? divRaw : null,
              sector: prof?.sector ?? v7Item?.sector ?? null,
              grossMargin: typeof fin?.grossMargins?.raw === 'number' ? fin.grossMargins.raw : null,
              operatingMargin: typeof fin?.operatingMargins?.raw === 'number' ? fin.operatingMargins.raw : null,
              debtEbitda,
              roe: typeof fin?.returnOnEquity?.raw === 'number' ? fin.returnOnEquity.raw : null,
              revenueGrowthYoY: typeof fin?.revenueGrowth?.raw === 'number' ? fin.revenueGrowth.raw : null,
              fcf: fcfB,
              netDebt: netDebtB,
              cashEquivalents: cashB,
              totalDebt: debtB,
              revenue: toB(fin?.totalRevenue?.raw),
              netIncome: toB(stats?.netIncomeToCommon?.raw),
              operatingCashFlow: ocfB,
              capex: capexB,
            };
          })
        );

        return results;
      } catch {
        // Fall back below
      }
    }

    return symbols.map((s) => ({ symbol: s, name: s }));
  }

  async getHistorical(symbol: string, from: string, to: string): Promise<HistoricalBar[]> {
    try {
      const norm = this.normalizeSymbol(symbol);
      const url = `https://query1.finance.yahoo.com/v8/finance/chart/${norm}?interval=1d&range=5y`;
      const res = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(8000),
      });

      if (!res.ok) return [];

      const json = await res.json();
      const result = json.chart?.result?.[0];
      if (!result || !result.timestamp) return [];

      const timestamps: number[] = result.timestamp;
      const quotes = result.indicators?.quote?.[0];
      const adjclose = result.indicators?.adjclose?.[0]?.adjclose || quotes?.close;

      const bars: HistoricalBar[] = [];
      for (let i = 0; i < timestamps.length; i++) {
        const dateStr = new Date(timestamps[i] * 1000).toISOString().split('T')[0];
        if (dateStr >= from && dateStr <= to) {
          const close = quotes?.close?.[i] ?? 0;
          if (close > 0) {
            bars.push({
              date: dateStr,
              open: quotes?.open?.[i] ?? close,
              high: quotes?.high?.[i] ?? close,
              low: quotes?.low?.[i] ?? close,
              close,
              adjClose: adjclose?.[i] ?? close,
              volume: quotes?.volume?.[i] ?? 0,
            });
          }
        }
      }
      return bars;
    } catch {
      return [];
    }
  }

  async getOhlcvRange(symbol: string, range: string, interval: string): Promise<OhlcvResult> {
    const allowedIntervals = new Set(['5m', '15m', '1h', '1d', '1wk']);
    const safeInterval = allowedIntervals.has(interval) ? interval : '1d';
    let safeRange = range || '6mo';
    let limitationNote: string | undefined;

    // Yahoo Finance enforces intraday history caps (~60d for 5m/15m, ~730d for 1h)
    if ((safeInterval === '5m' || safeInterval === '15m') && ['6mo', '1y', '2y', '5y', 'max'].includes(safeRange)) {
      safeRange = '60d';
      limitationNote = `Внутридневной интервал ${safeInterval} на Yahoo Finance ограничен глубиной до 60 дней.`;
    } else if (safeInterval === '1h' && ['5y', 'max'].includes(safeRange)) {
      safeRange = '2y';
      limitationNote = 'Часовой таймфрейм 1h на Yahoo Finance ограничен глубиной до 2 лет.';
    }

    try {
      const norm = this.normalizeSymbol(symbol);
      const url = `https://query1.finance.yahoo.com/v8/finance/chart/${norm}?interval=${safeInterval}&range=${safeRange}`;
      const res = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(8000),
      });

      if (!res.ok) {
        return { bars: [], dataStatus: 'unknown', sourceTimestamp: null, currency: 'USD', limitationNote };
      }

      const json = await res.json();
      const result = json.chart?.result?.[0];
      if (!result || !result.timestamp) {
        return { bars: [], dataStatus: 'unknown', sourceTimestamp: null, currency: 'USD', limitationNote };
      }

      const meta = result.meta ?? {};
      const timestamps: number[] = result.timestamp;
      const quotes = result.indicators?.quote?.[0];
      const adjclose = result.indicators?.adjclose?.[0]?.adjclose || quotes?.close;

      const bars: HistoricalBar[] = [];
      for (let i = 0; i < timestamps.length; i++) {
        const ts = timestamps[i];
        const close = quotes?.close?.[i] ?? 0;
        if (close > 0) {
          bars.push({
            date: new Date(ts * 1000).toISOString().split('T')[0],
            timestampSec: ts,
            open: quotes?.open?.[i] ?? close,
            high: quotes?.high?.[i] ?? close,
            low: quotes?.low?.[i] ?? close,
            close,
            adjClose: adjclose?.[i] ?? close,
            volume: quotes?.volume?.[i] ?? 0,
          });
        }
      }

      const lastTs = timestamps.length > 0 ? timestamps[timestamps.length - 1] : null;
      return {
        bars,
        dataStatus: safeInterval === '1d' || safeInterval === '1wk' ? 'historical' : 'delayed',
        sourceTimestamp: typeof meta.regularMarketTime === 'number'
          ? new Date(meta.regularMarketTime * 1000).toISOString()
          : lastTs
            ? new Date(lastTs * 1000).toISOString()
            : null,
        currency: meta.currency || 'USD',
        limitationNote,
      };
    } catch {
      return { bars: [], dataStatus: 'unknown', sourceTimestamp: null, currency: 'USD', limitationNote };
    }
  }

  async getDividendYield(symbol: string): Promise<number | null> {
    const list = await this.getFundamentals([symbol]);
    return list[0]?.dividendYield ?? null;
  }
}
