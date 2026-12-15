// ============================================================
// Portfolio calculations — returns, weighted returns, annualized
// All functions are pure, no side effects
// ============================================================

export interface PricePoint {
  date: string;    // YYYY-MM-DD
  close: number;
}

export interface AssetWeight {
  symbol: string;
  weight: number;  // 0-1, sum of weights should be 1
}

/**
 * Simple return: (endPrice - startPrice) / startPrice
 */
export function simpleReturn(startPrice: number, endPrice: number): number {
  if (startPrice <= 0) return 0;
  return (endPrice - startPrice) / startPrice;
}

/**
 * Daily returns from price series
 */
export function dailyReturns(prices: PricePoint[]): { date: string; return_pct: number }[] {
  if (prices.length < 2) return [];
  const result: { date: string; return_pct: number }[] = [];
  for (let i = 1; i < prices.length; i++) {
    const prev = prices[i - 1].close;
    const curr = prices[i].close;
    result.push({
      date: prices[i].date,
      return_pct: prev > 0 ? (curr - prev) / prev : 0,
    });
  }
  return result;
}

/**
 * Cumulative returns series from daily returns
 * Returns array of cumulative multipliers starting at 1.0
 */
export function cumulativeReturns(prices: PricePoint[]): { date: string; value: number }[] {
  if (prices.length === 0) return [];
  const startPrice = prices[0].close;
  if (startPrice <= 0) return prices.map(p => ({ date: p.date, value: 0 }));
  return prices.map(p => ({
    date: p.date,
    value: p.close / startPrice,
  }));
}

/**
 * Weighted portfolio return given individual asset returns and weights
 */
export function weightedReturn(assetReturns: number[], weights: number[]): number {
  if (assetReturns.length !== weights.length) {
    throw new Error('assetReturns and weights must have the same length');
  }
  let total = 0;
  for (let i = 0; i < assetReturns.length; i++) {
    total += assetReturns[i] * weights[i];
  }
  return total;
}

/**
 * Portfolio value over time given multiple assets with weights
 * Assumes daily rebalancing (simplification for educational purposes)
 * 
 * @param assetPrices - Map of symbol -> price series (must all share same dates)
 * @param allocations - Array of {symbol, weight}
 * @param initialValue - Starting portfolio value (default 10000)
 */
export function portfolioValueSeries(
  assetPrices: Map<string, PricePoint[]>,
  allocations: AssetWeight[],
  initialValue: number = 10000,
): { date: string; value: number }[] {
  if (allocations.length === 0) return [];
  
  // Find the reference date series (from first asset)
  const firstAsset = assetPrices.get(allocations[0].symbol);
  if (!firstAsset || firstAsset.length === 0) return [];
  
  const dateCount = firstAsset.length;
  const result: { date: string; value: number }[] = [];
  
  // For each date, compute weighted portfolio value
  for (let dayIdx = 0; dayIdx < dateCount; dayIdx++) {
    const date = firstAsset[dayIdx].date;
    
    if (dayIdx === 0) {
      result.push({ date, value: initialValue });
      continue;
    }
    
    // Compute weighted daily return
    let portfolioReturn = 0;
    for (const alloc of allocations) {
      const prices = assetPrices.get(alloc.symbol);
      if (!prices || prices.length <= dayIdx) continue;
      
      const prevPrice = prices[dayIdx - 1].close;
      const currPrice = prices[dayIdx].close;
      const assetReturn = prevPrice > 0 ? (currPrice - prevPrice) / prevPrice : 0;
      portfolioReturn += assetReturn * alloc.weight;
    }
    
    const prevValue = result[result.length - 1].value;
    result.push({ date, value: prevValue * (1 + portfolioReturn) });
  }
  
  return result;
}

/**
 * Normalize a weights array so it sums to 1
 */
export function normalizeWeights(weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (sum === 0) return weights.map(() => 0);
  return weights.map(w => w / sum);
}
