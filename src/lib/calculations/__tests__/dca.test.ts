// ============================================================
// Unit tests for DCA calculations
// ============================================================

import { describe, it, expect } from 'vitest';
import { compareDCAvsLumpSum, dcaValueCurve } from '../dca';

// Simulated price data: starts at 100, drops to 70, recovers to 120
const samplePrices = [
  { date: '2020-01-02', close: 100 },
  { date: '2020-01-15', close: 98 },
  { date: '2020-02-03', close: 90 },
  { date: '2020-02-14', close: 85 },
  { date: '2020-03-02', close: 75 },
  { date: '2020-03-16', close: 70 },
  { date: '2020-04-01', close: 80 },
  { date: '2020-04-15', close: 85 },
  { date: '2020-05-01', close: 95 },
  { date: '2020-05-15', close: 100 },
  { date: '2020-06-01', close: 110 },
  { date: '2020-06-15', close: 115 },
  { date: '2020-07-01', close: 120 },
];

describe('compareDCAvsLumpSum', () => {
  it('calculates both strategies correctly', () => {
    const result = compareDCAvsLumpSum({
      monthlyAmount: 1000,
      totalAmount: 6000,
      prices: samplePrices,
    });

    // Lump sum: $6000 / $100 = 60 shares, final at $120 = $7200
    expect(result.lumpSum.sharesAccumulated).toBeCloseTo(60);
    expect(result.lumpSum.finalValue).toBeCloseTo(7200);
    expect(result.lumpSum.totalReturn).toBeCloseTo(0.20);

    // DCA: buys at different prices each month
    expect(result.dca.totalInvested).toBeCloseTo(6000);
    expect(result.dca.sharesAccumulated).toBeGreaterThan(0);
    expect(result.dca.finalValue).toBeGreaterThan(0);
    expect(result.dca.series.length).toBeGreaterThan(0);

    // In this crash-and-recovery scenario, DCA should buy cheaper shares during the dip
    // and have a lower average cost basis
    expect(result.dca.averageCostBasis).toBeLessThan(100);
  });

  it('DCA wins in crash-and-recovery scenario', () => {
    const result = compareDCAvsLumpSum({
      monthlyAmount: 1000,
      totalAmount: 6000,
      prices: samplePrices,
    });

    // In a V-shaped recovery, DCA typically outperforms because
    // it buys more shares during the dip
    expect(result.dca.averageCostBasis).toBeLessThan(result.lumpSum.buyPrice);
  });

  it('Lump sum wins in steadily rising market', () => {
    const risingPrices = [
      { date: '2020-01-02', close: 100 },
      { date: '2020-02-03', close: 105 },
      { date: '2020-03-02', close: 110 },
      { date: '2020-04-01', close: 115 },
      { date: '2020-05-01', close: 120 },
      { date: '2020-06-01', close: 125 },
    ];

    const result = compareDCAvsLumpSum({
      monthlyAmount: 1000,
      totalAmount: 5000,
      prices: risingPrices,
    });

    expect(result.winner).toBe('lump_sum');
    expect(result.lumpSum.finalValue).toBeGreaterThan(result.dca.finalValue);
  });

  it('throws for insufficient data', () => {
    expect(() =>
      compareDCAvsLumpSum({
        monthlyAmount: 100,
        totalAmount: 1000,
        prices: [{ date: '2020-01-01', close: 100 }],
      }),
    ).toThrow();
  });

  it('limits DCA investment to total amount', () => {
    const result = compareDCAvsLumpSum({
      monthlyAmount: 5000,
      totalAmount: 6000,
      prices: samplePrices,
    });

    expect(result.dca.totalInvested).toBeLessThanOrEqual(6000);
  });
});

describe('dcaValueCurve', () => {
  it('generates value curve for both strategies', () => {
    const curve = dcaValueCurve(1000, 6000, samplePrices);

    expect(curve.length).toBe(samplePrices.length);
    // First point: lump sum = 6000 (invested all), DCA = whatever first month buys
    expect(curve[0].lumpValue).toBeCloseTo(6000);
    // Last point: both should have positive values
    expect(curve[curve.length - 1].lumpValue).toBeGreaterThan(0);
    expect(curve[curve.length - 1].dcaValue).toBeGreaterThan(0);
  });

  it('returns empty for single price', () => {
    expect(dcaValueCurve(1000, 6000, [{ date: '2020-01-01', close: 100 }])).toHaveLength(0);
  });
});
