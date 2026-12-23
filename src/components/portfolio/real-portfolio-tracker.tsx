'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Plus,
  Trash2,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  PieChart as PieIcon,
  Pencil,
  Check,
  X,
  Briefcase,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from 'recharts';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export interface PortfolioPosition {
  id: string;
  symbol: string;
  shares: number;
  avgPrice: number;
  sector?: string;
}

interface QuoteInfo {
  price: number;
  changePct: number;
  name?: string;
}

interface FundInfo {
  sector?: string | null;
}

const STORAGE_KEY = 'alpha_real_portfolio_positions_v1';

const CHART_COLORS = [
  '#10b981', '#06b6d4', '#8b5cf6', '#f59e0b', '#ef4444',
  '#3b82f6', '#ec4899', '#14b8a6', '#f97316', '#84cc16',
  '#6366f1', '#eab308',
];

const SECTOR_OPTIONS = [
  'Technology',
  'Communication Services',
  'Consumer Cyclical',
  'Financial Services',
  'Healthcare',
  'Energy',
  'Industrials',
  'Consumer Defensive',
  'Utilities',
  'Real Estate',
  'Basic Materials',
  'ETF / Индексы',
  'Другое',
];

const DEFAULT_POSITIONS: PortfolioPosition[] = [
  { id: 'pos-1', symbol: 'NVDA', shares: 10, avgPrice: 120, sector: 'Technology' },
  { id: 'pos-2', symbol: 'AAPL', shares: 5, avgPrice: 220, sector: 'Technology' },
  { id: 'pos-3', symbol: 'SPY', shares: 3, avgPrice: 580, sector: 'ETF / Индексы' },
];

function fmtUsd(val: number, showSign = false): string {
  const abs = Math.abs(val);
  const str = abs.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (showSign) return `${val >= 0 ? '+' : '-'}$${str}`;
  return `${val < 0 ? '-' : ''}$${str}`;
}

