import { describe, it, expect, vi } from 'vitest';
import { calculateDcf } from '@/lib/market/dcf';
import { YahooFinanceProvider } from '@/lib/market/yahoo-provider';

describe('Phase 2 DCF Valuation Engine', () => {
  it('computes exact PV, Terminal Value, EV, Equity Value and Implied Price against closed-form reference', () => {
    // Choose growth == WACC == 10% so each annual PV equals exact baseFcf (100B), sumPV = 500B,
    // and pvTerminalValue = (100 * 1.02) / 0.08 = 1275B.
    const res = calculateDcf({
      baseFcfB: 100,
      growth5yPct: 10,
      waccPct: 10,
      terminalGrowthPct: 2,
      netDebtB: -20, // net cash $20B
      marketCapB: 2000,
      currentPrice: 200,
    });

    expect(res.valid).toBe(true);
    expect(res.sumPvFcfB).toBeCloseTo(500, 1);
    expect(res.pvTerminalValueB).toBeCloseTo(1275, 1);
    expect(res.enterpriseValueB).toBeCloseTo(1775, 1);
    expect(res.equityValueB).toBeCloseTo(1795, 1);
    expect(res.impliedPrice).toBeCloseTo(179.5, 2);
    expect(res.upsidePct).toBeCloseTo(-10.2, 1);

    // Sensitivity matrix checks: 5x5 and lower WACC produces higher valuation
    expect(res.sensitivity.rows).toHaveLength(5);
    expect(res.sensitivity.rows[0]).toHaveLength(5);
    const lowWaccPrice = res.sensitivity.rows[0][2].impliedPrice!;
    const highWaccPrice = res.sensitivity.rows[4][2].impliedPrice!;
    expect(lowWaccPrice).toBeGreaterThan(highWaccPrice);
  });

  it('rejects invalid WACC <= terminalGrowth + 0.5%', () => {
    const res = calculateDcf({
      baseFcfB: 50,
      growth5yPct: 8,
      waccPct: 3.2,
      terminalGrowthPct: 3,
      netDebtB: 0,
      marketCapB: 500,
      currentPrice: 100,
    });

    expect(res.valid).toBe(false);
    expect(res.error).toContain('WACC');
    expect(res.impliedPrice).toBeNull();
  });
});

describe('Phase 2 Yahoo Finance Range Limits & Provenance', () => {
  it('enforces intraday retention limits and exposes explicit limitationNote & delayed/historical status', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        chart: {
          result: [
            {
              meta: { currency: 'USD', regularMarketTime: 1734000000 },
              timestamp: [1733996400, 1734000000],
              indicators: {
                quote: [
                  {
                    open: [500, 502],
                    high: [503, 505],
                    low: [499, 501],
                    close: [502, 504],
                    volume: [1000, 1200],
                  },
                ],
                adjclose: [{ adjclose: [502, 504] }],
              },
            },
          ],
        },
      }),
    });
    vi.stubGlobal('fetch', mockFetch);

    try {
      const provider = new YahooFinanceProvider();
      const res = await provider.getOhlcvRange('QQQ', '5y', '15m');
      expect(mockFetch).toHaveBeenCalledTimes(1);
      expect(mockFetch.mock.calls[0][0]).toContain('range=60d');
      expect(res.limitationNote).toContain('60');
      expect(res.dataStatus).toBe('delayed');
      expect(res.currency).toBe('USD');
      expect(res.bars).toHaveLength(2);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
