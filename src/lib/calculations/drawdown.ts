// ============================================================
// Drawdown calculations — max drawdown, drawdown series, recovery
// All functions are pure, no side effects
// ============================================================

export interface DrawdownPoint {
  date: string;
  value: number;
  peak: number;
  drawdown: number;    // Always <= 0 (percentage)
}

/**
 * Compute drawdown series from a value series.
 * drawdown[i] = (value[i] - peak_so_far) / peak_so_far
 */
export function drawdownSeries(
  values: { date: string; value: number }[],
): DrawdownPoint[] {
  if (values.length === 0) return [];
  
  let peak = values[0].value;
  const result: DrawdownPoint[] = [];
  
  for (const point of values) {
    if (point.value > peak) {
      peak = point.value;
    }
    const dd = peak > 0 ? (point.value - peak) / peak : 0;
    result.push({
      date: point.date,
      value: point.value,
      peak,
      drawdown: dd,
    });
  }
  
  return result;
}

/**
 * Maximum drawdown (most negative value in drawdown series)
 * Returns a negative number (e.g. -0.34 means -34%)
 */
export function maxDrawdown(values: { date: string; value: number }[]): number {
  if (values.length < 2) return 0;
  
  let peak = values[0].value;
  let maxDD = 0;
  
  for (const point of values) {
    if (point.value > peak) {
      peak = point.value;
    }
    const dd = peak > 0 ? (point.value - peak) / peak : 0;
    if (dd < maxDD) {
      maxDD = dd;
    }
  }
  
  return maxDD;
}

/**
 * Find peak and trough dates from price series
 * Returns { peakDate, troughDate, peakValue, troughValue, drawdownPct }
 */
export function findPeakAndTrough(
  values: { date: string; value: number }[],
): {
  peakDate: string;
  troughDate: string;
  peakValue: number;
  troughValue: number;
  drawdownPct: number;
} | null {
  if (values.length < 2) return null;
  
  let peak = values[0].value;
  let peakDate = values[0].date;
  let maxDD = 0;
  let troughValue = values[0].value;
  let troughDate = values[0].date;
  let bestPeakDate = peakDate;
  let bestPeakValue = peak;
  
  for (const point of values) {
    if (point.value > peak) {
      peak = point.value;
      peakDate = point.date;
    }
    const dd = peak > 0 ? (point.value - peak) / peak : 0;
    if (dd < maxDD) {
      maxDD = dd;
      troughValue = point.value;
      troughDate = point.date;
      bestPeakDate = peakDate;
      bestPeakValue = peak;
    }
  }
  
  return {
    peakDate: bestPeakDate,
    troughDate,
    peakValue: bestPeakValue,
    troughValue,
    drawdownPct: maxDD,
  };
}

/**
 * Calculate recovery days from trough to when value returns to peak level
 * Returns null if never recovered within the data
 */
export function recoveryDays(
  values: { date: string; value: number }[],
): number | null {
  const peakTrough = findPeakAndTrough(values);
  if (!peakTrough) return null;
  
  const troughIdx = values.findIndex(v => v.date === peakTrough.troughDate);
  if (troughIdx === -1) return null;
  
  for (let i = troughIdx + 1; i < values.length; i++) {
    if (values[i].value >= peakTrough.peakValue) {
      // Count calendar days
      const troughTime = new Date(peakTrough.troughDate).getTime();
      const recoveryTime = new Date(values[i].date).getTime();
      return Math.round((recoveryTime - troughTime) / (1000 * 60 * 60 * 24));
    }
  }
  
  return null; // Never recovered
}

/**
 * Drawdown duration in calendar days (peak to trough)
 */
export function drawdownDuration(
  values: { date: string; value: number }[],
): number | null {
  const peakTrough = findPeakAndTrough(values);
  if (!peakTrough) return null;
  
  const peakTime = new Date(peakTrough.peakDate).getTime();
  const troughTime = new Date(peakTrough.troughDate).getTime();
  return Math.round((troughTime - peakTime) / (1000 * 60 * 60 * 24));
}