export function RealPortfolioTracker({
  clientId,
  readOnly = false,
}: {
  clientId?: string;
  readOnly?: boolean;
} = {}) {
  const [positions, setPositions] = useState<PortfolioPosition[]>(clientId ? [] : DEFAULT_POSITIONS);
  const [hydrated, setHydrated] = useState(false);

  const [quotes, setQuotes] = useState<Record<string, QuoteInfo>>({});
  const [sectors, setSectors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [spyChangePct, setSpyChangePct] = useState<number | null>(null);

  // Add position form
  const [newSymbol, setNewSymbol] = useState('');
  const [newShares, setNewShares] = useState('');
  const [newAvgPrice, setNewAvgPrice] = useState('');
  const [newSector, setNewSector] = useState('');

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editShares, setEditShares] = useState('');
  const [editAvgPrice, setEditAvgPrice] = useState('');
  const [editSector, setEditSector] = useState('');

  // Hydrate from server (/api/portfolio/positions) with localStorage fallback
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const url = clientId
          ? `/api/portfolio/positions?clientId=${encodeURIComponent(clientId)}`
          : '/api/portfolio/positions';
        const res = await fetch(url, { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (active && Array.isArray(data.positions) && data.positions.length > 0) {
            setPositions(data.positions);
            setHydrated(true);
            return;
          }
        }
      } catch {
        // ignore network errors
      }
      if (!clientId) {
        try {
          const saved = localStorage.getItem(STORAGE_KEY);
          if (saved) {
            const parsed = JSON.parse(saved);
            if (active && Array.isArray(parsed)) setPositions(parsed);
          }
        } catch {
          // ignore
        }
      }
      if (active) setHydrated(true);
    })();
    return () => {
      active = false;
    };
  }, [clientId]);

  useEffect(() => {
    if (!hydrated || readOnly) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(positions));
    } catch {
      // ignore
    }
    const timer = window.setTimeout(() => {
      void fetch('/api/portfolio/positions', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ positions }),
      }).catch(() => {});
    }, 500);
    return () => window.clearTimeout(timer);
  }, [positions, hydrated, readOnly]);

  const fetchMarket = useCallback(
    async (force = false) => {
      const syms = Array.from(new Set([...positions.map((p) => p.symbol.toUpperCase()).filter(Boolean), 'SPY']));
      if (syms.length === 0) return;

      setLoading(true);
      try {
        const res = await fetch(
          `/api/market?symbols=${encodeURIComponent(syms.join(','))}${force ? '&refresh=true' : ''}`,
          { cache: 'no-store' }
        );
        if (!res.ok) return;
        const data = await res.json();

        const nextQuotes: Record<string, QuoteInfo> = {};
        const nextSectors: Record<string, string> = {};

        for (const s of syms) {
          const q = data.quotes?.[s];
          const f: FundInfo | undefined = data.fundamentals?.[s];
          if (q && q.price > 0) {
            nextQuotes[s] = {
              price: Number(q.price),
              changePct: Number(q.changePct ?? 0),
              name: q.name,
            };
          }
          if (f?.sector) {
            nextSectors[s] = f.sector;
          }
        }

        if (typeof data.quotes?.SPY?.changePct === 'number') {
          setSpyChangePct(Number(data.quotes.SPY.changePct));
        }

        setQuotes((prev) => ({ ...prev, ...nextQuotes }));
        setSectors((prev) => ({ ...prev, ...nextSectors }));
        setLastUpdated(new Date().toLocaleTimeString('ru-RU'));
      } catch {
        // ignore network issues
      } finally {
        setLoading(false);
      }
    },
    [positions]
  );

  useEffect(() => {
    if (!hydrated) return;
    void fetchMarket(false);
    const id = window.setInterval(() => {
      void fetchMarket(false);
    }, 60_000);
    return () => window.clearInterval(id);
  }, [hydrated, fetchMarket]);

  function handleAddPosition(e: React.FormEvent) {
    e.preventDefault();
    const sym = newSymbol.trim().toUpperCase();
    const shares = parseFloat(newShares);
    const avgPrice = parseFloat(newAvgPrice);
    if (!sym || !Number.isFinite(shares) || shares <= 0 || !Number.isFinite(avgPrice) || avgPrice <= 0) {
      return;
    }

    setPositions((prev) => [
      ...prev,
      {
        id: `pos-${Date.now()}`,
        symbol: sym,
        shares,
        avgPrice,
        sector: newSector || undefined,
      },
    ]);
    setNewSymbol('');
    setNewShares('');
    setNewAvgPrice('');
    setNewSector('');
  }

  function startEdit(pos: PortfolioPosition) {
    setEditingId(pos.id);
    setEditShares(String(pos.shares));
    setEditAvgPrice(String(pos.avgPrice));
    setEditSector(pos.sector || sectors[pos.symbol] || 'Другое');
  }

  function saveEdit(id: string) {
    const shares = parseFloat(editShares);
    const avgPrice = parseFloat(editAvgPrice);
    if (!Number.isFinite(shares) || shares <= 0 || !Number.isFinite(avgPrice) || avgPrice <= 0) {
      return;
    }
    setPositions((prev) =>
      prev.map((p) => (p.id === id ? { ...p, shares, avgPrice, sector: editSector } : p))
    );
    setEditingId(null);
  }

  function deletePosition(id: string) {
    setPositions((prev) => prev.filter((p) => p.id !== id));
  }

  const enriched = useMemo(() => {
    return positions.map((p) => {
      const sym = p.symbol.toUpperCase();
      const q = quotes[sym];
      const livePrice = q?.price ?? p.avgPrice;
      const changePct = q?.changePct ?? 0;
      const costBasis = p.shares * p.avgPrice;
      const marketValue = p.shares * livePrice;
      const totalPnl = marketValue - costBasis;
      const totalPnlPct = costBasis > 0 ? (totalPnl / costBasis) * 100 : 0;

      const prevClose = changePct !== -100 ? livePrice / (1 + changePct / 100) : livePrice;
      const dayPnl = (livePrice - prevClose) * p.shares;
      const resolvedSector = p.sector || sectors[sym] || (['SPY', 'QQQ', 'VTI', 'IWM', 'TLT', 'GLD', 'SCHD'].includes(sym) ? 'ETF / Индексы' : 'Другое');

      return {
        ...p,
        symbol: sym,
        name: q?.name || sym,
        livePrice,
        changePct,
        costBasis,
        marketValue,
        totalPnl,
        totalPnlPct,
        dayPnl,
        sector: resolvedSector,
        hasLivePrice: Boolean(q?.price),
      };
    });
  }, [positions, quotes, sectors]);

  const summary = useMemo(() => {
    const totalValue = enriched.reduce((acc, r) => acc + r.marketValue, 0);
    const totalCost = enriched.reduce((acc, r) => acc + r.costBasis, 0);
    const totalPnl = totalValue - totalCost;
    const totalPnlPct = totalCost > 0 ? (totalPnl / totalCost) * 100 : 0;
    const dayPnl = enriched.reduce((acc, r) => acc + r.dayPnl, 0);
    const prevValue = totalValue - dayPnl;
    const dayPnlPct = prevValue > 0 ? (dayPnl / prevValue) * 100 : 0;

    return { totalValue, totalCost, totalPnl, totalPnlPct, dayPnl, dayPnlPct };
  }, [enriched]);

  const tickerAllocation = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of enriched) {
      map.set(r.symbol, (map.get(r.symbol) ?? 0) + r.marketValue);
    }
    return Array.from(map.entries())
      .map(([name, value]) => ({
        name,
        value: Number(value.toFixed(2)),
        pct: summary.totalValue > 0 ? (value / summary.totalValue) * 100 : 0,
      }))
      .sort((a, b) => b.value - a.value);
  }, [enriched, summary.totalValue]);

  const sectorAllocation = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of enriched) {
      map.set(r.sector, (map.get(r.sector) ?? 0) + r.marketValue);
    }
    return Array.from(map.entries())
      .map(([name, value]) => ({
        name,
        value: Number(value.toFixed(2)),
        pct: summary.totalValue > 0 ? (value / summary.totalValue) * 100 : 0,
      }))
      .sort((a, b) => b.value - a.value);
  }, [enriched, summary.totalValue]);

  return (
    <div className="space-y-6">
      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-slate-900/80 border-slate-800">
          <CardContent className="p-4">
            <div className="text-xs text-slate-400">Текущая стоимость портфеля</div>
            <div className="text-2xl font-mono font-bold text-white mt-1">
              {fmtUsd(summary.totalValue)}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              Позиций: {positions.length}
              {lastUpdated ? ` · обновлено ${lastUpdated}` : ''}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/80 border-slate-800">
          <CardContent className="p-4">
            <div className="text-xs text-slate-400">Вложено (Cost Basis)</div>
            <div className="text-2xl font-mono font-bold text-slate-200 mt-1">
              {fmtUsd(summary.totalCost)}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">Сумма по ценам входа</div>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/80 border-slate-800">
          <CardContent className="p-4">
            <div className="text-xs text-slate-400 flex items-center justify-between">
              <span>Дневной P&amp;L</span>
              {summary.dayPnl >= 0 ? (
                <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <TrendingDown className="h-3.5 w-3.5 text-rose-400" />
              )}
            </div>
            <div
              className={cn(
                'text-2xl font-mono font-bold mt-1',
                summary.dayPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
              )}
            >
              {fmtUsd(summary.dayPnl, true)}
            </div>
            <div
              className={cn(
                'text-xs font-mono mt-1',
                summary.dayPnlPct >= 0 ? 'text-emerald-400' : 'text-rose-400'
              )}
            >
              {summary.dayPnlPct >= 0 ? '+' : ''}
              {summary.dayPnlPct.toFixed(2)}% за сегодня
              {spyChangePct !== null && (
                <span className="text-slate-400 ml-1.5">
                  (SPY: {spyChangePct >= 0 ? '+' : ''}{spyChangePct.toFixed(2)}%)
                </span>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/80 border-slate-800">
          <CardContent className="p-4">
            <div className="text-xs text-slate-400 flex items-center justify-between">
              <span>Общий P&amp;L (за всё время)</span>
              {summary.totalPnl >= 0 ? (
                <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <TrendingDown className="h-3.5 w-3.5 text-rose-400" />
              )}
            </div>
            <div
              className={cn(
                'text-2xl font-mono font-bold mt-1',
                summary.totalPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
              )}
            >
              {fmtUsd(summary.totalPnl, true)}
            </div>
            <div
              className={cn(
                'text-xs font-mono mt-1',
                summary.totalPnlPct >= 0 ? 'text-emerald-400' : 'text-rose-400'
              )}
            >
              {summary.totalPnlPct >= 0 ? '+' : ''}
              {summary.totalPnlPct.toFixed(2)}% от входа
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Add Position Form */}
      {!readOnly && (
      <Card className="bg-slate-900/80 border-slate-800">
        <CardHeader className="pb-3 flex flex-row items-center justify-between gap-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Briefcase className="h-4 w-4 text-emerald-400" />
            Добавить позицию в портфель
          </CardTitle>
          <Button
            size="sm"
            variant="outline"
            onClick={() => void fetchMarket(true)}
            disabled={loading}
            className="gap-1.5 text-xs"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
            Обновить котировки
          </Button>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAddPosition} className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            <input
              value={newSymbol}
              onChange={(e) => setNewSymbol(e.target.value.toUpperCase())}
              placeholder="Тикер (напр. MSFT)"
              required
              className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-100 uppercase font-mono"
            />
            <input
              type="number"
              step="any"
              min="0.0001"
              value={newShares}
              onChange={(e) => setNewShares(e.target.value)}
              placeholder="Кол-во акций"
              required
              className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-100 font-mono"
            />
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={newAvgPrice}
              onChange={(e) => setNewAvgPrice(e.target.value)}
              placeholder="Цена входа ($)"
              required
              className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-100 font-mono"
            />
            <select
              value={newSector}
              onChange={(e) => setNewSector(e.target.value)}
              className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-200"
            >
              <option value="">Сектор (авто из Yahoo)</option>
              {SECTOR_OPTIONS.map((sec) => (
                <option key={sec} value={sec}>
                  {sec}
                </option>
              ))}
            </select>
            <Button type="submit" size="sm" className="gap-1.5">
              <Plus className="h-3.5 w-3.5" />
              Добавить бумагу
            </Button>
          </form>
        </CardContent>
      </Card>
      )}

      {/* Positions Table */}
      <Card className="bg-slate-900/80 border-slate-800">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Позиции в портфеле ({enriched.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {enriched.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">
              Добавьте первую бумагу выше — цены и P&amp;L подтянутся автоматически из Yahoo Finance.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2 pr-3">Тикер / Сектор</th>
                    <th className="py-2 pr-3 text-right">Акций</th>
                    <th className="py-2 pr-3 text-right">Вход ($)</th>
                    <th className="py-2 pr-3 text-right">Текущая ($)</th>
                    <th className="py-2 pr-3 text-right">Стоимость ($)</th>
                    <th className="py-2 pr-3 text-right">Дневной P&amp;L</th>
                    <th className="py-2 pr-3 text-right">Общий P&amp;L</th>
                    <th className="py-2 pr-3 text-right">Доля</th>
                    <th className="py-2 text-right">Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {enriched.map((row) => {
                    const isEditing = editingId === row.id;
                    const weightPct =
                      summary.totalValue > 0 ? (row.marketValue / summary.totalValue) * 100 : 0;

                    return (
                      <tr key={row.id} className="border-b border-slate-800/60 hover:bg-slate-950/40">
                        <td className="py-2.5 pr-3">
                          <div className="font-mono font-bold text-white">{row.symbol}</div>
                          {isEditing ? (
                            <select
                              value={editSector}
                              onChange={(e) => setEditSector(e.target.value)}
                              className="mt-1 rounded bg-slate-950 border border-slate-700 px-1.5 py-0.5 text-[11px] text-slate-200"
                            >
                              {SECTOR_OPTIONS.map((sec) => (
                                <option key={sec} value={sec}>
                                  {sec}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <div className="text-[11px] text-slate-500">{row.sector}</div>
                          )}
                        </td>
                        <td className="py-2.5 pr-3 text-right font-mono text-slate-200">
                          {isEditing ? (
                            <input
                              type="number"
                              step="any"
                              value={editShares}
                              onChange={(e) => setEditShares(e.target.value)}
                              className="w-20 rounded bg-slate-950 border border-slate-700 px-2 py-1 text-right text-xs text-white"
                            />
                          ) : (
                            row.shares
                          )}
                        </td>
                        <td className="py-2.5 pr-3 text-right font-mono text-slate-300">
                          {isEditing ? (
                            <input
                              type="number"
                              step="0.01"
                              value={editAvgPrice}
                              onChange={(e) => setEditAvgPrice(e.target.value)}
                              className="w-24 rounded bg-slate-950 border border-slate-700 px-2 py-1 text-right text-xs text-white"
                            />
                          ) : (
                            fmtUsd(row.avgPrice)
                          )}
                        </td>
                        <td className="py-2.5 pr-3 text-right font-mono">
                          <div className="text-white">{fmtUsd(row.livePrice)}</div>
                          <div
                            className={cn(
                              'text-[10px]',
                              row.changePct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                            )}
                          >
                            {row.changePct >= 0 ? '+' : ''}
                            {row.changePct.toFixed(2)}%
                          </div>
                        </td>
                        <td className="py-2.5 pr-3 text-right font-mono font-semibold text-white">
                          {fmtUsd(row.marketValue)}
                        </td>
                        <td
                          className={cn(
                            'py-2.5 pr-3 text-right font-mono',
                            row.dayPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                          )}
                        >
                          {fmtUsd(row.dayPnl, true)}
                        </td>
                        <td
                          className={cn(
                            'py-2.5 pr-3 text-right font-mono',
                            row.totalPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                          )}
                        >
                          <div>{fmtUsd(row.totalPnl, true)}</div>
                          <div className="text-[10px]">
                            {row.totalPnlPct >= 0 ? '+' : ''}
                            {row.totalPnlPct.toFixed(2)}%
                          </div>
                        </td>
                        <td className="py-2.5 pr-3 text-right font-mono text-slate-300">
                          {weightPct.toFixed(1)}%
                        </td>
                        <td className="py-2.5 text-right whitespace-nowrap space-x-1">
                          {isEditing ? (
                            <>
                              <button
                                onClick={() => saveEdit(row.id)}
                                className="p-1 text-emerald-400 hover:text-emerald-300"
                                title="Сохранить"
                              >
                                <Check className="h-3.5 w-3.5 inline" />
                              </button>
                              <button
                                onClick={() => setEditingId(null)}
                                className="p-1 text-slate-400 hover:text-white"
                                title="Отмена"
                              >
                                <X className="h-3.5 w-3.5 inline" />
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                onClick={() => startEdit(row)}
                                className="p-1 text-slate-400 hover:text-sky-400"
                                title="Редактировать"
                              >
                                <Pencil className="h-3.5 w-3.5 inline" />
                              </button>
                              <button
                                onClick={() => deletePosition(row.id)}
                                className="p-1 text-slate-500 hover:text-rose-400"
                                title="Удалить"
                              >
                                <Trash2 className="h-3.5 w-3.5 inline" />
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Concentration Pie Charts: By Ticker & By Sector */}
      {enriched.length > 0 && (
        <div className="grid lg:grid-cols-2 gap-6">
          <Card className="bg-slate-900/80 border-slate-800">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <PieIcon className="h-4 w-4 text-emerald-400" />
                Концентрация по тикерам
              </CardTitle>
            </CardHeader>
            <CardContent className="grid sm:grid-cols-2 gap-4 items-center">
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={tickerAllocation}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={2}
                    >
                      {tickerAllocation.map((entry, idx) => (
                        <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px' }}
                      formatter={(value: number) => fmtUsd(value)}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1.5 text-xs max-h-56 overflow-y-auto pr-1">
                {tickerAllocation.map((item, idx) => (
                  <div key={item.name} className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                      />
                      <span className="font-mono font-semibold text-slate-200 truncate">{item.name}</span>
                    </div>
                    <span className="font-mono text-slate-400 shrink-0">{item.pct.toFixed(1)}%</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-900/80 border-slate-800">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <PieIcon className="h-4 w-4 text-sky-400" />
                Концентрация по секторам
              </CardTitle>
            </CardHeader>
            <CardContent className="grid sm:grid-cols-2 gap-4 items-center">
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={sectorAllocation}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={2}
                    >
                      {sectorAllocation.map((entry, idx) => (
                        <Cell key={entry.name} fill={CHART_COLORS[(idx + 3) % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px' }}
                      formatter={(value: number) => fmtUsd(value)}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1.5 text-xs max-h-56 overflow-y-auto pr-1">
                {sectorAllocation.map((item, idx) => (
                  <div key={item.name} className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: CHART_COLORS[(idx + 3) % CHART_COLORS.length] }}
                      />
                      <span className="text-slate-200 truncate">{item.name}</span>
                    </div>
                    <span className="font-mono text-slate-400 shrink-0">{item.pct.toFixed(1)}%</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
