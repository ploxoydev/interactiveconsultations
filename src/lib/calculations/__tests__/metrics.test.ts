// ============================================================
// Unit tests for financial metrics
// ============================================================

import { describe, it, expect } from 'vitest';
import {
  cagr,
  annualizedVolatility,
  standardDeviation,
  sharpeRatio,
  sharpeFromDailyReturns,
  beta,
  yearsBetween,
  annualizedReturn,
} from '../metrics';

describe('cagr', () => {
  it('calculates CAGR for positive growth', () => {
    // $100 → $200 in 5 years = ~14.87% CAGR
    expect(cagr(100, 200, 5)).toBeCloseTo(0.1487, 3);
  });

  it('calculates CAGR for negative return', () => {
    // $100 → $50 in 2 years
    expect(cagr(100, 50, 2)).toBeCloseTo(-0.2929, 3);
  });

  it('returns 0 for zero start value', () => {
    expect(cagr(0, 100, 5)).toBe(0);
  });

  it('returns 0 for zero years', () => {
    expect(cagr(100, 200, 0)).toBe(0);
  });

  it('returns -1 for total loss', () => {
    expect(cagr(100, 0, 5)).toBe(-1);
  });

  it('handles 1 year correctly', () => {
    // $100 → $120 in 1 year = 20%
    expect(cagr(100, 120, 1)).toBeCloseTo(0.20);
  });
});

describe('annualizedVolatility', () => {
  it('calculates annualized vol from daily returns', () => {
    // Constant returns → 0 volatility
    const constant = Array(252).fill(0.001);
    expect(annualizedVolatility(constant)).toBeCloseTo(0, 1);
  });

  it('returns 0 for single return', () => {
    expect(annualizedVolatility([0.01])).toBe(0);
  });

  it('returns 0 for empty returns', () => {
    expect(annualizedVolatility([])).toBe(0);
  });

  it('increases with more volatile returns', () => {
    const low = [0.01, -0.01, 0.01, -0.01, 0.01];
    const high = [0.05, -0.05, 0.05, -0.05, 0.05];
    expect(annualizedVolatility(high)).toBeGreaterThan(annualizedVolatility(low));
  });
});

describe('standardDeviation', () => {
  it('calculates sample std dev', () => {
    // Known: std dev of [2, 4, 4, 4, 5, 5, 7, 9] = 2.138
    expect(standardDeviation([2, 4, 4, 4, 5, 5, 7, 9])).toBeCloseTo(2.138, 2);
  });

  it('returns 0 for single value', () => {
    expect(standardDeviation([5])).toBe(0);
  });

  it('returns 0 for empty', () => {
    expect(standardDeviation([])).toBe(0);
  });
});

describe('sharpeRatio', () => {
  it('calculates Sharpe ratio', () => {
    // 15% return, 5% risk-free, 20% vol → (0.15 - 0.05) / 0.20 = 0.5
    expect(sharpeRatio(0.15, 0.05, 0.20)).toBeCloseTo(0.5);
  });

  it('returns 0 for zero volatility', () => {
    expect(sharpeRatio(0.15, 0.05, 0)).toBe(0);
  });

  it('negative when return < risk-free', () => {
    expect(sharpeRatio(0.03, 0.05, 0.10)).toBeLessThan(0);
  });
});

describe('sharpeFromDailyReturns', () => {
  it('returns 0 for empty or single returns', () => {
    expect(sharpeFromDailyReturns([])).toBe(0);
    expect(sharpeFromDailyReturns([0.01])).toBe(0);
  });

  it('computes a numeric value for typical returns', () => {
    const returns = [0.001, -0.002, 0.003, -0.001, 0.002, 0.001, -0.003];
    const result = sharpeFromDailyReturns(returns, 0.05);
    expect(typeof result).toBe('number');
    expect(isFinite(result)).toBe(true);
  });
});

describe('beta', () => {
  it('returns 1 for identical series', () => {
    const returns = [0.01, -0.02, 0.015, -0.01, 0.005];
    expect(beta(returns, returns)).toBeCloseTo(1.0);
  });

  it('returns ~2 for 2× leveraged series', () => {
    const bench = [0.01, -0.02, 0.015, -0.01, 0.005];
    const leveraged = bench.map(r => r * 2);
    expect(beta(leveraged, bench)).toBeCloseTo(2.0);
  });

  it('returns 1 for insufficient data', () => {
    expect(beta([0.01], [0.01])).toBe(1);
  });
});

describe('yearsBetween', () => {
  it('calculates ~1 year', () => {
    const years = yearsBetween('2020-01-01', '2021-01-01');
    expect(years).toBeCloseTo(1.0, 1);
  });

  it('calculates fractional years', () => {
    const years = yearsBetween('2020-01-01', '2020-07-01');
    expect(years).toBeCloseTo(0.5, 1);
  });
});

describe('annualizedReturn', () => {
  it('annualizes a 2-year total return', () => {
    // 44% over 2 years → ~20% per year
    expect(annualizedReturn(0.44, 2)).toBeCloseTo(0.2, 1);
  });

  it('returns 0 for 0 years', () => {
    expect(annualizedReturn(0.5, 0)).toBe(0);
  });
});
