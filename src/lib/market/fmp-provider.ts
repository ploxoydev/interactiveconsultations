// ============================================================
// FMP (Financial Modeling Prep) Provider
// Implements MarketDataProvider interface
// ============================================================

import type { MarketDataProvider, QuoteData, FundamentalsData, HistoricalBar } from './provider';

const FMP_BASE = 'https://financialmodelingprep.com/api/v3';

export class FMPProvider implements MarketDataProvider {
  readonly name = 'fmp';
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async getQuotes(symbols: string[]): Promise<QuoteData[]> {
    if (symbols.length === 0) return [];
    const url = `${FMP_BASE}/quote/${symbols.join(',')}?apikey=${this.apiKey}`;
    const res = await fetch(url, { next: { revalidate: 300 } });
    if (!res.ok) throw new Error(`FMP quotes error: ${res.status}`);
    
    const data = await res.json();
    return (data as any[]).map(q => ({
      symbol: q.symbol,
      price: q.price ?? 0,
      changePct: q.changesPercentage ?? 0,
      name: q.name ?? q.symbol,
      sector: q.sector,
    }));
  }

  async getFundamentals(symbols: string[]): Promise<FundamentalsData[]> {
    const results: FundamentalsData[] = [];
    
    // FMP allows batch profile but fundamentals are per-symbol
    for (const symbol of symbols) {
      try {
        const [profileRes, ratiosRes, incomeRes] = await Promise.all([
          fetch(`${FMP_BASE}/profile/${symbol}?apikey=${this.apiKey}`),
          fetch(`${FMP_BASE}/ratios-ttm/${symbol}?apikey=${this.apiKey}`),
          fetch(`${FMP_BASE}/income-statement/${symbol}?limit=5&apikey=${this.apiKey}`),
        ]);

        const profile = profileRes.ok ? (await profileRes.json())[0] : null;
        const ratios = ratiosRes.ok ? (await ratiosRes.json())[0] : null;
        const incomeStatements = incomeRes.ok ? await incomeRes.json() : [];

        const revenueHistory = (incomeStatements as any[])
          .map((s: any) => ({
            year: parseInt(s.calendarYear || s.date?.substring(0, 4)),
            revenue: s.revenue ?? 0,
          }))
          .filter((r: any) => !isNaN(r.year))
          .reverse();

        results.push({
          symbol,
          pe: profile?.pe ?? ratios?.peRatioTTM ?? null,
          peg: ratios?.pegRatioTTM ?? null,
          grossMargin: ratios?.grossProfitMarginTTM ?? profile?.grossMargin ?? null,
          operatingMargin: ratios?.operatingProfitMarginTTM ?? null,
          debtEbitda: ratios?.debtRatioTTM ?? null, // Approximate
          dividendYield: profile?.lastDiv ? (profile.lastDiv / (profile.price || 1)) : null,
          revenueHistory,
          marketCap: profile?.mktCap ?? null,
          sector: profile?.sector ?? null,
          name: profile?.companyName ?? symbol,
        });
      } catch (err) {
        results.push({ symbol, name: symbol });
      }
    }

    return results;
  }

  async getHistorical(symbol: string, from: string, to: string): Promise<HistoricalBar[]> {
    const url = `${FMP_BASE}/historical-price-full/${symbol}?from=${from}&to=${to}&apikey=${this.apiKey}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`FMP historical error: ${res.status}`);
    
    const data = await res.json();
    const bars = (data.historical || []) as any[];
    
    return bars
      .map((b: any) => ({
        date: b.date,
        open: b.open,
        high: b.high,
        low: b.low,
        close: b.close,
        adjClose: b.adjClose ?? b.close,
        volume: b.volume,
      }))
      .reverse(); // FMP returns newest first
  }
}

/**
 * Create FMP provider from env
 */
export function createFMPProvider(): FMPProvider | null {
  const apiKey = process.env.MARKET_DATA_API_KEY;
  if (!apiKey || apiKey === 'placeholder-fmp-key') return null;
  return new FMPProvider(apiKey);
}
