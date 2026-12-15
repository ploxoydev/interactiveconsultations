// ============================================================
// Mock historical data generator
// Generates realistic-looking price data for dev mode
// In production, use scripts/fetch-history.ts to get real data
// ============================================================

import type { PricePoint } from './calculations/portfolio';
import { findPeakAndTrough } from './calculations/drawdown';

/**
 * Generate mock price data with realistic characteristics:
 * - Drift (trend)
 * - Volatility (random daily moves)
 * - Crisis events (sharp drops with recovery)
 */
function generatePriceSeries(
  startDate: string,
  endDate: string,
  startPrice: number,
  annualDrift: number,    // e.g. 0.10 for +10% per year
  dailyVol: number,       // e.g. 0.015 for 1.5% daily
  crisisEvents?: { date: string; dropPct: number; recoveryDays: number }[],
  seed: number = 42,
): PricePoint[] {
  // Simple seeded PRNG
  let state = seed;
  function random(): number {
    state |= 0;
    state = (state + 0x6D2B79F5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function normalRandom(): number {
    const u1 = random();
    const u2 = random();
    return Math.sqrt(-2 * Math.log(Math.max(u1, 1e-10))) * Math.cos(2 * Math.PI * u2);
  }

  const start = new Date(startDate);
  const end = new Date(endDate);
  const dailyDrift = annualDrift / 252;
  const result: PricePoint[] = [];
  let price = startPrice;

  // Build crisis map
  const crisisMap = new Map<string, { dropPct: number; recoveryDays: number }>();
  crisisEvents?.forEach(c => crisisMap.set(c.date, c));

  let inCrisis = false;
  let crisisDay = 0;
  let crisisDropPerDay = 0;
  let crisisRecoveryPerDay = 0;
  let crisisDropDays = 0;
  let crisisRecoveryDays = 0;

  const current = new Date(start);
  while (current <= end) {
    // Skip weekends
    const dow = current.getDay();
    if (dow === 0 || dow === 6) {
      current.setDate(current.getDate() + 1);
      continue;
    }

    const dateStr = current.toISOString().slice(0, 10);

    // Check for crisis event
    const crisis = crisisMap.get(dateStr);
    if (crisis && !inCrisis) {
      inCrisis = true;
      crisisDay = 0;
      crisisDropDays = Math.round(crisis.recoveryDays * 0.3); // 30% of time is dropping
      crisisRecoveryDays = crisis.recoveryDays - crisisDropDays;
      crisisDropPerDay = crisis.dropPct / crisisDropDays;
      crisisRecoveryPerDay = Math.abs(crisis.dropPct) / crisisRecoveryDays * 1.1; // Overshoot slightly
    }

    if (inCrisis) {
      if (crisisDay < crisisDropDays) {
        // Dropping phase
        price *= (1 + crisisDropPerDay / 100 + normalRandom() * dailyVol * 0.5);
      } else if (crisisDay < crisisDropDays + crisisRecoveryDays) {
        // Recovery phase
        price *= (1 + crisisRecoveryPerDay / 100 + normalRandom() * dailyVol * 0.3);
      } else {
        inCrisis = false;
      }
      crisisDay++;
    } else {
      // Normal day
      price *= (1 + dailyDrift + normalRandom() * dailyVol);
    }

    // Keep price positive
    price = Math.max(price, 0.01);

    result.push({
      date: dateStr,
      close: Math.round(price * 100) / 100,
    });

    current.setDate(current.getDate() + 1);
  }

  return result;
}

// ============================================================
// Pre-generated mock data for key assets
// Covers COVID-2020 and Tariff-2025 periods
// ============================================================

/** Full period: 2019-01-01 to 2026-06-30 */
const MOCK_START = '2019-01-01';
const MOCK_END = '2026-06-30';

const COVID_CRISIS = { date: '2020-02-20', dropPct: -34, recoveryDays: 120 };
const TARIFF_CRISIS = { date: '2025-02-20', dropPct: -19, recoveryDays: 70 };

export const MOCK_HISTORICAL: Record<string, PricePoint[]> = {
  SPY: generatePriceSeries(MOCK_START, MOCK_END, 260, 0.11, 0.012, [COVID_CRISIS, TARIFF_CRISIS], 100),
  QQQ: generatePriceSeries(MOCK_START, MOCK_END, 165, 0.15, 0.015, [COVID_CRISIS, TARIFF_CRISIS], 200),
  VTI: generatePriceSeries(MOCK_START, MOCK_END, 140, 0.11, 0.012, [COVID_CRISIS, TARIFF_CRISIS], 300),
  IWM: generatePriceSeries(MOCK_START, MOCK_END, 148, 0.08, 0.016, [COVID_CRISIS, TARIFF_CRISIS], 400),
  TLT: generatePriceSeries(MOCK_START, MOCK_END, 122, 0.02, 0.009, [], 500),
  IEF: generatePriceSeries(MOCK_START, MOCK_END, 106, 0.015, 0.005, [], 600),
  GLD: generatePriceSeries(MOCK_START, MOCK_END, 122, 0.08, 0.008, [], 700),
  SHY: generatePriceSeries(MOCK_START, MOCK_END, 84, 0.02, 0.001, [], 800),
  AAPL: generatePriceSeries(MOCK_START, MOCK_END, 39, 0.25, 0.018, [COVID_CRISIS, TARIFF_CRISIS], 900),
  NVDA: generatePriceSeries(MOCK_START, MOCK_END, 35, 0.40, 0.025, [COVID_CRISIS, TARIFF_CRISIS], 1000),
  AMZN: generatePriceSeries(MOCK_START, MOCK_END, 83, 0.20, 0.019, [COVID_CRISIS, TARIFF_CRISIS], 1100),
  KO: generatePriceSeries(MOCK_START, MOCK_END, 47, 0.06, 0.010, [COVID_CRISIS, TARIFF_CRISIS], 1200),
  JNJ: generatePriceSeries(MOCK_START, MOCK_END, 128, 0.05, 0.010, [COVID_CRISIS, TARIFF_CRISIS], 1300),
  'BRK-B': generatePriceSeries(MOCK_START, MOCK_END, 205, 0.12, 0.012, [COVID_CRISIS, TARIFF_CRISIS], 1400),
  F: generatePriceSeries(MOCK_START, MOCK_END, 8.5, 0.05, 0.022, [COVID_CRISIS, TARIFF_CRISIS], 1500),
  JEPI: generatePriceSeries('2020-05-20', MOCK_END, 50, 0.04, 0.008, [TARIFF_CRISIS], 1600),
  JEPQ: generatePriceSeries('2022-05-01', MOCK_END, 50, 0.06, 0.012, [TARIFF_CRISIS], 1700),
  SGOV: generatePriceSeries('2022-05-01', MOCK_END, 100, 0.045, 0.001, [], 1800),
  // Leveraged ETFs for volatility decay demo
  SPXL: generatePriceSeries(MOCK_START, MOCK_END, 45, 0.25, 0.036, [
    { date: '2020-02-20', dropPct: -70, recoveryDays: 180 },
    { date: '2025-02-20', dropPct: -45, recoveryDays: 100 },
  ], 1900),
  TQQQ: generatePriceSeries(MOCK_START, MOCK_END, 20, 0.35, 0.045, [
    { date: '2020-02-20', dropPct: -68, recoveryDays: 160 },
    { date: '2025-02-20', dropPct: -50, recoveryDays: 100 },
  ], 2000),
};

/**
 * Get historical data for a symbol (mock in dev, file-based in prod)
 */
export function getHistoricalData(symbol: string): PricePoint[] | null {
  return MOCK_HISTORICAL[symbol] ?? null;
}

/**
 * Get historical data for a date range
 */
export function getHistoricalDataRange(
  symbol: string,
  startDate: string,
  endDate: string,
): PricePoint[] | null {
  const data = getHistoricalData(symbol);
  if (!data) return null;
  return data.filter(p => p.date >= startDate && p.date <= endDate);
}

/**
 * Get available symbols
 */
export function getAvailableSymbols(): string[] {
  return Object.keys(MOCK_HISTORICAL);
}

/**
 * Get crash scenario data with actual peak/trough determined from data
 */
export function getCrashScenarioData(scenarioId: string): {
  id: string;
  name: string;
  peakDate: string;
  troughDate: string;
  drawdownPct: number;
  recoveryDate: string | null;
  data: Record<string, PricePoint[]>;
} | null {
  const scenarios: Record<string, { name: string; startDate: string; endDate: string; symbols: string[] }> = {
    'covid-2020': {
      name: 'COVID-обвал 2020',
      startDate: '2019-12-01',
      endDate: '2020-12-31',
      symbols: ['SPY', 'QQQ', 'TLT', 'GLD', 'AAPL', 'NVDA', 'VTI', 'IWM'],
    },
    'tariff-2025': {
      name: 'Тарифная просадка 2025',
      startDate: '2024-12-01',
      endDate: '2025-12-31',
      symbols: ['SPY', 'QQQ', 'TLT', 'GLD', 'AAPL', 'NVDA', 'VTI', 'IWM'],
    },
    'financial-crisis-2008': {
      name: 'Финансовый кризис 2008',
      startDate: '2007-06-01',
      endDate: '2010-06-30',
      symbols: ['SPY'],
    },
    'rate-hike-2022': {
      name: 'Ставки и инфляция 2022',
      startDate: '2021-11-01',
      endDate: '2023-06-30',
      symbols: ['SPY', 'QQQ', 'TLT', 'GLD'],
    },
  };

  const scenario = scenarios[scenarioId];
  if (!scenario) return null;

  const data: Record<string, PricePoint[]> = {};
  for (const symbol of scenario.symbols) {
    const range = getHistoricalDataRange(symbol, scenario.startDate, scenario.endDate);
    if (range && range.length > 0) {
      data[symbol] = range;
    }
  }

  // Determine peak and trough from SPY data
  const spyData = data['SPY'];
  if (!spyData || spyData.length < 2) return null;

  const values = spyData.map(p => ({ date: p.date, value: p.close }));
  const pt = findPeakAndTrough(values);
  if (!pt) return null;

  // Find recovery date
  const troughIdx = values.findIndex(v => v.date === pt.troughDate);
  let recoveryDate: string | null = null;
  if (troughIdx >= 0) {
    for (let i = troughIdx + 1; i < values.length; i++) {
      if (values[i].value >= pt.peakValue) {
        recoveryDate = values[i].date;
        break;
      }
    }
  }

  return {
    id: scenarioId,
    name: scenario.name,
    peakDate: pt.peakDate,
    troughDate: pt.troughDate,
    drawdownPct: pt.drawdownPct,
    recoveryDate,
    data,
  };
}
