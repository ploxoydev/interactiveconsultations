import fs from 'fs';
import path from 'path';
import type { HistoricalBar } from '@/lib/market/provider';

export interface ReplayTrade {
  id: string;
  direction: 'long' | 'short';
  entryBarIndex: number;
  entryDate: string;
  entryPrice: number;
  quantity: number;
  exitBarIndex: number | null;
  exitDate: string | null;
  exitPrice: number | null;
  realizedPnlUsd: number | null;
}

export interface ReplaySessionServerRecord {
  id: string;
  userId: string;
  symbol: string;
  interval: string;
  range: string;
  status: 'active' | 'finished';
  dataStatus: string;
  minVisibleCount: number;
  visibleCount: number;
  fullBars: HistoricalBar[];
  trades: ReplayTrade[];
  createdAt: string;
  updatedAt: string;
}

export interface ReplaySessionClientView {
  id: string;
  userId: string;
  symbol: string;
  interval: string;
  range: string;
  status: 'active' | 'finished';
  dataStatus: string;
  minVisibleCount: number;
  visibleCount: number;
  totalBars: number;
  hasMore: boolean;
  visibleBars: HistoricalBar[];
  trades: ReplayTrade[];
  realizedPnlUsd: number;
  unrealizedPnlUsd: number;
  isSimulated: true;
  createdAt: string;
  updatedAt: string;
}

const REPLAY_FILE = path.join(process.cwd(), 'data', 'dev-replay-store.json');

const g = globalThis as unknown as {
  __ALPHA_REPLAY_MAP__?: Map<string, ReplaySessionServerRecord>;
  __ALPHA_REPLAY_LOADED__?: boolean;
};

if (!g.__ALPHA_REPLAY_MAP__) {
  g.__ALPHA_REPLAY_MAP__ = new Map();
}

function ensureLoaded() {
  if (g.__ALPHA_REPLAY_LOADED__) return;
  g.__ALPHA_REPLAY_LOADED__ = true;
  try {
    if (fs.existsSync(REPLAY_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(REPLAY_FILE, 'utf8')) as ReplaySessionServerRecord[];
      if (Array.isArray(parsed)) {
        for (const r of parsed) g.__ALPHA_REPLAY_MAP__!.set(r.id, r);
      }
    }
  } catch {
    // ignore corrupted cache
  }
}

function persistReplays() {
  try {
    fs.mkdirSync(path.dirname(REPLAY_FILE), { recursive: true });
    fs.writeFileSync(
      REPLAY_FILE,
      JSON.stringify(Array.from(g.__ALPHA_REPLAY_MAP__!.values()), null, 2),
      'utf8'
    );
  } catch {
    // ignore read-only fs
  }
}

/**
 * Strictly slices `fullBars` to `[0, visibleCount)` so future candles NEVER reach the client payload.
 */
export function sanitizeReplayForClient(rec: ReplaySessionServerRecord): ReplaySessionClientView {
  const visibleBars = rec.fullBars.slice(0, rec.visibleCount);
  const currentBar = visibleBars[visibleBars.length - 1];
  const currentPrice = currentBar?.close ?? 0;

  let realizedPnlUsd = 0;
  let unrealizedPnlUsd = 0;

  for (const t of rec.trades) {
    if (t.realizedPnlUsd !== null) {
      realizedPnlUsd += t.realizedPnlUsd;
    } else if (currentPrice > 0) {
      const diff = t.direction === 'long' ? currentPrice - t.entryPrice : t.entryPrice - currentPrice;
      unrealizedPnlUsd += diff * t.quantity;
    }
  }

  return {
    id: rec.id,
    userId: rec.userId,
    symbol: rec.symbol,
    interval: rec.interval,
    range: rec.range,
    status: rec.status,
    dataStatus: rec.dataStatus,
    minVisibleCount: rec.minVisibleCount,
    visibleCount: rec.visibleCount,
    totalBars: rec.fullBars.length,
    hasMore: rec.visibleCount < rec.fullBars.length,
    visibleBars,
    trades: rec.trades,
    realizedPnlUsd: Number(realizedPnlUsd.toFixed(2)),
    unrealizedPnlUsd: Number(unrealizedPnlUsd.toFixed(2)),
    isSimulated: true,
    createdAt: rec.createdAt,
    updatedAt: rec.updatedAt,
  };
}

