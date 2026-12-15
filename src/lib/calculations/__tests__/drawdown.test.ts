// ============================================================
// Unit tests for drawdown calculations
// ============================================================

import { describe, it, expect } from 'vitest';
import {
  drawdownSeries,
  maxDrawdown,
  findPeakAndTrough,
  recoveryDays,
  drawdownDuration,
} from '../drawdown';

const sampleValues = [
  { date: '2020-01-01', value: 100 },
  { date: '2020-01-02', value: 105 },
  { date: '2020-01-03', value: 95 },   // drawdown from 105
  { date: '2020-01-04', value: 80 },   // deeper drawdown
  { date: '2020-01-05', value: 90 },
  { date: '2020-01-06', value: 105 },  // recovered to previous peak
  { date: '2020-01-07', value: 110 },  // new peak
];

describe('drawdownSeries', () => {
  it('computes drawdown for each point', () => {
    const dd = drawdownSeries(sampleValues);
    expect(dd).toHaveLength(7);
    
    // First point: no drawdown
    expect(dd[0].drawdown).toBeCloseTo(0);
    // Peak of 105 at index 1
    expect(dd[1].drawdown).toBeCloseTo(0);
    expect(dd[1].peak).toBe(105);
    // Index 2: 95 / 105 - 1 = -0.0952
    expect(dd[2].drawdown).toBeCloseTo(-0.0952, 3);
    // Index 3: 80 / 105 - 1 = -0.2381
    expect(dd[3].drawdown).toBeCloseTo(-0.2381, 3);
    // Index 6: new peak, no drawdown
    expect(dd[6].drawdown).toBeCloseTo(0);
  });

  it('returns empty for empty input', () => {
    expect(drawdownSeries([])).toHaveLength(0);
  });
});

describe('maxDrawdown', () => {
  it('finds the maximum drawdown', () => {
    const dd = maxDrawdown(sampleValues);
    // Max drawdown: 80/105 - 1 = -0.2381
    expect(dd).toBeCloseTo(-0.2381, 3);
  });

  it('returns 0 for single point', () => {
    expect(maxDrawdown([{ date: '2020-01-01', value: 100 }])).toBe(0);
  });

  it('returns 0 for monotonically increasing', () => {
    const increasing = [
      { date: '2020-01-01', value: 100 },
      { date: '2020-01-02', value: 110 },
      { date: '2020-01-03', value: 120 },
    ];
    expect(maxDrawdown(increasing)).toBe(0);
  });

  it('handles severe drawdown', () => {
    const crash = [
      { date: '2020-01-01', value: 100 },
      { date: '2020-02-01', value: 50 },
    ];
    expect(maxDrawdown(crash)).toBeCloseTo(-0.5);
  });
});

describe('findPeakAndTrough', () => {
  it('identifies peak and trough correctly', () => {
    const result = findPeakAndTrough(sampleValues);
    expect(result).not.toBeNull();
    expect(result!.peakDate).toBe('2020-01-02');
    expect(result!.troughDate).toBe('2020-01-04');
    expect(result!.peakValue).toBe(105);
    expect(result!.troughValue).toBe(80);
    expect(result!.drawdownPct).toBeCloseTo(-0.2381, 3);
  });

  it('returns null for single point', () => {
    expect(findPeakAndTrough([{ date: '2020-01-01', value: 100 }])).toBeNull();
  });
});

describe('recoveryDays', () => {
  it('calculates days from trough to recovery', () => {
    const days = recoveryDays(sampleValues);
    // Trough: 2020-01-04, Recovered: 2020-01-06 (value >= 105)
    expect(days).toBe(2);
  });

  it('returns null when never recovered', () => {
    const noRecovery = [
      { date: '2020-01-01', value: 100 },
      { date: '2020-01-02', value: 50 },
      { date: '2020-01-03', value: 60 },
    ];
    expect(recoveryDays(noRecovery)).toBeNull();
  });
});

describe('drawdownDuration', () => {
  it('calculates days from peak to trough', () => {
    const days = drawdownDuration(sampleValues);
    // Peak: 2020-01-02, Trough: 2020-01-04 → 2 days
    expect(days).toBe(2);
  });
});
