// ============================================================
// Unit tests for volatility decay simulator
// ============================================================

import { describe, it, expect } from 'vitest';
import {
  simulateVolatilityDecay,
  theoreticalDecay,
  simulateWithRandomReturns,
} from '../volatility-decay';

describe('simulateVolatilityDecay', () => {
  it('simulates 3 leverage levels by default', () => {
    const result = simulateVolatilityDecay({
      dailyAmplitude: 2,
      numDays: 20,
    });

    expect(result.series).toHaveLength(3);
    expect(result.series[0].leverage).toBe(1);
    expect(result.series[1].leverage).toBe(2);
    expect(result.series[2].leverage).toBe(3);
  });

  it('shows decay: higher leverage = more decay', () => {
    const result = simulateVolatilityDecay({
      dailyAmplitude: 3,
      numDays: 100,
    });

    const base = result.series.find(s => s.leverage === 1)!;
    const lev2 = result.series.find(s => s.leverage === 2)!;
    const lev3 = result.series.find(s => s.leverage === 3)!;

    // After many alternating days, all should lose value
    // But leveraged loses MORE
    expect(lev3.finalValue).toBeLessThan(lev2.finalValue);
    expect(lev2.finalValue).toBeLessThan(base.finalValue);
  });

  it('base index barely changes after even number of days', () => {
    const result = simulateVolatilityDecay({
      dailyAmplitude: 2,
      numDays: 100, // even
    });

    const base = result.series.find(s => s.leverage === 1)!;
    // After 50 up-down pairs: (1+0.02)(1-0.02)^50 = (0.9996)^50 ≈ 0.9802
    expect(base.finalValue).toBeLessThan(100);
    expect(base.finalValue).toBeGreaterThan(90); // Not a huge loss for 1×
  });

  it('3× leverage decays significantly with 5% amplitude', () => {
    const result = simulateVolatilityDecay({
      dailyAmplitude: 5,
      numDays: 100,
    });

    const lev3 = result.series.find(s => s.leverage === 3)!;
    // 3× with ±5% daily: very severe decay
    expect(lev3.finalValue).toBeLessThan(50);
  });

  it('each series starts at 100', () => {
    const result = simulateVolatilityDecay({
      dailyAmplitude: 2,
      numDays: 10,
    });

    for (const s of result.series) {
      expect(s.values[0].value).toBe(100);
      expect(s.values).toHaveLength(11); // 0..10
    }
  });

  it('throws for 0 days', () => {
    expect(() => simulateVolatilityDecay({ dailyAmplitude: 2, numDays: 0 })).toThrow();
  });

  it('supports custom leverage levels', () => {
    const result = simulateVolatilityDecay({
      dailyAmplitude: 2,
      numDays: 10,
      leverages: [1, 1.5, 2, 2.5, 3],
    });
    expect(result.series).toHaveLength(5);
  });
});

describe('theoreticalDecay', () => {
  it('matches formula for base index', () => {
    // 1× leverage, 2% amplitude, 50 pairs
    // (1 - 1²×0.02²)^50 = (1 - 0.0004)^50 ≈ 98.02
    const val = theoreticalDecay(2, 1, 50);
    expect(val).toBeCloseTo(98.02, 0);
  });

  it('shows severe decay for 3× at 5%', () => {
    // 3× leverage, 5% amplitude, 50 pairs
    // (1 - 9×0.0025)^50 = (1 - 0.0225)^50 ≈ 31.83
    const val = theoreticalDecay(5, 3, 50);
    expect(val).toBeCloseTo(31.83, 0);
  });

  it('no decay for 0% amplitude', () => {
    expect(theoreticalDecay(0, 3, 100)).toBeCloseTo(100);
  });
});

describe('simulateWithRandomReturns', () => {
  it('produces deterministic results with same seed', () => {
    const r1 = simulateWithRandomReturns(1.5, 100, [1, 2, 3], 42);
    const r2 = simulateWithRandomReturns(1.5, 100, [1, 2, 3], 42);

    expect(r1.series[0].finalValue).toBeCloseTo(r2.series[0].finalValue);
    expect(r1.series[1].finalValue).toBeCloseTo(r2.series[1].finalValue);
    expect(r1.series[2].finalValue).toBeCloseTo(r2.series[2].finalValue);
  });

  it('different seeds produce different results', () => {
    const r1 = simulateWithRandomReturns(1.5, 100, [1, 2], 42);
    const r2 = simulateWithRandomReturns(1.5, 100, [1, 2], 99);

    // Very unlikely to be identical
    expect(r1.series[0].finalValue).not.toBeCloseTo(r2.series[0].finalValue, 5);
  });
});
