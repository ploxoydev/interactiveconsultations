// ============================================================
// Mock Market Data Provider — for dev mode
// Returns realistic-looking fundamentals data
// ============================================================

import type { MarketDataProvider, QuoteData, FundamentalsData, HistoricalBar } from './provider';
import { MOCK_HISTORICAL } from '@/lib/mock-historical';

export const LATEST_QUOTES: Record<string, { price: number; changePct: number; name?: string }> = {
  NVDA: { price: 152.64, changePct: -7.52, name: 'NVIDIA Corporation' },
  AAPL: { price: 228.40, changePct: 0.85, name: 'Apple Inc.' },
  MSFT: { price: 422.50, changePct: 0.35, name: 'Microsoft Corporation' },
  GOOGL: { price: 176.80, changePct: -0.42, name: 'Alphabet Inc.' },
  AMZN: { price: 201.10, changePct: 1.12, name: 'Amazon.com Inc.' },
  TSLA: { price: 342.10, changePct: 3.80, name: 'Tesla, Inc.' },
  META: { price: 588.20, changePct: 1.45, name: 'Meta Platforms, Inc.' },
  AMD: { price: 142.50, changePct: -1.20, name: 'Advanced Micro Devices' },
  PLTR: { price: 65.40, changePct: 4.15, name: 'Palantir Technologies' },
  BRK_B: { price: 452.00, changePct: 0.15, name: 'Berkshire Hathaway' },
  'BRK-B': { price: 452.00, changePct: 0.15, name: 'Berkshire Hathaway' },
  JNJ: { price: 154.20, changePct: -0.15, name: 'Johnson & Johnson' },
  KO: { price: 64.80, changePct: 0.20, name: 'Coca-Cola Company' },
  SPY: { price: 585.00, changePct: 0.45, name: 'SPDR S&P 500 ETF' },
  QQQ: { price: 495.00, changePct: 0.65, name: 'Invesco QQQ Trust' },
  VTI: { price: 285.00, changePct: 0.40, name: 'Vanguard Total Stock Market' },
  TLT: { price: 92.50, changePct: -0.30, name: 'iShares 20+ Year Treasury Bond' },
  GLD: { price: 242.00, changePct: 0.80, name: 'SPDR Gold Shares' },
  KSPI: { price: 118.00, changePct: 1.25, name: 'Kaspi.kz' },
  KAP: { price: 38.50, changePct: -0.80, name: 'NAC Kazatomprom' },
  KZ_BONDS: { price: 1000.0, changePct: 0.05, name: 'Облигации Казахстана (22%)' },
};

