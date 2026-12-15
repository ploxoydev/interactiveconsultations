// ============================================================
// Financial metrics — CAGR, Sharpe, volatility, beta
// All functions are pure, no side effects
// ============================================================

/**
 * Compound Annual Growth Rate
 * @param startValue - initial value
 * @param endValue - final value
 * @param years - number of years (can be fractional)
 */
export function cagr(startValue: number, endValue: number, years: number): number {
  if (startValue <= 0 || years <= 0) return 0;
  if (endValue <= 0) return -1; // Total loss
  return Math.pow(endValue / startValue, 1 / years) - 1;
}

/**
 * Annualized volatility from daily returns
 * Uses standard deviation * sqrt(252) trading days
 */
export function annualizedVolatility(dailyReturns: number[]): number {
  if (dailyReturns.length < 2) return 0;
  
  const mean = dailyReturns.reduce((a, b) => a + b, 0) / dailyReturns.length;
  const variance = dailyReturns.reduce((sum, r) => sum + Math.pow(r - mean, 2), 0) / (dailyReturns.length - 1);
  
  return Math.sqrt(variance) * Math.sqrt(252);
}

/**
 * Standard deviation of a set of values
 * Uses sample std dev (n-1 denominator)
 */
export function standardDeviation(values: number[]): number {
  if (values.length < 2) return 0;
  
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / (values.length - 1);
  
  return Math.sqrt(variance);
}

/**
 * Sharpe Ratio (annualized)
 * @param annualReturn - annualized portfolio return
 * @param riskFreeRate - annualized risk-free rate (e.g. 0.05 for 5%)
 * @param annualVol - annualized volatility
 */
export function sharpeRatio(annualReturn: number, riskFreeRate: number, annualVol: number): number {
  if (annualVol === 0) return 0;
  return (annualReturn - riskFreeRate) / annualVol;
}

/**
 * Sharpe Ratio from daily returns
 * @param dailyReturns - array of daily returns
 * @param riskFreeRate - annualized risk-free rate (default 0.05)
 */
export function sharpeFromDailyReturns(dailyReturns: number[], riskFreeRate: number = 0.05): number {
  if (dailyReturns.length < 2) return 0;
  
  const meanDaily = dailyReturns.reduce((a, b) => a + b, 0) / dailyReturns.length;
  const annualReturn = meanDaily * 252;
  const annualVol = annualizedVolatility(dailyReturns);
  
  return sharpeRatio(annualReturn, riskFreeRate, annualVol);
}

/**
 * Beta — measure of systematic risk relative to a benchmark
 * @param assetReturns - daily returns of the asset
 * @param benchmarkReturns - daily returns of the benchmark (e.g. SPY)
 */
export function beta(assetReturns: number[], benchmarkReturns: number[]): number {
  const n = Math.min(assetReturns.length, benchmarkReturns.length);
  if (n < 2) return 1;
  
  const meanAsset = assetReturns.slice(0, n).reduce((a, b) => a + b, 0) / n;
  const meanBench = benchmarkReturns.slice(0, n).reduce((a, b) => a + b, 0) / n;
  
  let covariance = 0;
  let benchVariance = 0;
  
  for (let i = 0; i < n; i++) {
    const assetDiff = assetReturns[i] - meanAsset;
    const benchDiff = benchmarkReturns[i] - meanBench;
    covariance += assetDiff * benchDiff;
    benchVariance += benchDiff * benchDiff;
  }
  
  if (benchVariance === 0) return 1;
  return covariance / benchVariance;
}

/**
 * Calculate years between two dates
 */
export function yearsBetween(startDate: string, endDate: string): number {
  const start = new Date(startDate).getTime();
  const end = new Date(endDate).getTime();
  const msPerYear = 365.25 * 24 * 60 * 60 * 1000;
  return (end - start) / msPerYear;
}

/**
 * Annualized return from total return and number of years
 */
export function annualizedReturn(totalReturn: number, years: number): number {
  if (years <= 0) return 0;
  return Math.pow(1 + totalReturn, 1 / years) - 1;
}
