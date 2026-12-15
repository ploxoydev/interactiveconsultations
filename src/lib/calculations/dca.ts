// ============================================================
// DCA (Dollar-Cost Averaging) vs Lump Sum calculations
// All functions are pure, no side effects
// ============================================================

export interface DCAInput {
  /** Monthly investment amount */
  monthlyAmount: number;
  /** Total investment amount (for lump sum) */
  totalAmount: number;
  /** Price series (must include at least 2 data points) */
  prices: { date: string; close: number }[];
}

export interface DCAResult {
  /** DCA strategy result */
  dca: {
    totalInvested: number;
    sharesAccumulated: number;
    averageCostBasis: number;
    finalValue: number;
    totalReturn: number;      // e.g. 0.15 = +15%
    /** Monthly breakdown */
    series: {
      date: string;
      price: number;
      sharesBought: number;
      totalShares: number;
      totalInvested: number;
      portfolioValue: number;
    }[];
  };
  /** Lump sum strategy result */
  lumpSum: {
    totalInvested: number;
    sharesAccumulated: number;
    buyPrice: number;
    finalValue: number;
    totalReturn: number;
  };
  /** Which strategy won */
  winner: 'dca' | 'lump_sum' | 'tie';
  /** Difference in final values */
  difference: number;
}

/**
 * Compare DCA vs Lump Sum investment strategies
 * 
 * DCA: invest monthlyAmount on the first available trading day each month
 * Lump Sum: invest totalAmount at the start
 */
export function compareDCAvsLumpSum(input: DCAInput): DCAResult {
  const { monthlyAmount, totalAmount, prices } = input;
  
  if (prices.length < 2) {
    throw new Error('Need at least 2 price points');
  }
  
  // === LUMP SUM ===
  const startPrice = prices[0].close;
  const endPrice = prices[prices.length - 1].close;
  const lumpShares = startPrice > 0 ? totalAmount / startPrice : 0;
  const lumpFinalValue = lumpShares * endPrice;
  const lumpReturn = totalAmount > 0 ? (lumpFinalValue - totalAmount) / totalAmount : 0;
  
  // === DCA ===
  // Group prices by month, take first trading day of each month
  const monthlyPrices = getMonthlyFirstPrices(prices);
  
  let dcaTotalInvested = 0;
  let dcaTotalShares = 0;
  const dcaSeries: DCAResult['dca']['series'] = [];
  
  for (const mp of monthlyPrices) {
    // Don't invest more than remaining budget
    const remaining = totalAmount - dcaTotalInvested;
    const investAmount = Math.min(monthlyAmount, remaining);
    
    if (investAmount <= 0) break;
    
    const sharesBought = mp.close > 0 ? investAmount / mp.close : 0;
    dcaTotalShares += sharesBought;
    dcaTotalInvested += investAmount;
    
    dcaSeries.push({
      date: mp.date,
      price: mp.close,
      sharesBought,
      totalShares: dcaTotalShares,
      totalInvested: dcaTotalInvested,
      portfolioValue: dcaTotalShares * mp.close,
    });
  }
  
  const dcaFinalValue = dcaTotalShares * endPrice;
  const dcaReturn = dcaTotalInvested > 0 ? (dcaFinalValue - dcaTotalInvested) / dcaTotalInvested : 0;
  const dcaAvgCost = dcaTotalShares > 0 ? dcaTotalInvested / dcaTotalShares : 0;
  
  // === COMPARISON ===
  const difference = dcaFinalValue - lumpFinalValue;
  const winner: 'dca' | 'lump_sum' | 'tie' = 
    Math.abs(difference) < 0.01 ? 'tie' :
    difference > 0 ? 'dca' : 'lump_sum';
  
  return {
    dca: {
      totalInvested: dcaTotalInvested,
      sharesAccumulated: dcaTotalShares,
      averageCostBasis: dcaAvgCost,
      finalValue: dcaFinalValue,
      totalReturn: dcaReturn,
      series: dcaSeries,
    },
    lumpSum: {
      totalInvested: totalAmount,
      sharesAccumulated: lumpShares,
      buyPrice: startPrice,
      finalValue: lumpFinalValue,
      totalReturn: lumpReturn,
    },
    winner,
    difference,
  };
}

/**
 * Get the first trading day price for each month
 */
function getMonthlyFirstPrices(prices: { date: string; close: number }[]): { date: string; close: number }[] {
  const result: { date: string; close: number }[] = [];
  let lastMonth = '';
  
  for (const p of prices) {
    const month = p.date.substring(0, 7); // YYYY-MM
    if (month !== lastMonth) {
      result.push(p);
      lastMonth = month;
    }
  }
  
  return result;
}

/**
 * Simulate DCA with custom schedule returning value curve over time
 * Good for charting both strategies on the same timeline
 */
export function dcaValueCurve(
  monthlyAmount: number,
  totalAmount: number,
  prices: { date: string; close: number }[],
): { date: string; dcaValue: number; lumpValue: number; dcaInvested: number }[] {
  if (prices.length < 2) return [];
  
  const startPrice = prices[0].close;
  const lumpShares = startPrice > 0 ? totalAmount / startPrice : 0;
  
  const monthlyPrices = getMonthlyFirstPrices(prices);
  const monthlyDates = new Set(monthlyPrices.map(p => p.date));
  
  let dcaShares = 0;
  let dcaInvested = 0;
  let monthIdx = 0;
  
  const result: { date: string; dcaValue: number; lumpValue: number; dcaInvested: number }[] = [];
  
  for (const p of prices) {
    // Check if this is a DCA purchase day
    if (monthlyDates.has(p.date) && dcaInvested < totalAmount) {
      const remaining = totalAmount - dcaInvested;
      const investAmount = Math.min(monthlyAmount, remaining);
      if (investAmount > 0 && p.close > 0) {
        dcaShares += investAmount / p.close;
        dcaInvested += investAmount;
      }
      monthIdx++;
    }
    
    result.push({
      date: p.date,
      dcaValue: dcaShares * p.close,
      lumpValue: lumpShares * p.close,
      dcaInvested,
    });
  }
  
  return result;
}