export function listReplaySessionsForUser(userId: string, isAdmin: boolean): ReplaySessionClientView[] {
  ensureLoaded();
  return Array.from(g.__ALPHA_REPLAY_MAP__!.values())
    .filter((r) => isAdmin || r.userId === userId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map(sanitizeReplayForClient);
}

export function createReplaySession(params: {
  userId: string;
  symbol: string;
  interval: string;
  range: string;
  dataStatus: string;
  fullBars: HistoricalBar[];
  startDate?: string;
}): ReplaySessionClientView {
  ensureLoaded();
  const total = params.fullBars.length;
  let initialVisible = Math.min(total, Math.max(20, Math.floor(total * 0.35)));

  if (params.startDate && total > 15) {
    const idx = params.fullBars.findIndex((b) => b.date >= params.startDate!);
    if (idx >= 10 && idx < total - 2) {
      initialVisible = idx + 1;
    }
  }

  const now = new Date().toISOString();
  const rec: ReplaySessionServerRecord = {
    id: `rep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    userId: params.userId,
    symbol: params.symbol,
    interval: params.interval,
    range: params.range,
    status: 'active',
    dataStatus: params.dataStatus,
    minVisibleCount: Math.min(initialVisible, 10),
    visibleCount: initialVisible,
    fullBars: params.fullBars,
    trades: [],
    createdAt: now,
    updatedAt: now,
  };

  g.__ALPHA_REPLAY_MAP__!.set(rec.id, rec);
  persistReplays();
  return sanitizeReplayForClient(rec);
}

export function getReplaySession(id: string): ReplaySessionServerRecord | null {
  ensureLoaded();
  return g.__ALPHA_REPLAY_MAP__!.get(id) ?? null;
}

export function stepReplaySession(id: string, delta: number): ReplaySessionClientView | null {
  ensureLoaded();
  const rec = g.__ALPHA_REPLAY_MAP__!.get(id);
  if (!rec) return null;

  const next = Math.max(rec.minVisibleCount, Math.min(rec.fullBars.length, rec.visibleCount + delta));
  rec.visibleCount = next;
  rec.updatedAt = new Date().toISOString();
  persistReplays();
  return sanitizeReplayForClient(rec);
}

export function executeReplayTrade(
  id: string,
  action: 'open_long' | 'open_short' | 'close_all',
  quantity = 10
): ReplaySessionClientView | null {
  ensureLoaded();
  const rec = g.__ALPHA_REPLAY_MAP__!.get(id);
  if (!rec || rec.visibleCount === 0) return null;

  const currentIdx = rec.visibleCount - 1;
  const bar = rec.fullBars[currentIdx];
  if (!bar) return null;

  if (action === 'close_all') {
    for (const t of rec.trades) {
      if (t.exitPrice === null) {
        t.exitBarIndex = currentIdx;
        t.exitDate = bar.date;
        t.exitPrice = bar.close;
        const diff = t.direction === 'long' ? bar.close - t.entryPrice : t.entryPrice - bar.close;
        t.realizedPnlUsd = Number((diff * t.quantity).toFixed(2));
      }
    }
  } else {
    rec.trades.push({
      id: `rtr-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      direction: action === 'open_long' ? 'long' : 'short',
      entryBarIndex: currentIdx,
      entryDate: bar.date,
      entryPrice: bar.close,
      quantity: Math.max(1, quantity),
      exitBarIndex: null,
      exitDate: null,
      exitPrice: null,
      realizedPnlUsd: null,
    });
  }

  rec.updatedAt = new Date().toISOString();
  persistReplays();
  return sanitizeReplayForClient(rec);
}

export function finishReplaySession(id: string): ReplaySessionClientView | null {
  ensureLoaded();
  const rec = g.__ALPHA_REPLAY_MAP__!.get(id);
  if (!rec) return null;
  rec.status = 'finished';
  rec.updatedAt = new Date().toISOString();
  persistReplays();
  return sanitizeReplayForClient(rec);
}
