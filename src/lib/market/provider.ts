// ============================================================
// Market Data Provider — абстракция для замены API
// ============================================================

export type DataStatus = 'delayed' | 'historical' | 'demo' | 'simulated' | 'unknown';

export interface DataProvenance {
  provider: string;
  dataStatus: DataStatus;
  sourceTimestamp: string | null;
  retrievedAt: string;
  cacheAgeSeconds: number;
  currency: string;
  isStaleFallback: boolean;
  refreshIntervalSeconds: number;
  limitationNote?: string;
  disclaimer: string;
}

export interface QuoteData {
  symbol: string;
  price: number;
  changePct: number;
  name: string;
  sector?: string;
  currency?: string;
  sourceTimestamp?: string | null;
  dataStatus?: DataStatus;
}

export interface FundamentalsData {
  symbol: string;
  pe?: number | null;
  peg?: number | null;
  grossMargin?: number | null;
  operatingMargin?: number | null;
  debtEbitda?: number | null;
  roe?: number | null;
  dividendYield?: number | null;
  revenueGrowthYoY?: number | null;
  fcf?: number | null; // in billions USD
  netDebt?: number | null; // in billions USD
  cashEquivalents?: number | null; // in billions USD
  totalDebt?: number | null; // in billions USD
  revenue?: number | null; // in billions USD
  netIncome?: number | null; // in billions USD
  operatingCashFlow?: number | null; // in billions USD
  capex?: number | null; // in billions USD
  revenueHistory?: { year: number; revenue: number }[];
  marketCap?: number | null;
  sector?: string | null;
  name?: string | null;
  dataStatus?: DataStatus;
}

export interface HistoricalBar {
  date: string;
  timestampSec?: number;
  open: number;
  high: number;
  low: number;
  close: number;
  adjClose: number;
  volume?: number;
}

export interface OhlcvResult {
  bars: HistoricalBar[];
  dataStatus: DataStatus;
  sourceTimestamp: string | null;
  currency: string;
  limitationNote?: string;
}

export interface MarketDataProvider {
  /** Provider identifier */
  readonly name: string;

  /** Get delayed/research quotes */
  getQuotes(symbols: string[]): Promise<QuoteData[]>;

  /** Get fundamental data for symbols */
  getFundamentals(symbols: string[]): Promise<FundamentalsData[]>;

  /** Get historical daily bars */
  getHistorical(symbol: string, from: string, to: string): Promise<HistoricalBar[]>;

  /** Get OHLCV series for arbitrary range & interval */
  getOhlcvRange?(symbol: string, range: string, interval: string): Promise<OhlcvResult>;

  /** Get dividend yield */
  getDividendYield?(symbol: string): Promise<number | null>;
}