export const MOCK_FUNDAMENTALS: Record<string, FundamentalsData> = {
  NVDA: {
    symbol: 'NVDA', name: 'NVIDIA Corporation', pe: 52.8, peg: 0.92,
    grossMargin: 0.751, operatingMargin: 0.623, debtEbitda: 0.25,
    dividendYield: 0.0003, marketCap: 3380000000000, sector: 'Technology',
    revenueHistory: [
      { year: 2022, revenue: 26974000000 }, { year: 2023, revenue: 60922000000 },
      { year: 2024, revenue: 130497000000 }, { year: 2025, revenue: 195000000000 },
    ],
  },
  AAPL: {
    symbol: 'AAPL', name: 'Apple Inc.', pe: 33.2, peg: 2.1,
    grossMargin: 0.462, operatingMargin: 0.312, debtEbitda: 1.1,
    dividendYield: 0.005, marketCap: 3480000000000, sector: 'Technology',
    revenueHistory: [
      { year: 2022, revenue: 394328000000 }, { year: 2023, revenue: 383285000000 },
      { year: 2024, revenue: 391035000000 }, { year: 2025, revenue: 420000000000 },
    ],
  },
  MSFT: {
    symbol: 'MSFT', name: 'Microsoft Corporation', pe: 34.1, peg: 2.2,
    grossMargin: 0.698, operatingMargin: 0.446, debtEbitda: 0.8,
    dividendYield: 0.0075, marketCap: 3140000000000, sector: 'Technology',
    revenueHistory: [
      { year: 2022, revenue: 198270000000 }, { year: 2023, revenue: 211915000000 },
      { year: 2024, revenue: 245120000000 }, { year: 2025, revenue: 285000000000 },
    ],
  },
  GOOGL: {
    symbol: 'GOOGL', name: 'Alphabet Inc.', pe: 23.4, peg: 1.15,
    grossMargin: 0.575, operatingMargin: 0.321, debtEbitda: 0.2,
    dividendYield: 0.0045, marketCap: 2180000000000, sector: 'Technology',
    revenueHistory: [
      { year: 2022, revenue: 282836000000 }, { year: 2023, revenue: 307394000000 },
      { year: 2024, revenue: 337800000000 }, { year: 2025, revenue: 375000000000 },
    ],
  },
  META: {
    symbol: 'META', name: 'Meta Platforms, Inc.', pe: 26.5, peg: 1.25,
    grossMargin: 0.812, operatingMargin: 0.405, debtEbitda: 0.5,
    dividendYield: 0.0035, marketCap: 1480000000000, sector: 'Technology',
    revenueHistory: [
      { year: 2022, revenue: 116609000000 }, { year: 2023, revenue: 134902000000 },
      { year: 2024, revenue: 161800000000 }, { year: 2025, revenue: 185000000000 },
    ],
  },
  AMD: {
    symbol: 'AMD', name: 'Advanced Micro Devices', pe: 42.0, peg: 1.10,
    grossMargin: 0.525, operatingMargin: 0.220, debtEbitda: 0.4,
    dividendYield: null, marketCap: 230000000000, sector: 'Technology',
    revenueHistory: [
      { year: 2022, revenue: 23601000000 }, { year: 2023, revenue: 22680000000 },
      { year: 2024, revenue: 25700000000 }, { year: 2025, revenue: 31000000000 },
    ],
  },
  PLTR: {
    symbol: 'PLTR', name: 'Palantir Technologies', pe: 85.0, peg: 2.4,
    grossMargin: 0.820, operatingMargin: 0.240, debtEbitda: 0.1,
    dividendYield: null, marketCap: 145000000000, sector: 'Technology',
    revenueHistory: [
      { year: 2022, revenue: 1906000000 }, { year: 2023, revenue: 2225000000 },
      { year: 2024, revenue: 2800000000 }, { year: 2025, revenue: 3500000000 },
    ],
  },
  TSLA: {
    symbol: 'TSLA', name: 'Tesla, Inc.', pe: 88.5, peg: 4.2,
    grossMargin: 0.178, operatingMargin: 0.082, debtEbitda: 0.4,
    dividendYield: null, marketCap: 1090000000000, sector: 'Consumer Cyclical',
    revenueHistory: [
      { year: 2022, revenue: 81462000000 }, { year: 2023, revenue: 96773000000 },
      { year: 2024, revenue: 99700000000 }, { year: 2025, revenue: 118000000000 },
    ],
  },
  AMZN: {
    symbol: 'AMZN', name: 'Amazon.com Inc.', pe: 42.1, peg: 1.4,
    grossMargin: 0.489, operatingMargin: 0.106, debtEbitda: 0.9,
    dividendYield: null, marketCap: 2300000000000, sector: 'Consumer Cyclical',
    revenueHistory: [
      { year: 2022, revenue: 514000000000 }, { year: 2023, revenue: 574800000000 },
      { year: 2024, revenue: 638000000000 }, { year: 2025, revenue: 710000000000 },
    ],
  },
  JNJ: {
    symbol: 'JNJ', name: 'Johnson & Johnson', pe: 15.8, peg: 2.5,
    grossMargin: 0.693, operatingMargin: 0.251, debtEbitda: 1.8,
    dividendYield: 0.032, marketCap: 380000000000, sector: 'Healthcare',
    revenueHistory: [
      { year: 2022, revenue: 93775000000 }, { year: 2023, revenue: 85159000000 },
      { year: 2024, revenue: 88800000000 }, { year: 2025, revenue: 91500000000 },
    ],
  },
  KO: {
    symbol: 'KO', name: 'Coca-Cola Company', pe: 24.3, peg: 3.2,
    grossMargin: 0.602, operatingMargin: 0.286, debtEbitda: 2.9,
    dividendYield: 0.029, marketCap: 270000000000, sector: 'Consumer Defensive',
    revenueHistory: [
      { year: 2022, revenue: 43004000000 }, { year: 2023, revenue: 45754000000 },
      { year: 2024, revenue: 47200000000 }, { year: 2025, revenue: 48500000000 },
    ],
  },
  'BRK-B': {
    symbol: 'BRK-B', name: 'Berkshire Hathaway Inc.', pe: 10.2, peg: 1.5,
    grossMargin: 0.387, operatingMargin: 0.198, debtEbitda: 1.1,
    dividendYield: null, marketCap: 1050000000000, sector: 'Financial Services',
    revenueHistory: [
      { year: 2022, revenue: 302089000000 }, { year: 2023, revenue: 364482000000 },
      { year: 2024, revenue: 380000000000 }, { year: 2025, revenue: 395000000000 },
    ],
  },
  F: {
    symbol: 'F', name: 'Ford Motor Company', pe: 6.8, peg: 0.7,
    grossMargin: 0.112, operatingMargin: 0.038, debtEbitda: 4.2,
    dividendYield: 0.056, marketCap: 42000000000, sector: 'Consumer Cyclical',
    revenueHistory: [
      { year: 2022, revenue: 158057000000 }, { year: 2023, revenue: 176191000000 },
      { year: 2024, revenue: 185000000000 }, { year: 2025, revenue: 178000000000 },
    ],
  },
  SPY: {
    symbol: 'SPY', name: 'SPDR S&P 500 ETF', pe: 22.5, peg: null,
    grossMargin: null, operatingMargin: null, debtEbitda: null,
    dividendYield: 0.013, marketCap: null, sector: 'ETF',
  },
  QQQ: {
    symbol: 'QQQ', name: 'Invesco QQQ Trust', pe: 28.7, peg: null,
    grossMargin: null, operatingMargin: null, debtEbitda: null,
    dividendYield: 0.006, marketCap: null, sector: 'ETF',
  },
  VTI: {
    symbol: 'VTI', name: 'Vanguard Total Stock Market', pe: 21.8, peg: null,
    grossMargin: null, operatingMargin: null, debtEbitda: null,
    dividendYield: 0.013, marketCap: null, sector: 'ETF',
  },
  TLT: {
    symbol: 'TLT', name: 'iShares 20+ Year Treasury Bond', pe: null, peg: null,
    grossMargin: null, operatingMargin: null, debtEbitda: null,
    dividendYield: 0.042, marketCap: null, sector: 'Bond ETF',
  },
  GLD: {
    symbol: 'GLD', name: 'SPDR Gold Shares', pe: null, peg: null,
    grossMargin: null, operatingMargin: null, debtEbitda: null,
    dividendYield: null, marketCap: null, sector: 'Commodity ETF',
  },
  JEPI: {
    symbol: 'JEPI', name: 'JPMorgan Equity Premium Income', pe: null, peg: null,
    grossMargin: null, operatingMargin: null, debtEbitda: null,
    dividendYield: 0.078, marketCap: null, sector: 'Income ETF',
  },
  IWM: {
    symbol: 'IWM', name: 'iShares Russell 2000 ETF', pe: 24.1, peg: null,
    grossMargin: null, operatingMargin: null, debtEbitda: null,
    dividendYield: 0.012, marketCap: null, sector: 'ETF',
  },
};

