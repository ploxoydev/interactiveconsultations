import fs from 'fs';
import path from 'path';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import {
  createReplaySession,
  stepReplaySession,
  executeReplayTrade,
} from '@/lib/replay/store';
import { computeJournalAnalytics, type JournalEntry } from '@/lib/journal/analytics';
import { simulateStressTest } from '@/lib/simulators/scenarios';
import type { HistoricalBar } from '@/lib/market/provider';

const REPLAY_FILE = path.join(process.cwd(), 'data', 'dev-replay-store.json');
let backupReplay: string | null = null;

beforeAll(() => {
  if (fs.existsSync(REPLAY_FILE)) backupReplay = fs.readFileSync(REPLAY_FILE, 'utf8');
});

afterAll(() => {
  if (backupReplay !== null) {
    fs.writeFileSync(REPLAY_FILE, backupReplay, 'utf8');
  } else if (fs.existsSync(REPLAY_FILE)) {
    fs.unlinkSync(REPLAY_FILE);
  }
});

describe('Phase 4 Market Replay Anti-Leak & Simulated P&L', () => {
  const sampleBars: HistoricalBar[] = Array.from({ length: 40 }, (_, i) => ({
    date: `2025-02-${String((i % 28) + 1).padStart(2, '0')}`,
    open: 100 + i,
    high: 102 + i,
    low: 99 + i,
    close: 100 + i,
    adjClose: 100 + i,
    volume: 10000,
  }));

  it('never sends future bars beyond visibleCount and tracks simulated trade P&L accurately', () => {
    const view = createReplaySession({
      userId: 'client-test',
      symbol: 'QQQ',
      interval: '1d',
      range: '1y',
      dataStatus: 'historical',
      fullBars: sampleBars,
    });

    expect(view.isSimulated).toBe(true);
    expect(view.visibleBars.length).toBe(view.visibleCount);
    expect(view.visibleCount).toBeLessThan(sampleBars.length);
    expect(view.hasMore).toBe(true);

    // Entry at current latest visible bar
    const entryPrice = view.visibleBars[view.visibleBars.length - 1].close;
    executeReplayTrade(view.id, 'open_long', 10);

    // Reveal 4 future bars -> close should be +4 higher
    const stepped = stepReplaySession(view.id, 4)!;
    expect(stepped.visibleBars.length).toBe(view.visibleCount + 4);
    expect(stepped.unrealizedPnlUsd).toBeCloseTo(40, 2);

    // Close trade -> realized P&L locks at +40
    const closed = executeReplayTrade(view.id, 'close_all')!;
    expect(closed.realizedPnlUsd).toBeCloseTo(40, 2);
    expect(closed.unrealizedPnlUsd).toBe(0);
    expect(closed.trades[0].entryPrice).toBe(entryPrice);
  });
});

describe('Phase 4 Trading Journal Analytics', () => {
  it('returns neutral empty state when no trades are recorded (zero fabricated history)', () => {
    const empty = computeJournalAnalytics([]);
    expect(empty.totalTrades).toBe(0);
    expect(empty.winRatePct).toBeNull();
    expect(empty.profitFactor).toBeNull();
    expect(empty.totalNetPnlUsd).toBe(0);
    expect(empty.repeatedMistakes).toHaveLength(0);
  });

  it('computes Win Rate, Profit Factor, R-multiple and Repeated Mistakes ranking accurately', () => {
    const entries: JournalEntry[] = [
      {
        id: '1', userId: 'u1', tradeDate: '2026-01-05', symbol: 'QQQ', instrument: 'option',
        direction: 'long', entryPrice: 2, exitPrice: 3.5, positionSize: 2, riskUsd: 100, resultUsd: 300,
        strategy: '0DTE', setup: 'Ретест 1H', marketConditions: 'Bull', entryReasoning: 'Tail', exitReasoning: 'Target',
        mistakes: [], lessonsLearned: 'Good patience', createdAt: '2026-01-05T10:00:00Z',
      },
      {
        id: '2', userId: 'u1', tradeDate: '2026-01-06', symbol: 'NVDA', instrument: 'stock',
        direction: 'long', entryPrice: 120, exitPrice: 118, positionSize: 50, riskUsd: 100, resultUsd: -100,
        strategy: 'Swing', setup: 'Пробой', marketConditions: 'Chop', entryReasoning: 'Rush', exitReasoning: 'Stop',
        mistakes: ['Ранний вход'], lessonsLearned: 'Wait close', createdAt: '2026-01-06T10:00:00Z',
      },
      {
        id: '3', userId: 'u1', tradeDate: '2026-01-07', symbol: 'SPY', instrument: 'option',
        direction: 'short', entryPrice: 2, exitPrice: 1, positionSize: 1, riskUsd: 100, resultUsd: -100,
        strategy: '0DTE', setup: 'Ретест 1H', marketConditions: 'Trend', entryReasoning: 'FOMO', exitReasoning: 'Stop',
        mistakes: ['Ранний вход', 'Против ADD'], lessonsLearned: 'Check ADD', createdAt: '2026-01-07T10:00:00Z',
      },
    ];

    const res = computeJournalAnalytics(entries);
    expect(res.totalTrades).toBe(3);
    expect(res.winRatePct).toBeCloseTo(33.3, 1);
    expect(res.averageGainUsd).toBe(300);
    expect(res.averageLossUsd).toBe(-100);
    expect(res.profitFactor).toBe(1.5); // 300 / 200
    expect(res.totalNetPnlUsd).toBe(100);
    expect(res.repeatedMistakes[0].mistake).toBe('Ранний вход');
    expect(res.repeatedMistakes[0].count).toBe(2);
    expect(res.bySetup[0].key).toBe('Ретест 1H');
  });
});

describe('Phase 4 Risk Challenge Stress Simulator', () => {
  it('flags margin call risk under 2.5x leverage -30% shock and calculates required recovery %', () => {
    const out = simulateStressTest({
      portfolioUsd: 10000,
      positionPct: 100,
      leverage: 2.5,
      shockPct: -30,
    });
    expect(out.positionExposureUsd).toBe(25000);
    expect(out.estimatedLossUsd).toBe(7500);
    expect(out.endingPortfolioUsd).toBe(2500);
    expect(out.portfolioDrawdownPct).toBe(-75);
    expect(out.requiredRecoveryGainPct).toBe(300);
    expect(out.marginCallRisk).toBe(true);
  });
});
