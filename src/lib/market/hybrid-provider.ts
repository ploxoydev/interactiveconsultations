// ============================================================
// Hybrid Live Market Provider
// Combines real-time quotes, P/E, PEG, dividend yields, and market cap
// from Yahoo Finance with comprehensive financial history.
// 100% free, no API keys needed!
// ============================================================

import type { MarketDataProvider, QuoteData, FundamentalsData, HistoricalBar, OhlcvResult } from './provider';
import { YahooFinanceProvider } from './yahoo-provider';
import { MockMarketProvider, MOCK_FUNDAMENTALS } from './mock-provider';

export class HybridLiveMarketProvider implements MarketDataProvider {
  readonly name = 'Yahoo Finance (Delayed / Research) + Fundamentals';
  private live = new YahooFinanceProvider();
  private fallback = new MockMarketProvider();

  async getQuotes(symbols: string[]): Promise<QuoteData[]> {
    try {
      const quotes = await this.live.getQuotes(symbols);
      const valid = quotes.filter((q) => q.price > 0);
      if (valid.length > 0) {
        const fallbacks = await this.fallback.getQuotes(symbols);
        return quotes.map((q, i) =>
          q.price > 0
            ? { ...q, dataStatus: q.dataStatus ?? 'delayed' }
            : { ...(fallbacks[i] || q), dataStatus: 'demo' as const }
        );
      }
    } catch {
      // Fallback to mock on total network failure
    }
    const demos = await this.fallback.getQuotes(symbols);
    return demos.map((d) => ({ ...d, dataStatus: 'demo' as const }));
  }

  async getFundamentals(symbols: string[]): Promise<FundamentalsData[]> {
    try {
      const liveData = await this.live.getFundamentals(symbols);
      const liveMap = new Map(liveData.map(d => [d.symbol.toUpperCase(), d]));

      return symbols.map(s => {
        const key = s.toUpperCase();
        const l = liveMap.get(key);
        const m = MOCK_FUNDAMENTALS[s] || MOCK_FUNDAMENTALS[key] || { symbol: s, name: s };

        return {
          symbol: s,
          name: l?.name || m.name || s,
          // Prioritize real-time live metrics from Yahoo Finance, falling back to curated mock metrics
          pe: l?.pe ?? m.pe ?? null,
          peg: l?.peg ?? m.peg ?? null,
          marketCap: l?.marketCap ?? m.marketCap ?? null,
          dividendYield: l?.dividendYield ?? m.dividendYield ?? null,
          sector: l?.sector ?? m.sector ?? null,
          grossMargin: l?.grossMargin ?? m.grossMargin ?? null,
          operatingMargin: l?.operatingMargin ?? m.operatingMargin ?? null,
          debtEbitda: l?.debtEbitda ?? m.debtEbitda ?? null,
          roe: l?.roe ?? null,
          revenueGrowthYoY: l?.revenueGrowthYoY ?? null,
          fcf: l?.fcf ?? null,
          netDebt: l?.netDebt ?? null,
          cashEquivalents: l?.cashEquivalents ?? null,
          totalDebt: l?.totalDebt ?? null,
          revenue: l?.revenue ?? null,
          netIncome: l?.netIncome ?? null,
          operatingCashFlow: l?.operatingCashFlow ?? null,
          capex: l?.capex ?? null,
          revenueHistory: m.revenueHistory ?? [],
          dataStatus: l && (l.pe !== null || l.marketCap !== null) ? ('delayed' as const) : ('demo' as const),
        };
      });
    } catch {
      const demos = await this.fallback.getFundamentals(symbols);
      return demos.map((d) => ({ ...d, dataStatus: 'demo' as const }));
    }
  }

  async getOhlcvRange(symbol: string, range: string, interval: string): Promise<OhlcvResult> {
    try {
      const res = await this.live.getOhlcvRange(symbol, range, interval);
      if (res.bars.length > 0) return res;
    } catch {
      // Fallback to historical mock series
    }
    const to = new Date().toISOString().split('T')[0];
    const fromDate = new Date();
    fromDate.setFullYear(fromDate.getFullYear() - 2);
    const bars = await this.fallback.getHistorical(symbol, fromDate.toISOString().split('T')[0], to);
    return {
      bars,
      dataStatus: 'demo',
      sourceTimestamp: null,
      currency: 'USD',
      limitationNote: 'Использованы демонстрационные исторические свечи (внешний источник недоступен).',
    };
  }

  async getHistorical(symbol: string, from: string, to: string): Promise<HistoricalBar[]> {
    try {
      const bars = await this.live.getHistorical(symbol, from, to);
      if (bars.length > 0) return bars;
    } catch {
      // Fallback
    }
    return this.fallback.getHistorical(symbol, from, to);
  }

  async getDividendYield(symbol: string): Promise<number | null> {
    return this.live.getDividendYield(symbol);
  }
}
