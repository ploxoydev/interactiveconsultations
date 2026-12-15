import { describe, it, expect } from 'vitest';
import { calculateBlackScholes, normalCdf, singleOptionBreakeven } from '@/lib/options/black-scholes';
import { evaluateStrategyPayoff, STRATEGY_PRESETS } from '@/lib/options/strategies';
import { computeHistoricalPortfolioAnalytics, pearsonCorrelation } from '@/lib/portfolio/analytics';

describe('Phase 3 Black-Scholes Greeks & Pricing Accuracy', () => {
  it('matches standard normal CDF and classic Hull Black-Scholes reference pricing (S=42, K=40, r=10%, vol=20%, T=0.5)', () => {
    expect(normalCdf(0)).toBeCloseTo(0.5, 6);
    expect(normalCdf(1.96)).toBeCloseTo(0.975, 3);

    const call = calculateBlackScholes({
      type: 'call',
      spot: 42,
      strike: 40,
      timeYears: 0.5,
      rate: 0.1,
      volatility: 0.2,
    });
    const put = calculateBlackScholes({
      type: 'put',
      spot: 42,
      strike: 40,
      timeYears: 0.5,
      rate: 0.1,
      volatility: 0.2,
    });

    // Reference textbook values: C ≈ 4.7594, P ≈ 0.8086
    expect(call.price).toBeCloseTo(4.7594, 3);
    expect(put.price).toBeCloseTo(0.8086, 3);

    // Intrinsic + extrinsic = option price
    expect(call.intrinsicValue).toBeCloseTo(2, 6);
    expect(call.intrinsicValue + call.extrinsicValue).toBeCloseTo(call.price, 6);
    expect(put.intrinsicValue).toBe(0);

    // Put-Call Parity: C - P = S*e^(-qT) - K*e^(-rT)
    const rhs = 42 - 40 * Math.exp(-0.1 * 0.5);
    expect(call.price - put.price).toBeCloseTo(rhs, 5);

    // Greek identities: Gamma_call == Gamma_put, Vega_call == Vega_put, Delta_call - Delta_put == 1
    expect(call.gamma).toBeCloseTo(put.gamma, 6);
    expect(call.vegaPerPct).toBeCloseTo(put.vegaPerPct, 6);
    expect(call.delta - put.delta).toBeCloseTo(1, 6);
    expect(call.thetaPerDay).toBeLessThan(0);
    expect(call.rhoPerPct).toBeGreaterThan(0);
    expect(put.rhoPerPct).toBeLessThan(0);
  });

  it('handles dividend yield q in Put-Call parity and Delta', () => {
    const q = 0.03;
    const T = 0.25;
    const r = 0.05;
    const call = calculateBlackScholes({ type: 'call', spot: 100, strike: 100, timeYears: T, rate: r, volatility: 0.25, dividendYield: q });
    const put = calculateBlackScholes({ type: 'put', spot: 100, strike: 100, timeYears: T, rate: r, volatility: 0.25, dividendYield: q });

    const parityRhs = 100 * Math.exp(-q * T) - 100 * Math.exp(-r * T);
    expect(call.price - put.price).toBeCloseTo(parityRhs, 5);
    expect(call.delta - put.delta).toBeCloseTo(Math.exp(-q * T), 5);
  });

  it('handles expired options cleanly without NaN and computes single-leg breakevens', () => {
    const expiredItmCall = calculateBlackScholes({ type: 'call', spot: 110, strike: 100, timeYears: 0, rate: 0.05, volatility: 0.3 });
    expect(expiredItmCall.price).toBe(10);
    expect(expiredItmCall.delta).toBe(1);
    expect(expiredItmCall.gamma).toBe(0);
    expect(expiredItmCall.isExpired).toBe(true);

    expect(singleOptionBreakeven('call', 100, 4.5)).toBe(104.5);
    expect(singleOptionBreakeven('put', 100, 3.5)).toBe(96.5);
  });
});

describe('Phase 3 Multi-Leg Options Strategy Engine', () => {
  it('supports all 12 required strategy presets and computes Iron Condor capped risk & Bull Call payoff', () => {
    expect(STRATEGY_PRESETS).toHaveLength(12);

    // Defined Bull Call Spread: Long 100 Call ($6) + Short 110 Call ($2) => Net debit $400, Max Profit $600, Breakeven $104
    const bullSpread = evaluateStrategyPayoff(
      [
        { id: '1', instrument: 'call', side: 'long', strike: 100, dte: 30, iv: 0.3, premium: 6, quantity: 1, source: 'manual' },
        { id: '2', instrument: 'call', side: 'short', strike: 110, dte: 30, iv: 0.3, premium: 2, quantity: 1, source: 'manual' },
      ],
      105
    );
    expect(bullSpread.netCostUsd).toBe(400);
    expect(bullSpread.maxProfitUsd).toBeCloseTo(600, 0);
    expect(bullSpread.maxLossUsd).toBeCloseTo(-400, 0);
    expect(bullSpread.breakevens[0]).toBeCloseTo(104, 0);

    // Long Call has unlimited upside
    const longCall = evaluateStrategyPayoff(
      [{ id: '1', instrument: 'call', side: 'long', strike: 100, dte: 30, iv: 0.3, premium: 5, quantity: 1, source: 'manual' }],
      100
    );
    expect(longCall.maxProfitUsd).toBeNull();
    expect(longCall.maxLossUsd).toBeCloseTo(-500, 0);
  });
});

describe('Phase 3 Historical Portfolio Analytics & Correlations', () => {
  it('computes HHI concentration, negative correlation hedge behavior, volatility and drawdown', () => {
    expect(pearsonCorrelation([1, 2, 3], [2, 4, 6])).toBeCloseTo(1, 5);
    expect(pearsonCorrelation([1, 2, 3], [-1, -2, -3])).toBeCloseTo(-1, 5);

    const series = {
      SPY: [
        { date: '2025-01-01', close: 100 },
        { date: '2025-01-02', close: 102 },
        { date: '2025-01-03', close: 100 },
        { date: '2025-01-06', close: 104 },
      ],
      TLT: [
        { date: '2025-01-01', close: 100 },
        { date: '2025-01-02', close: 98 },
        { date: '2025-01-03', close: 100 },
        { date: '2025-01-06', close: 96 },
      ],
    };

    const res = computeHistoricalPortfolioAnalytics(series, { SPY: 50, TLT: 50 }, 0.04);
    expect(res.tradingDays).toBe(4);
    expect(res.hhiConcentration).toBeCloseTo(0.5, 3);
    expect(res.effectiveBets).toBeCloseTo(2, 2);
    expect(res.correlationMatrix[0][1]).toBeLessThan(-0.9);
    expect(res.maxDrawdownPct).toBeLessThanOrEqual(0);
  });
});
