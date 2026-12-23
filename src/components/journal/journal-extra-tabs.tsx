'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Camera,
  Eye,
  ArrowUpRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { JournalEntry } from '@/lib/journal/analytics';

const MONTHS_RU = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',
];
const WEEKDAYS_HEADER = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

function fmtUsd(val: number): string {
  const abs = Math.abs(val);
  const s = abs.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${val >= 0 ? '+' : '-'}$${s}`;
}

// ============================================================
// 1. Monthly Journal Calendar (from tosolini/tradingjournal)
// ============================================================

export function JournalCalendarTab({ entries }: { entries: JournalEntry[] }) {
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const byDate = useMemo(() => {
    const map = new Map<string, { pnl: number; count: number; trades: JournalEntry[] }>();
    for (const e of entries) {
      const cur = map.get(e.tradeDate) ?? { pnl: 0, count: 0, trades: [] };
      cur.pnl += e.resultUsd;
      cur.count += 1;
      cur.trades.push(e);
      map.set(e.tradeDate, cur);
    }
    return map;
  }, [entries]);

  const cells = useMemo(() => {
    const first = new Date(cursor.year, cursor.month, 1);
    const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();
    // Monday-first index (0..6)
    const startOffset = (first.getDay() + 6) % 7;
    const arr: ({ dateStr: string; day: number } | null)[] = [];
    for (let i = 0; i < startOffset; i++) arr.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const mm = String(cursor.month + 1).padStart(2, '0');
      const dd = String(d).padStart(2, '0');
      arr.push({ dateStr: `${cursor.year}-${mm}-${dd}`, day: d });
    }
    return arr;
  }, [cursor]);

  const monthStats = useMemo(() => {
    const prefix = `${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}`;
    const list = entries.filter((e) => e.tradeDate.startsWith(prefix));
    const pnl = list.reduce((s, e) => s + e.resultUsd, 0);
    const greenDays = new Set<string>();
    const redDays = new Set<string>();
    for (const [dt, info] of byDate.entries()) {
      if (!dt.startsWith(prefix)) continue;
      if (info.pnl > 0) greenDays.add(dt);
      else if (info.pnl < 0) redDays.add(dt);
    }
    return { count: list.length, pnl, greenDays: greenDays.size, redDays: redDays.size };
  }, [cursor, entries, byDate]);

  const prevMonth = () => {
    setSelectedDay(null);
    setCursor((c) => (c.month === 0 ? { year: c.year - 1, month: 11 } : { ...c, month: c.month - 1 }));
  };
  const nextMonth = () => {
    setSelectedDay(null);
    setCursor((c) => (c.month === 11 ? { year: c.year + 1, month: 0 } : { ...c, month: c.month + 1 }));
  };

  const selectedDayInfo = selectedDay ? byDate.get(selectedDay) : null;

  return (
    <div className="space-y-4">
      <Card className="bg-slate-900/80 border-slate-800">
        <CardHeader className="pb-3 flex flex-row flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={prevMonth} className="px-2">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <CardTitle className="text-base min-w-[160px] text-center">
              {MONTHS_RU[cursor.month]} {cursor.year}
            </CardTitle>
            <Button variant="outline" size="sm" onClick={nextMonth} className="px-2">
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
            <span className="text-slate-400">Сделок: {monthStats.count}</span>
            <span className="text-emerald-400">Плюсовых дней: {monthStats.greenDays}</span>
            <span className="text-rose-400">Минусовых дней: {monthStats.redDays}</span>
            <span className={monthStats.pnl >= 0 ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
              Итого: {fmtUsd(monthStats.pnl)}
            </span>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-slate-400 mb-1.5">
            {WEEKDAYS_HEADER.map((d) => (
              <div key={d} className="py-1">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {cells.map((cell, idx) => {
              if (!cell) {
                return <div key={`empty-${idx}`} className="h-20 rounded-lg bg-slate-950/30" />;
              }
              const info = byDate.get(cell.dateStr);
              const isSelected = selectedDay === cell.dateStr;
              const tone = !info
                ? 'bg-slate-950/60 border-slate-800/70'
                : info.pnl > 0
                  ? 'bg-emerald-950/40 border-emerald-500/40'
                  : info.pnl < 0
                    ? 'bg-rose-950/40 border-rose-500/40'
                    : 'bg-slate-800/50 border-slate-700';

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => setSelectedDay(cell.dateStr)}
                  className={`h-20 p-1.5 rounded-lg border text-left flex flex-col justify-between transition-all ${tone} ${
                    isSelected ? 'ring-2 ring-emerald-400' : 'hover:border-slate-500'
                  }`}
                >
                  <span className="text-[11px] font-mono text-slate-400">{cell.day}</span>
                  {info && (
                    <div className="space-y-0.5">
                      <div
                        className={`text-[11px] font-mono font-bold truncate ${
                          info.pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {info.pnl >= 0 ? '+' : '-'}${Math.abs(info.pnl).toFixed(0)}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {info.count} {info.count === 1 ? 'сд.' : 'сд.'}
                      </div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {selectedDay && (
        <Card className="bg-slate-900/80 border-slate-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">
              Сделки за {selectedDay} {selectedDayInfo ? `(${fmtUsd(selectedDayInfo.pnl)})` : ''}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!selectedDayInfo ? (
              <p className="text-xs text-slate-500">В этот день сделок не было.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {selectedDayInfo.trades.map((t) => (
                  <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-slate-950 border border-slate-800">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-white">{t.symbol}</span>
                      <Badge variant="outline" className="text-[10px] uppercase">{t.instrument}</Badge>
                      <span className="text-slate-400">{t.setup || t.strategy}</span>
                    </div>
                    <span className={`font-mono font-bold ${t.resultUsd >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {fmtUsd(t.resultUsd)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ============================================================
// 2. Scouting / Trade Ideas (from tosolini/tradingjournal)
// ============================================================

interface ScoutingIdea {
  id: string;
  symbol: string;
  direction: 'long' | 'short';
  entry: string;
  stop: string;
  target: string;
  note: string;
  status: 'watching' | 'triggered' | 'archived';
  createdAt: string;
}

export function JournalScoutingTab({
  storageScope,
  onPromoteToTrade,
}: {
  storageScope: string;
  onPromoteToTrade: (idea: { symbol: string; direction: 'long' | 'short'; entry: string; setup: string }) => void;
}) {
  const key = `alpha_journal_scouting_${storageScope}`;
  const [ideas, setIdeas] = useState<ScoutingIdea[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [symbol, setSymbol] = useState('');
  const [direction, setDirection] = useState<'long' | 'short'>('long');
  const [entry, setEntry] = useState('');
  const [stop, setStop] = useState('');
  const [target, setTarget] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const qs = storageScope !== 'self' ? `?clientId=${encodeURIComponent(storageScope)}` : '';
        const res = await fetch(`/api/journal/extras${qs}`, { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (active && Array.isArray(data.ideas)) {
            setIdeas(data.ideas);
            setLoaded(true);
            return;
          }
        }
      } catch {
        // fallback below
      }
      try {
        const raw = localStorage.getItem(key);
        if (active && raw) setIdeas(JSON.parse(raw));
      } catch {
        // ignore
      } finally {
        if (active) setLoaded(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [key, storageScope]);

  useEffect(() => {
    if (!loaded || storageScope !== 'self') return;
    try {
      localStorage.setItem(key, JSON.stringify(ideas));
    } catch {
      // ignore
    }
    const timer = window.setTimeout(() => {
      void fetch('/api/journal/extras', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'ideas', items: ideas }),
      }).catch(() => {});
    }, 500);
    return () => window.clearTimeout(timer);
  }, [key, ideas, loaded, storageScope]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!symbol.trim()) return;
    setIdeas((prev) => [
      {
        id: `idea-${Date.now()}`,
        symbol: symbol.trim().toUpperCase(),
        direction,
        entry,
        stop,
        target,
        note,
        status: 'watching',
        createdAt: new Date().toISOString().split('T')[0],
      },
      ...prev,
    ]);
    setSymbol('');
    setEntry('');
    setStop('');
    setTarget('');
    setNote('');
  };

  return (
    <div className="space-y-4">
      <Card className="bg-slate-900/80 border-slate-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <Eye className="h-4 w-4 text-sky-400" />
            Новая идея для скаутинга (Watchlist / План сделки)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="space-y-3">
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              <input
                value={symbol}
                onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                required
                placeholder="Тикер (напр. NVDA)"
                className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white font-mono uppercase"
              />
              <select
                value={direction}
                onChange={(e) => setDirection(e.target.value as 'long' | 'short')}
                className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-200"
              >
                <option value="long">Лонг</option>
                <option value="short">Шорт</option>
              </select>
              <input
                value={entry}
                onChange={(e) => setEntry(e.target.value)}
                placeholder="Зона входа ($)"
                className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white font-mono"
              />
              <input
                value={stop}
                onChange={(e) => setStop(e.target.value)}
                placeholder="Стоп ($)"
                className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white font-mono"
              />
              <input
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                placeholder="Цель ($)"
                className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white font-mono"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Условия входа, катализатор, уровень 1H..."
                className="flex-1 min-w-[220px] rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-100"
              />
              <Button type="submit" size="sm" className="gap-1.5">
                <Plus className="h-3.5 w-3.5" />
                Добавить идею
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {ideas.length === 0 ? (
        <p className="text-xs text-slate-500">Пока нет идей в наблюдении.</p>
      ) : (
        <div className="grid md:grid-cols-2 gap-3">
          {ideas.map((idea) => (
            <Card key={idea.id} className="bg-slate-900/80 border-slate-800">
              <CardContent className="p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-mono font-bold text-white">{idea.symbol}</span>
                    <Badge variant={idea.direction === 'long' ? 'default' : 'secondary'} className="text-[10px]">
                      {idea.direction === 'long' ? 'Лонг' : 'Шорт'}
                    </Badge>
                    <span className="text-slate-500">{idea.createdAt}</span>
                  </div>
                  <button
                    onClick={() => setIdeas((prev) => prev.filter((x) => x.id !== idea.id))}
                    className="text-slate-500 hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-3 font-mono text-slate-300">
                  <span>Вход: {idea.entry || '—'}</span>
                  <span className="text-rose-300">Стоп: {idea.stop || '—'}</span>
                  <span className="text-emerald-300">Цель: {idea.target || '—'}</span>
                </div>
                {idea.note && <p className="text-slate-400">{idea.note}</p>}
                <div className="pt-1">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      onPromoteToTrade({
                        symbol: idea.symbol,
                        direction: idea.direction,
                        entry: idea.entry,
                        setup: idea.note || 'Из скаутинга',
                      })
                    }
                    className="gap-1 text-[11px] h-7"
                  >
                    В журнал сделок <ArrowUpRight className="h-3 w-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================
// 3. Mark-to-Market Snapshots (from tosolini/tradingjournal)
// ============================================================

interface EquitySnapshot {
  id: string;
  date: string;
  equity: number;
  note: string;
}

export function JournalSnapshotsTab({ storageScope }: { storageScope: string }) {
  const key = `alpha_journal_snapshots_${storageScope}`;
  const [snapshots, setSnapshots] = useState<EquitySnapshot[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [equity, setEquity] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const qs = storageScope !== 'self' ? `?clientId=${encodeURIComponent(storageScope)}` : '';
        const res = await fetch(`/api/journal/extras${qs}`, { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (active && Array.isArray(data.snapshots)) {
            setSnapshots(data.snapshots);
            setLoaded(true);
            return;
          }
        }
      } catch {
        // fallback below
      }
      try {
        const raw = localStorage.getItem(key);
        if (active && raw) setSnapshots(JSON.parse(raw));
      } catch {
        // ignore
      } finally {
        if (active) setLoaded(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [key, storageScope]);

  useEffect(() => {
    if (!loaded || storageScope !== 'self') return;
    try {
      localStorage.setItem(key, JSON.stringify(snapshots));
    } catch {
      // ignore
    }
    const timer = window.setTimeout(() => {
      void fetch('/api/journal/extras', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'snapshots', items: snapshots }),
      }).catch(() => {});
    }, 500);
    return () => window.clearTimeout(timer);
  }, [key, snapshots, loaded, storageScope]);

  const sorted = useMemo(
    () => [...snapshots].sort((a, b) => a.date.localeCompare(b.date)),
    [snapshots]
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(equity);
    if (!Number.isFinite(val) || val < 0) return;
    setSnapshots((prev) => [
      ...prev,
      { id: `snap-${Date.now()}`, date, equity: val, note: note.trim() },
    ]);
    setEquity('');
    setNote('');
  };

  return (
    <div className="space-y-4">
      <Card className="bg-slate-900/80 border-slate-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <Camera className="h-4 w-4 text-emerald-400" />
            Снимок капитала (Mark-to-Market)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="grid sm:grid-cols-4 gap-2.5">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
            />
            <input
              type="number"
              step="0.01"
              value={equity}
              onChange={(e) => setEquity(e.target.value)}
              required
              placeholder="Баланс счёта ($)"
              className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white font-mono"
            />
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Комментарий (напр. после отчёта)"
              className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-100"
            />
            <Button type="submit" size="sm" className="gap-1.5">
              <Plus className="h-3.5 w-3.5" />
              Записать снимок
            </Button>
          </form>
        </CardContent>
      </Card>

      {sorted.length > 0 && (
        <Card className="bg-slate-900/80 border-slate-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Динамика капитала по снимкам</CardTitle>
          </CardHeader>
          <CardContent className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sorted}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="date" stroke="#64748b" tick={{ fontSize: 11 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 11 }} tickFormatter={(v) => `$${v}`} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px' }}
                  formatter={(v: number) => `$${v.toLocaleString('en-US')}`}
                />
                <Area type="monotone" dataKey="equity" name="Капитал" stroke="#10b981" fill="rgba(16,185,129,0.18)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {sorted.length > 0 && (
        <div className="space-y-2 text-xs">
          {[...sorted].reverse().map((s) => (
            <div key={s.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-900/80 border border-slate-800">
              <div className="flex items-center gap-3">
                <span className="font-mono text-slate-400">{s.date}</span>
                <span className="font-mono font-bold text-white">${s.equity.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                {s.note && <span className="text-slate-400">{s.note}</span>}
              </div>
              <button
                onClick={() => setSnapshots((prev) => prev.filter((x) => x.id !== s.id))}
                className="text-slate-500 hover:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
