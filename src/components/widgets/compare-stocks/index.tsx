'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, TrendingUp, TrendingDown, Plus, X, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

// ============================================================
// Compare Stocks Widget — Module 2
// Shows fundamentals comparison table with live/cached data
// ============================================================

interface StockData {
  symbol: string;
  name: string;
  price: number;
  changePct: number;
  pe: number | null;
  peg: number | null;
  grossMargin: number | null;
  operatingMargin: number | null;
  debtEbitda: number | null;
  dividendYield: number | null;
  marketCap: number | null;
  sector: string | null;
  revenueHistory: { year: number; revenue: number }[];
}

const STOCK_GROUPS = [
  { label: 'Рост', symbols: ['AAPL', 'NVDA', 'AMZN'] },
  { label: 'Стоимость', symbols: ['BRK-B', 'F'] },
  { label: 'Дивидендные', symbols: ['JNJ', 'KO'] },
  { label: 'ETF', symbols: ['SPY', 'QQQ', 'VTI'] },
];

const ALL_SYMBOLS = STOCK_GROUPS.flatMap(g => g.symbols);

function formatMarketCap(val: number | null): string {
  if (!val) return '—';
  if (val >= 1e12) return `$${(val / 1e12).toFixed(1)}T`;
  if (val >= 1e9) return `$${(val / 1e9).toFixed(0)}B`;
  if (val >= 1e6) return `$${(val / 1e6).toFixed(0)}M`;
  return `$${val.toLocaleString()}`;
}

function formatPct(val: number | null): string {
  if (val === null || val === undefined) return '—';
  return `${(val * 100).toFixed(1)}%`;
}

function formatNumber(val: number | null, decimals = 1): string {
  if (val === null || val === undefined) return '—';
  return val.toFixed(decimals);
}

function revenueGrowth(history: { year: number; revenue: number }[]): string {
  if (history.length < 2) return '—';
  const sorted = [...history].sort((a, b) => a.year - b.year);
  const first = sorted[0].revenue;
  const last = sorted[sorted.length - 1].revenue;
  if (first <= 0) return '—';
  const pct = ((last - first) / first) * 100;
  return `${pct >= 0 ? '+' : ''}${pct.toFixed(0)}%`;
}

