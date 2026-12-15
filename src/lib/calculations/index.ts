// ============================================================
// Calculations module — re-export all calculation functions
// ============================================================

export {
  simpleReturn,
  dailyReturns,
  cumulativeReturns,
  weightedReturn,
  portfolioValueSeries,
  normalizeWeights,
} from './portfolio';

export type { PricePoint, AssetWeight } from './portfolio';

export {
  drawdownSeries,
  maxDrawdown,
  findPeakAndTrough,
  recoveryDays,
  drawdownDuration,
} from './drawdown';

export type { DrawdownPoint } from './drawdown';

export {
  cagr,
  annualizedVolatility,
  standardDeviation,
  sharpeRatio,
  sharpeFromDailyReturns,
  beta,
  yearsBetween,
  annualizedReturn,
} from './metrics';

export {
  compareDCAvsLumpSum,
  dcaValueCurve,
} from './dca';

export type { DCAInput, DCAResult } from './dca';

export {
  simulateVolatilityDecay,
  theoreticalDecay,
  simulateWithRandomReturns,
} from './volatility-decay';

export type { VolatilityDecayInput, VolatilityDecayResult } from './volatility-decay';
