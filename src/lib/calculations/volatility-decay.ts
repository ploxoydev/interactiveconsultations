// ============================================================
// Volatility Decay Simulator — shows how leveraged ETFs decay
// All functions are pure, no side effects
// ============================================================

export interface VolatilityDecayInput {
  /** Daily percentage amplitude (e.g. 2 means ±2%) */
  dailyAmplitude: number;
  /** Number of trading days */
  numDays: number;
  /** Leverage multipliers to simulate (default [1, 2, 3]) */
  leverages?: number[];
}

export interface VolatilityDecayResult {
  /** Array of day-by-day values for each leverage level */
  series: {
    leverage: number;
    label: string;
    values: { day: number; value: number }[];
    finalValue: number;
    totalReturn: number;
  }[];
  /** The base index final value and return */
  baseReturn: number;
  /** Total days simulated */
  numDays: number;
  /** Daily amplitude used */
  dailyAmplitude: number;
}

/**
 * Simulate volatility decay for leveraged products.
 * 
 * The base index alternates between +amplitude% and -amplitude% daily.
 * Leveraged ETFs multiply the DAILY return by leverage factor.
 * Over time, this causes value erosion even when the base index is flat.
 * 
 * This is a key educational concept: leveraged ETFs are for short-term trading,
 * not long-term holding.
 */
export function simulateVolatilityDecay(input: VolatilityDecayInput): VolatilityDecayResult {
  const { dailyAmplitude, numDays, leverages = [1, 2, 3] } = input;
  
  if (numDays < 1) {
    throw new Error('numDays must be >= 1');
  }
  
  const amplitude = dailyAmplitude / 100; // Convert to decimal
  
  const series = leverages.map(lev => {
    const values: { day: number; value: number }[] = [{ day: 0, value: 100 }];
    let currentValue = 100;
    
    for (let day = 1; day <= numDays; day++) {
      // Alternate between up and down
      const baseReturn = day % 2 === 1 ? amplitude : -amplitude;
      const leveragedReturn = baseReturn * lev;
      currentValue = currentValue * (1 + leveragedReturn);
      values.push({ day, value: currentValue });
    }
    
    return {
      leverage: lev,
      label: lev === 1 ? 'Базовый индекс (1×)' : `${lev}× плечо`,
      values,
      finalValue: currentValue,
      totalReturn: (currentValue - 100) / 100,
    };
  });
  
  // Base index return (1× leverage)
  const baseSeries = series.find(s => s.leverage === 1);
  const baseReturn = baseSeries ? baseSeries.totalReturn : 0;
  
  return {
    series,
    baseReturn,
    numDays,
    dailyAmplitude,
  };
}

/**
 * Calculate the theoretical decay for a leveraged ETF
 * over n pairs of up/down days with amplitude a%.
 * 
 * Base index after n pairs: (1+a)(1-a) repeated n times = (1-a²)^n
 * Leveraged (L×): (1+La)(1-La) repeated n times = (1-L²a²)^n
 */
export function theoreticalDecay(amplitude: number, leverage: number, pairs: number): number {
  const a = amplitude / 100;
  return Math.pow(1 - leverage * leverage * a * a, pairs) * 100;
}

/**
 * Simulate volatility decay with random daily returns (more realistic)
 * Uses normally distributed random returns with given std deviation
 */
export function simulateWithRandomReturns(
  dailyStdDev: number,
  numDays: number,
  leverages: number[] = [1, 2, 3],
  seed: number = 42,
): VolatilityDecayResult {
  // Simple seeded PRNG (Mulberry32)
  let state = seed;
  function random(): number {
    state |= 0;
    state = (state + 0x6D2B79F5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  
  // Box-Muller transform for normal distribution
  function normalRandom(): number {
    const u1 = random();
    const u2 = random();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  }
  
  // Generate base daily returns
  const std = dailyStdDev / 100;
  const baseReturns: number[] = [];
  for (let i = 0; i < numDays; i++) {
    baseReturns.push(normalRandom() * std);
  }
  
  const series = leverages.map(lev => {
    const values: { day: number; value: number }[] = [{ day: 0, value: 100 }];
    let currentValue = 100;
    
    for (let day = 0; day < numDays; day++) {
      const leveragedReturn = baseReturns[day] * lev;
      currentValue = currentValue * (1 + leveragedReturn);
      values.push({ day: day + 1, value: currentValue });
    }
    
    return {
      leverage: lev,
      label: lev === 1 ? 'Базовый индекс (1×)' : `${lev}× плечо`,
      values,
      finalValue: currentValue,
      totalReturn: (currentValue - 100) / 100,
    };
  });
  
  const baseSeries = series.find(s => s.leverage === 1);
  const baseReturn = baseSeries ? baseSeries.totalReturn : 0;
  
  return {
    series,
    baseReturn,
    numDays,
    dailyAmplitude: dailyStdDev,
  };
}