export default function CompareStocksWidget() {
  const [selectedSymbols, setSelectedSymbols] = useState<string[]>(['AAPL', 'NVDA', 'JNJ']);
  const [data, setData] = useState<Record<string, StockData>>({});
  const [loading, setLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [dataSource, setDataSource] = useState<string>('Yahoo Finance (Live)');

  const fetchData = (force = false) => {
    if (selectedSymbols.length === 0) return;
    setLoading(true);

    const refreshParam = force ? '&refresh=true' : '';
    fetch(`/api/market?symbols=${selectedSymbols.join(',')}${refreshParam}`)
      .then(res => res.json())
      .then(result => {
        const merged: Record<string, StockData> = {};
        for (const symbol of selectedSymbols) {
          const q = result.quotes?.[symbol] || {};
          const f = result.fundamentals?.[symbol] || {};
          merged[symbol] = {
            symbol,
            name: f.name || q.name || symbol,
            price: q.price || 0,
            changePct: q.changePct || 0,
            pe: f.pe ?? null,
            peg: f.peg ?? null,
            grossMargin: f.grossMargin ?? null,
            operatingMargin: f.operatingMargin ?? null,
            debtEbitda: f.debtEbitda ?? null,
            dividendYield: f.dividendYield ?? null,
            marketCap: f.marketCap ?? null,
            sector: f.sector ?? null,
            revenueHistory: f.revenueHistory || [],
          };
        }
        setData(merged);
        setLastUpdated(result.lastUpdated);
        if (result.source) setDataSource(result.source);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  // Fetch data on symbol change
  useEffect(() => {
    fetchData(false);
  }, [selectedSymbols]);

  const toggleSymbol = (symbol: string) => {
    setSelectedSymbols(prev =>
      prev.includes(symbol)
        ? prev.filter(s => s !== symbol)
        : prev.length < 5
          ? [...prev, symbol]
          : prev
    );
  };

  const stocks = selectedSymbols.map(s => data[s]).filter(Boolean);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center gap-2">
        <BarChart3 className="h-5 w-5 text-emerald-400" />
        <h3 className="text-lg font-bold text-slate-100">Сравни бумаги</h3>
      </div>

      {/* Symbol selector */}
      <div className="space-y-2">
        <p className="text-xs text-slate-500">Выберите 2–5 бумаг для сравнения:</p>
        <div className="flex flex-wrap gap-1.5">
          {STOCK_GROUPS.map(group => (
            <React.Fragment key={group.label}>
              {group.symbols.map(symbol => (
                <button
                  key={symbol}
                  onClick={() => toggleSymbol(symbol)}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-xs transition-all border',
                    selectedSymbols.includes(symbol)
                      ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300'
                      : 'border-slate-700 bg-slate-800/50 text-slate-400 hover:border-slate-600',
                  )}
                >
                  {symbol}
                </button>
              ))}
              <div className="w-px h-5 bg-slate-800 self-center mx-0.5" />
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Comparison table */}
      {stocks.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="space-y-3"
        >
          <div className="overflow-x-auto rounded-lg border border-slate-800">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/50">
                  <th className="text-left p-2.5 text-slate-500 font-medium sticky left-0 bg-slate-900/90 z-10">Метрика</th>
                  {stocks.map(s => (
                    <th key={s.symbol} className="text-center p-2.5 text-slate-300 font-medium min-w-[90px]">
                      <div>{s.symbol}</div>
                      <div className="text-slate-600 font-normal truncate max-w-[100px]">{s.name}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {/* Price */}
                <tr className="border-b border-slate-800/50">
                  <td className="p-2.5 text-slate-400 sticky left-0 bg-slate-950/90">Цена</td>
                  {stocks.map(s => (
                    <td key={s.symbol} className="p-2.5 text-center text-slate-300 font-mono tabular-nums">
                      ${s.price.toFixed(2)}
                    </td>
                  ))}
                </tr>
                {/* Change */}
                <tr className="border-b border-slate-800/50">
                  <td className="p-2.5 text-slate-400 sticky left-0 bg-slate-950/90">Изменение</td>
                  {stocks.map(s => (
                    <td key={s.symbol} className={cn(
                      'p-2.5 text-center font-mono tabular-nums',
                      s.changePct >= 0 ? 'text-emerald-400' : 'text-rose-400',
                    )}>
                      {s.changePct >= 0 ? '+' : ''}{s.changePct.toFixed(2)}%
                    </td>
                  ))}
                </tr>
                {/* P/E */}
                <tr className="border-b border-slate-800/50">
                  <td className="p-2.5 text-slate-400 sticky left-0 bg-slate-950/90">P/E</td>
                  {stocks.map(s => (
                    <td key={s.symbol} className="p-2.5 text-center text-slate-300 font-mono tabular-nums">
                      {formatNumber(s.pe)}
                    </td>
                  ))}
                </tr>
                {/* PEG */}
                <tr className="border-b border-slate-800/50">
                  <td className="p-2.5 text-slate-400 sticky left-0 bg-slate-950/90">PEG</td>
                  {stocks.map(s => (
                    <td key={s.symbol} className={cn(
                      'p-2.5 text-center font-mono tabular-nums',
                      s.peg !== null && s.peg < 1 ? 'text-emerald-400' :
                      s.peg !== null && s.peg > 2 ? 'text-amber-400' : 'text-slate-300',
                    )}>
                      {formatNumber(s.peg)}
                    </td>
                  ))}
                </tr>
                {/* Gross Margin */}
                <tr className="border-b border-slate-800/50">
                  <td className="p-2.5 text-slate-400 sticky left-0 bg-slate-950/90">Вал. маржа</td>
                  {stocks.map(s => (
                    <td key={s.symbol} className="p-2.5 text-center text-slate-300 font-mono tabular-nums">
                      {formatPct(s.grossMargin)}
                    </td>
                  ))}
                </tr>
                {/* Operating Margin */}
                <tr className="border-b border-slate-800/50">
                  <td className="p-2.5 text-slate-400 sticky left-0 bg-slate-950/90">Опер. маржа</td>
                  {stocks.map(s => (
                    <td key={s.symbol} className="p-2.5 text-center text-slate-300 font-mono tabular-nums">
                      {formatPct(s.operatingMargin)}
                    </td>
                  ))}
                </tr>
                {/* Debt/EBITDA */}
                <tr className="border-b border-slate-800/50">
                  <td className="p-2.5 text-slate-400 sticky left-0 bg-slate-950/90">Debt/EBITDA</td>
                  {stocks.map(s => (
                    <td key={s.symbol} className={cn(
                      'p-2.5 text-center font-mono tabular-nums',
                      s.debtEbitda !== null && s.debtEbitda > 4 ? 'text-rose-400' :
                      s.debtEbitda !== null && s.debtEbitda > 2 ? 'text-amber-400' : 'text-slate-300',
                    )}>
                      {formatNumber(s.debtEbitda)}
                    </td>
                  ))}
                </tr>
                {/* Dividend Yield */}
                <tr className="border-b border-slate-800/50">
                  <td className="p-2.5 text-slate-400 sticky left-0 bg-slate-950/90">Дивиденды</td>
                  {stocks.map(s => (
                    <td key={s.symbol} className="p-2.5 text-center text-slate-300 font-mono tabular-nums">
                      {s.dividendYield ? formatPct(s.dividendYield) : '—'}
                    </td>
                  ))}
                </tr>
                {/* Market Cap */}
                <tr className="border-b border-slate-800/50">
                  <td className="p-2.5 text-slate-400 sticky left-0 bg-slate-950/90">Капитализация</td>
                  {stocks.map(s => (
                    <td key={s.symbol} className="p-2.5 text-center text-slate-300 font-mono tabular-nums">
                      {formatMarketCap(s.marketCap)}
                    </td>
                  ))}
                </tr>
                {/* Revenue Growth */}
                <tr>
                  <td className="p-2.5 text-slate-400 sticky left-0 bg-slate-950/90">Рост выручки</td>
                  {stocks.map(s => {
                    const growth = revenueGrowth(s.revenueHistory);
                    return (
                      <td key={s.symbol} className={cn(
                        'p-2.5 text-center font-mono tabular-nums',
                        growth.startsWith('+') ? 'text-emerald-400' :
                        growth.startsWith('-') ? 'text-rose-400' : 'text-slate-300',
                      )}>
                        {growth}
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>

          {/* Revenue mini-charts */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {stocks.filter(s => s.revenueHistory.length > 1).map(s => {
              const sorted = [...s.revenueHistory].sort((a, b) => a.year - b.year);
              const maxRev = Math.max(...sorted.map(r => r.revenue));
              return (
                <div key={s.symbol} className="rounded-lg bg-slate-800/30 border border-slate-700/50 p-2.5">
                  <p className="text-xs text-slate-400 mb-1.5">{s.symbol} — выручка</p>
                  <div className="h-10 flex items-end gap-1">
                    {sorted.map((r, i) => (
                      <div key={r.year} className="flex-1 flex flex-col items-center gap-0.5">
                        <div
                          className="w-full rounded-t-sm bg-emerald-500/50"
                          style={{ height: `${(r.revenue / maxRev) * 100}%` }}
                        />
                        <span className="text-[9px] text-slate-600">{String(r.year).slice(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/60 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Источник: <strong className="text-slate-300 font-normal">{dataSource}</strong></span>
              {lastUpdated && (
                <span>• Обновлено: {new Date(lastUpdated).toLocaleTimeString('ru-RU')}</span>
              )}
            </div>
            <button
              onClick={() => fetchData(true)}
              disabled={loading}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors disabled:opacity-50"
            >
              <RefreshCw className={cn('h-3 w-3', loading && 'animate-spin')} />
              <span>{loading ? 'Обновление...' : 'Обновить котировки'}</span>
            </button>
          </div>

          <p className="text-xs text-slate-600 italic">
            Образовательный материал. Не является индивидуальной инвестиционной рекомендацией.
          </p>
        </motion.div>
      )}
    </div>
  );
}
