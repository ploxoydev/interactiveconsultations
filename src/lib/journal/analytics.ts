export type JournalInstrument = 'stock' | 'etf' | 'option';
export type JournalDirection = 'long' | 'short';

export interface JournalEntry {
  id: string;
  userId: string;
  tradeDate: string; // YYYY-MM-DD
  symbol: string;
  instrument: JournalInstrument;
  direction: JournalDirection;
  entryPrice: number;
  exitPrice: number;
  positionSize: number; // shares or contracts
  riskUsd: number;
  resultUsd: number;
  strategy: string;
  setup: string;
  marketConditions: string;
  entryReasoning: string;
  exitReasoning: string;
  mistakes: string[];
  lessonsLearned: string;
  // Option-specific fields
  optionContract?: {
    optionType: 'call' | 'put';
    strike: number;
    expiration: string;
  } | null;
  screenshotUrl?: string | null;
  consultantComment?: string | null;
  createdAt: string;
}

export interface GroupStat {
  key: string;
  trades: number;
  winRatePct: number;
  netPnlUsd: number;
}

export interface JournalAnalyticsSummary {
  totalTrades: number;
  wins: number;
  losses: number;
  winRatePct: number | null;
  averageGainUsd: number | null;
  averageLossUsd: number | null;
  profitFactor: number | null;
  averageRiskReward: number | null;
  totalNetPnlUsd: number;
  bySetup: GroupStat[];
  byInstrument: GroupStat[];
  byWeekday: GroupStat[];
  repeatedMistakes: { mistake: string; count: number; totalLossUsd: number }[];
}

const WEEKDAYS_RU = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];

function aggregateGroup(
  entries: JournalEntry[],
  getKey: (e: JournalEntry) => string
): GroupStat[] {
  const map = new Map<string, { trades: number; wins: number; pnl: number }>();
  for (const e of entries) {
    const key = getKey(e) || 'Не указано';
    const cur = map.get(key) ?? { trades: 0, wins: 0, pnl: 0 };
    cur.trades += 1;
    if (e.resultUsd > 0) cur.wins += 1;
    cur.pnl += e.resultUsd;
    map.set(key, cur);
  }
  return Array.from(map.entries())
    .map(([key, v]) => ({
      key,
      trades: v.trades,
      winRatePct: Math.round((v.wins / v.trades) * 1000) / 10,
      netPnlUsd: Math.round(v.pnl * 100) / 100,
    }))
    .sort((a, b) => b.trades - a.trades);
}

export function computeJournalAnalytics(entries: JournalEntry[]): JournalAnalyticsSummary {
  if (entries.length === 0) {
    return {
      totalTrades: 0,
      wins: 0,
      losses: 0,
      winRatePct: null,
      averageGainUsd: null,
      averageLossUsd: null,
      profitFactor: null,
      averageRiskReward: null,
      totalNetPnlUsd: 0,
      bySetup: [],
      byInstrument: [],
      byWeekday: [],
      repeatedMistakes: [],
    };
  }

  const winning = entries.filter((e) => e.resultUsd > 0);
  const losing = entries.filter((e) => e.resultUsd < 0);

  const grossProfit = winning.reduce((s, e) => s + e.resultUsd, 0);
  const grossLossAbs = Math.abs(losing.reduce((s, e) => s + e.resultUsd, 0));
  const totalNetPnlUsd = entries.reduce((s, e) => s + e.resultUsd, 0);

  const averageGainUsd = winning.length > 0 ? grossProfit / winning.length : null;
  const averageLossUsd = losing.length > 0 ? -(grossLossAbs / losing.length) : null;
  const profitFactor =
    grossLossAbs > 0 ? grossProfit / grossLossAbs : grossProfit > 0 ? null : 0;

  const rMultiples = entries
    .filter((e) => e.riskUsd > 0)
    .map((e) => e.resultUsd / e.riskUsd);
  const averageRiskReward =
    rMultiples.length > 0
      ? rMultiples.reduce((s, r) => s + r, 0) / rMultiples.length
      : null;

  // Mistakes ranking
  const mistakeMap = new Map<string, { count: number; totalLossUsd: number }>();
  for (const e of entries) {
    for (const m of e.mistakes) {
      const clean = m.trim();
      if (!clean) continue;
      const cur = mistakeMap.get(clean) ?? { count: 0, totalLossUsd: 0 };
      cur.count += 1;
      cur.totalLossUsd += e.resultUsd;
      mistakeMap.set(clean, cur);
    }
  }

  const repeatedMistakes = Array.from(mistakeMap.entries())
    .map(([mistake, v]) => ({
      mistake,
      count: v.count,
      totalLossUsd: Math.round(v.totalLossUsd * 100) / 100,
    }))
    .sort((a, b) => b.count - a.count);

  return {
    totalTrades: entries.length,
    wins: winning.length,
    losses: losing.length,
    winRatePct: Math.round((winning.length / entries.length) * 1000) / 10,
    averageGainUsd: averageGainUsd !== null ? Math.round(averageGainUsd * 100) / 100 : null,
    averageLossUsd: averageLossUsd !== null ? Math.round(averageLossUsd * 100) / 100 : null,
    profitFactor: profitFactor !== null ? Math.round(profitFactor * 100) / 100 : null,
    averageRiskReward: averageRiskReward !== null ? Math.round(averageRiskReward * 100) / 100 : null,
    totalNetPnlUsd: Math.round(totalNetPnlUsd * 100) / 100,
    bySetup: aggregateGroup(entries, (e) => e.setup),
    byInstrument: aggregateGroup(entries, (e) => e.instrument.toUpperCase()),
    byWeekday: aggregateGroup(entries, (e) => {
      const d = new Date(`${e.tradeDate}T12:00:00Z`);
      return Number.isNaN(d.getTime()) ? '—' : WEEKDAYS_RU[d.getUTCDay()];
    }),
    repeatedMistakes,
  };
}
