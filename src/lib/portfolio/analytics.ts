import { cagr, annualizedVolatility, sharpeFromDailyReturns, yearsBetween } from '@/lib/calculations/metrics';
import { maxDrawdown } from '@/lib/calculations/drawdown';
import type { PricePoint } from '@/lib/calculations/portfolio';

export interface HistoricalPortfolioMetrics {
  symbols: string[];
  tradingDays: number;
  startDate: string | null;
  endDate: string | null;
  totalReturnPct: number;
  cagrPct: number;
  annualVolatilityPct: number;
  maxDrawdownPct: number;
  sharpeRatio: number;
  hhiConcentration: number; // 0..1
  effectiveBets: number;
  equityCurve: { date: string; value: number }[];
  correlationMatrix: number[][]; // NxN matching `symbols`
}

export function pearsonCorrelation(xs: number[], ys: number[]): number {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) return 0;

  let sumX = 0;
  let sumY = 0;
  for (let i = 0; i < n; i++) {
    sumX += xs[i];
    sumY += ys[i];
  }
  const meanX = sumX / n;
  const meanY = sumY / n;

  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }

  const denom = Math.sqrt(denX * denY);
  if (denom === 0) return 0;
  return Math.max(-1, Math.min(1, num / denom));
}

export function computeHistoricalPortfolioAnalytics(
  seriesBySymbol: Record<string, PricePoint[]>,
  weightsMap: Record<string, number>,
  riskFreeRate = 0.045
): HistoricalPortfolioMetrics {
  const activeSymbols = Object.keys(seriesBySymbol).filter(
    (s) => (weightsMap[s] ?? 0) > 0 && (seriesBySymbol[s]?.length ?? 0) >= 2
  );

  if (activeSymbols.length === 0) {
    return {
      symbols: [],
      tradingDays: 0,
      startDate: null,
      endDate: null,
      totalReturnPct: 0,
      cagrPct: 0,
      annualVolatilityPct: 0,
      maxDrawdownPct: 0,
      sharpeRatio: 0,
      hhiConcentration: 0,
      effectiveBets: 0,
      equityCurve: [],
      correlationMatrix: [],
    };
  }

  // Normalize weights across available historical symbols
  const rawTotal = activeSymbols.reduce((acc, s) => acc + (weightsMap[s] ?? 0), 0);
  const normWeights = activeSymbols.map((s) => (rawTotal > 0 ? (weightsMap[s] ?? 0) / rawTotal : 1 / activeSymbols.length));

  const hhi = normWeights.reduce((acc, w) => acc + w * w, 0);
  const effectiveBets = hhi > 0 ? 1 / hhi : 0;

  // Align common dates across all active symbols
  const dateMaps = activeSymbols.map((s) => new Map(seriesBySymbol[s].map((pt) => [pt.date, pt.close])));
  const commonDates = seriesBySymbol[activeSymbols[0]]
    .map((pt) => pt.date)
    .filter((d) => dateMaps.every((m) => m.has(d)))
    .sort();

  if (commonDates.length < 2) {
    return {
      symbols: activeSymbols,
      tradingDays: commonDates.length,
      startDate: commonDates[0] ?? null,
      endDate: commonDates[commonDates.length - 1] ?? null,
      totalReturnPct: 0,
      cagrPct: 0,
      annualVolatilityPct: 0,
      maxDrawdownPct: 0,
      sharpeRatio: 0,
      hhiConcentration: Number(hhi.toFixed(3)),
      effectiveBets: Number(effectiveBets.toFixed(2)),
      equityCurve: [],
      correlationMatrix: activeSymbols.map((_, i) => activeSymbols.map((__, j) => (i === j ? 1 : 0))),
    };
  }

  // Per-asset daily return vectors
  const assetDailyReturns: number[][] = activeSymbols.map((_, idx) => {
    const map = dateMaps[idx];
    const rets: number[] = [];
    for (let t = 1; t < commonDates.length; t++) {
      const prev = map.get(commonDates[t - 1])!;
      const curr = map.get(commonDates[t])!;
      rets.push(prev > 0 ? (curr - prev) / prev : 0);
    }
    return rets;
  });

  // Portfolio daily returns & cumulative curve (base = 100)
  const portDailyReturns: number[] = [];
  const equityCurve: { date: string; value: number }[] = [{ date: commonDates[0], value: 100 }];
  let currentVal = 100;

  for (let t = 0; t < commonDates.length - 1; t++) {
    let dayRet = 0;
    for (let i = 0; i < activeSymbols.length; i++) {
      dayRet += assetDailyReturns[i][t] * normWeights[i];
    }
    portDailyReturns.push(dayRet);
    currentVal = currentVal * (1 + dayRet);
    equityCurve.push({ date: commonDates[t + 1], value: Number(currentVal.toFixed(2)) });
  }

  const startDate = commonDates[0];
  const endDate = commonDates[commonDates.length - 1];
  const years = Math.max(1 / 252, yearsBetween(startDate, endDate));
  const totalReturnPct = (currentVal / 100 - 1) * 100;
  const cagrPct = cagr(100, currentVal, years) * 100;
  const annualVolatilityPct = annualizedVolatility(portDailyReturns) * 100;
  const maxDrawdownPct = maxDrawdown(equityCurve) * 100;
  const sharpe = sharpeFromDailyReturns(portDailyReturns, riskFreeRate);

  const correlationMatrix = activeSymbols.map((_, i) =>
    activeSymbols.map((__, j) =>
      i === j ? 1 : Number(pearsonCorrelation(assetDailyReturns[i], assetDailyReturns[j]).toFixed(2))
    )
  );

  return {
    symbols: activeSymbols,
    tradingDays: commonDates.length,
    startDate,
    endDate,
    totalReturnPct: Number(totalReturnPct.toFixed(2)),
    cagrPct: Number(cagrPct.toFixed(2)),
    annualVolatilityPct: Number(annualVolatilityPct.toFixed(2)),
    maxDrawdownPct: Number(maxDrawdownPct.toFixed(2)),
    sharpeRatio: Number(sharpe.toFixed(2)),
    hhiConcentration: Number(hhi.toFixed(3)),
    effectiveBets: Number(effectiveBets.toFixed(2)),
    equityCurve,
    correlationMatrix,
  };
}
