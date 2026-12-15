// ============================================================
// Unit tests for portfolio calculations
// ============================================================

import { describe, it, expect } from 'vitest';
import {
  simpleReturn,
  dailyReturns,
  cumulativeReturns,
  weightedReturn,
  portfolioValueSeries,
  normalizeWeights,
} from '../portfolio';

describe('simpleReturn', () => {
  it('calculates positive return', () => {
    expect(simpleReturn(100, 110)).toBeCloseTo(0.10);
  });

  it('calculates negative return', () => {
    expect(simpleReturn(100, 80)).toBeCloseTo(-0.20);
  });

  it('returns 0 for zero start price', () => {
    expect(simpleReturn(0, 100)).toBe(0);
  });

  it('returns 0 for same price', () => {
    expect(simpleReturn(100, 100)).toBeCloseTo(0);
  });

  it('handles negative start price', () => {
    expect(simpleReturn(-10, 100)).toBe(0);
  });
});

describe('dailyReturns', () => {
  it('calculates daily returns from prices', () => {
    const prices = [
      { date: '2020-01-01', close: 100 },
      { date: '2020-01-02', close: 105 },
      { date: '2020-01-03', close: 102 },
    ];
    const returns = dailyReturns(prices);
    expect(returns).toHaveLength(2);
    expect(returns[0].return_pct).toBeCloseTo(0.05);
    expect(returns[1].return_pct).toBeCloseTo(-0.02857, 4);
  });

  it('returns empty for single price', () => {
    expect(dailyReturns([{ date: '2020-01-01', close: 100 }])).toHaveLength(0);
  });

  it('returns empty for empty input', () => {
    expect(dailyReturns([])).toHaveLength(0);
  });

  it('handles zero price gracefully', () => {
    const prices = [
      { date: '2020-01-01', close: 0 },
      { date: '2020-01-02', close: 100 },
    ];
    const returns = dailyReturns(prices);
    expect(returns[0].return_pct).toBe(0);
  });
});

describe('cumulativeReturns', () => {
  it('calculates cumulative multipliers', () => {
    const prices = [
      { date: '2020-01-01', close: 100 },
      { date: '2020-01-02', close: 110 },
      { date: '2020-01-03', close: 120 },
    ];
    const cum = cumulativeReturns(prices);
    expect(cum).toHaveLength(3);
    expect(cum[0].value).toBeCloseTo(1.0);
    expect(cum[1].value).toBeCloseTo(1.1);
    expect(cum[2].value).toBeCloseTo(1.2);
  });

  it('returns empty for empty input', () => {
    expect(cumulativeReturns([])).toHaveLength(0);
  });
});

describe('weightedReturn', () => {
  it('calculates weighted portfolio return', () => {
    const returns = [0.10, 0.05, -0.02];
    const weights = [0.5, 0.3, 0.2];
    // 0.10*0.5 + 0.05*0.3 + (-0.02)*0.2 = 0.05 + 0.015 - 0.004 = 0.061
    expect(weightedReturn(returns, weights)).toBeCloseTo(0.061);
  });

  it('throws for mismatched lengths', () => {
    expect(() => weightedReturn([0.1], [0.5, 0.5])).toThrow();
  });

  it('handles all zero weights', () => {
    expect(weightedReturn([0.1, 0.2], [0, 0])).toBeCloseTo(0);
  });
});

describe('portfolioValueSeries', () => {
  it('calculates portfolio value over time', () => {
    const spy = [
      { date: '2020-01-01', close: 300 },
      { date: '2020-01-02', close: 303 },  // +1%
      { date: '2020-01-03', close: 306 },  // +1%
    ];
    const tlt = [
      { date: '2020-01-01', close: 150 },
      { date: '2020-01-02', close: 150 },  // 0%
      { date: '2020-01-03', close: 151.5 }, // +1%
    ];
    
    const assetPrices = new Map([
      ['SPY', spy],
      ['TLT', tlt],
    ]);
    
    const result = portfolioValueSeries(assetPrices, [
      { symbol: 'SPY', weight: 0.6 },
      { symbol: 'TLT', weight: 0.4 },
    ], 10000);
    
    expect(result).toHaveLength(3);
    expect(result[0].value).toBe(10000);
    // Day 2: SPY +1%, TLT 0% → 0.6*0.01 + 0.4*0 = 0.006 → 10060
    expect(result[1].value).toBeCloseTo(10060, 0);
    // Day 3: SPY +~1%, TLT +1% → weighted return
    expect(result[2].value).toBeGreaterThan(10060);
  });

  it('returns empty for no allocations', () => {
    expect(portfolioValueSeries(new Map(), [])).toHaveLength(0);
  });
});

describe('normalizeWeights', () => {
  it('normalizes weights to sum to 1', () => {
    const result = normalizeWeights([30, 20, 50]);
    expect(result[0]).toBeCloseTo(0.3);
    expect(result[1]).toBeCloseTo(0.2);
    expect(result[2]).toBeCloseTo(0.5);
    expect(result.reduce((a, b) => a + b, 0)).toBeCloseTo(1.0);
  });

  it('handles all zeros', () => {
    const result = normalizeWeights([0, 0, 0]);
    expect(result).toEqual([0, 0, 0]);
  });
});