export class MockMarketProvider implements MarketDataProvider {
  readonly name = 'mock';

  async getQuotes(symbols: string[]): Promise<QuoteData[]> {
    return symbols.map(s => {
      const upper = s.toUpperCase().trim();
      const latest = LATEST_QUOTES[upper];
      const fund = MOCK_FUNDAMENTALS[upper];
      const hist = MOCK_HISTORICAL[upper];
      const lastPrice = latest ? latest.price : (hist ? hist[hist.length - 1].close : 145.20);
      const changePct = latest ? latest.changePct : 0.75;

      return {
        symbol: upper,
        price: lastPrice,
        changePct,
        name: latest?.name ?? fund?.name ?? upper,
        sector: fund?.sector ?? 'Technology',
      };
    });
  }

  async getFundamentals(symbols: string[]): Promise<FundamentalsData[]> {
    return symbols.map(s => {
      const upper = s.toUpperCase().trim();
      if (MOCK_FUNDAMENTALS[upper]) return MOCK_FUNDAMENTALS[upper];
      const latest = LATEST_QUOTES[upper];
      return {
        symbol: upper,
        name: latest?.name ?? upper,
        pe: 28.5,
        peg: 1.25,
        grossMargin: 0.52,
        operatingMargin: 0.24,
        debtEbitda: 1.1,
        dividendYield: 0.015,
        marketCap: 120000000000,
        sector: 'Technology',
        revenueHistory: [
          { year: 2022, revenue: 15000000000 },
          { year: 2023, revenue: 18500000000 },
          { year: 2024, revenue: 22000000000 },
          { year: 2025, revenue: 26500000000 },
        ],
      };
    });
  }

  async getHistorical(symbol: string, from: string, to: string): Promise<HistoricalBar[]> {
    const data = MOCK_HISTORICAL[symbol];
    if (!data) return [];
    return data
      .filter(p => p.date >= from && p.date <= to)
      .map(p => ({
        date: p.date,
        open: p.close * 0.998,
        high: p.close * 1.01,
        low: p.close * 0.99,
        close: p.close,
        adjClose: p.close,
      }));
  }
}

/**
 * Get the right market data provider based on env
 */
export function getMarketProvider(): MarketDataProvider {
  if (process.env.USE_OFFLINE_MOCK === 'true') {
    return new MockMarketProvider();
  }
  if (process.env.MARKET_DATA_API_KEY && process.env.MARKET_DATA_API_KEY !== 'placeholder-fmp-key') {
    // Dynamic import to avoid bundling FMP in client
    const { FMPProvider } = require('./fmp-provider');
    return new FMPProvider(process.env.MARKET_DATA_API_KEY);
  }
  // Default: Real live market data (Yahoo Finance) with smart fallbacks
  const { HybridLiveMarketProvider } = require('./hybrid-provider');
  return new HybridLiveMarketProvider();
}
