'use client';

import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { PieChart, Sliders, TrendingUp, AlertTriangle, Shield, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useLiveSession } from '@/components/session/session-context';
import {
  portfolioValueSeries,
  maxDrawdown,
  cagr,
  annualizedVolatility,
  dailyReturns,
  yearsBetween,
} from '@/lib/calculations';
import type { AssetWeight } from '@/lib/calculations';
import { MOCK_HISTORICAL, getHistoricalDataRange } from '@/lib/mock-historical';

// ============================================================
// Config
// ============================================================

interface AssetOption {
  symbol: string;
  label: string;
  category: 'equity' | 'bonds' | 'gold' | 'cash' | 'income';
  color: string;
  expectedReturn: number;  // annualized
  expectedVol: number;     // annualized
}

const ASSET_OPTIONS: AssetOption[] = [
  { symbol: 'SPY', label: 'S&P 500 (SPY)', category: 'equity', color: '#10b981', expectedReturn: 0.10, expectedVol: 0.16 },
  { symbol: 'QQQ', label: 'NASDAQ 100 (QQQ)', category: 'equity', color: '#14b8a6', expectedReturn: 0.13, expectedVol: 0.21 },
  { symbol: 'VTI', label: 'Total Market (VTI)', category: 'equity', color: '#22c55e', expectedReturn: 0.10, expectedVol: 0.16 },
  { symbol: 'AAPL', label: 'Apple (AAPL)', category: 'equity', color: '#6366f1', expectedReturn: 0.15, expectedVol: 0.28 },
  { symbol: 'NVDA', label: 'NVIDIA (NVDA)', category: 'equity', color: '#8b5cf6', expectedReturn: 0.25, expectedVol: 0.50 },
  { symbol: 'TLT', label: 'Облигации 20+ лет (TLT)', category: 'bonds', color: '#3b82f6', expectedReturn: 0.03, expectedVol: 0.14 },
  { symbol: 'IEF', label: 'Облигации 7-10 лет (IEF)', category: 'bonds', color: '#60a5fa', expectedReturn: 0.025, expectedVol: 0.07 },
  { symbol: 'SHY', label: 'Короткие бонды (SHY)', category: 'bonds', color: '#93c5fd', expectedReturn: 0.02, expectedVol: 0.02 },
  { symbol: 'GLD', label: 'Золото (GLD)', category: 'gold', color: '#f59e0b', expectedReturn: 0.07, expectedVol: 0.15 },
  { symbol: 'JEPI', label: 'JEPI (доходный)', category: 'income', color: '#f97316', expectedReturn: 0.06, expectedVol: 0.10 },
];

const CATEGORY_LABELS: Record<string, string> = {
  equity: 'Акции',
  bonds: 'Облигации',
  gold: 'Золото',
  cash: 'Кэш',
  income: 'Доходные ETF',
};

const PRESETS: { name: string; icon: React.ReactNode; weights: Record<string, number> }[] = [
  {
    name: 'Консервативный',
    icon: <Shield className="h-4 w-4" />,
    weights: { SPY: 20, TLT: 15, IEF: 20, SHY: 20, GLD: 15, JEPI: 10 },
  },
  {
    name: 'Сбалансированный',
    icon: <Sliders className="h-4 w-4" />,
    weights: { SPY: 30, QQQ: 15, TLT: 15, IEF: 10, GLD: 10, SHY: 10, JEPI: 10 },
  },
  {
    name: 'Агрессивный',
    icon: <Zap className="h-4 w-4" />,
    weights: { SPY: 25, QQQ: 25, NVDA: 15, AAPL: 10, TLT: 10, GLD: 10, IEF: 5 },
  },
];

// ============================================================
// Component
// ============================================================

export default function PortfolioConstructorWidget() {
  const { emitWidgetState } = useLiveSession();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [weights, setWeights] = useState<Record<string, number>>(() => {
    // Start with balanced preset
    return { ...PRESETS[1].weights };
  });

  const totalWeight = Object.values(weights).reduce((a, b) => a + b, 0);

  // Sync state to live session with debounce
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      const activeWeights = Object.fromEntries(
        Object.entries(weights).filter(([_, w]) => w > 0)
      );
      emitWidgetState('portfolio-constructor', {
        weights: activeWeights,
        totalWeight,
      });
    }, 500);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [weights, totalWeight, emitWidgetState]);

  const setWeight = useCallback((symbol: string, value: number) => {
    setWeights(prev => ({
      ...prev,
      [symbol]: Math.max(0, Math.min(100, value)),
    }));
  }, []);

  const applyPreset = useCallback((preset: typeof PRESETS[0]) => {
    const newWeights: Record<string, number> = {};
    ASSET_OPTIONS.forEach(a => { newWeights[a.symbol] = 0; });
    Object.entries(preset.weights).forEach(([s, w]) => { newWeights[s] = w; });
    setWeights(newWeights);
  }, []);

  // Calculate expected portfolio metrics
  const metrics = useMemo(() => {
    if (totalWeight === 0) return null;

    const allocations: (AssetOption & { normalizedWeight: number })[] = [];
    for (const asset of ASSET_OPTIONS) {
      const w = weights[asset.symbol] || 0;
      if (w > 0) {
        allocations.push({ ...asset, normalizedWeight: w / totalWeight });
      }
    }

    const expectedReturn = allocations.reduce((sum, a) => sum + a.expectedReturn * a.normalizedWeight, 0);
    const expectedVol = allocations.reduce((sum, a) => sum + a.expectedVol * a.normalizedWeight, 0); // Simplified (ignores correlations)

    // Category breakdown
    const categories: Record<string, number> = {};
    for (const a of allocations) {
      categories[a.category] = (categories[a.category] || 0) + a.normalizedWeight * 100;
    }

    // Backtest using historical data
    const assetPrices = new Map<string, { date: string; close: number }[]>();
    const assetWeights: AssetWeight[] = [];
    for (const a of allocations) {
      const data = getHistoricalDataRange(a.symbol, '2020-01-02', '2026-06-30');
      if (data && data.length > 0) {
        assetPrices.set(a.symbol, data);
        assetWeights.push({ symbol: a.symbol, weight: a.normalizedWeight });
      }
    }

    let backtestValues: { date: string; value: number }[] = [];
    let backtestReturn = 0;
    let backtestCAGR = 0;
    let backtestMaxDD = 0;

    if (assetPrices.size > 0 && assetWeights.length > 0) {
      backtestValues = portfolioValueSeries(assetPrices, assetWeights, 10000);
      if (backtestValues.length > 1) {
        const start = backtestValues[0].value;
        const end = backtestValues[backtestValues.length - 1].value;
        backtestReturn = (end - start) / start;
        const years = yearsBetween(backtestValues[0].date, backtestValues[backtestValues.length - 1].date);
        backtestCAGR = cagr(start, end, years);
        backtestMaxDD = maxDrawdown(backtestValues);
      }
    }

    return {
      expectedReturn,
      expectedVol,
      categories,
      allocations,
      backtestValues,
      backtestReturn,
      backtestCAGR,
      backtestMaxDD,
    };
  }, [weights, totalWeight]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center gap-2">
        <PieChart className="h-5 w-5 text-emerald-400" />
        <h3 className="text-lg font-bold text-slate-100">Конструктор портфеля</h3>
      </div>

      {/* Presets */}
      <div className="flex gap-2">
        {PRESETS.map(p => (
          <button
            key={p.name}
            onClick={() => applyPreset(p)}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/50 px-3 py-1.5 text-xs text-slate-300 hover:border-emerald-500/50 transition-all"
          >
            {p.icon}
            {p.name}
          </button>
        ))}
      </div>

      {/* Sliders */}
      <div className="space-y-3 max-h-[320px] overflow-y-auto pr-2">
        {ASSET_OPTIONS.map(asset => {
          const w = weights[asset.symbol] || 0;
          return (
            <div key={asset.symbol} className="space-y-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: asset.color }} />
                  <span className="text-xs text-slate-300">{asset.label}</span>
                </div>
                <span className="text-xs text-slate-400 font-mono tabular-nums w-8 text-right">{w}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={w}
                onChange={e => setWeight(asset.symbol, Number(e.target.value))}
                className="w-full h-1.5 accent-emerald-500"
                style={{ accentColor: asset.color }}
              />
            </div>
          );
        })}
      </div>

      {/* Total weight indicator */}
      <div className={cn(
        'rounded-lg border p-2 text-center text-xs font-mono tabular-nums',
        totalWeight === 100
          ? 'border-emerald-500/30 bg-emerald-500/5 text-emerald-400'
          : totalWeight > 100
            ? 'border-rose-500/30 bg-rose-500/5 text-rose-400'
            : 'border-amber-500/30 bg-amber-500/5 text-amber-400',
      )}>
        Сумма долей: {totalWeight}%
        {totalWeight !== 100 && ` (${totalWeight < 100 ? 'недобор' : 'перебор'})`}
        {totalWeight === 100 && ' ✓'}
      </div>

      {/* Results */}
      {metrics && totalWeight > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="space-y-4"
        >
          {/* Donut chart (CSS-based) */}
          <div className="flex items-center gap-6">
            <div className="relative w-28 h-28 flex-shrink-0">
              <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                {(() => {
                  let offset = 0;
                  return metrics.allocations.map(a => {
                    const pct = a.normalizedWeight * 100;
                    const dash = `${pct} ${100 - pct}`;
                    const el = (
                      <circle
                        key={a.symbol}
                        cx="18" cy="18" r="14"
                        fill="none"
                        stroke={a.color}
                        strokeWidth="4"
                        strokeDasharray={dash}
                        strokeDashoffset={-offset}
                        className="transition-all duration-300"
                      />
                    );
                    offset += pct;
                    return el;
                  });
                })()}
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-xs text-slate-400 font-mono">{metrics.allocations.length} актив{metrics.allocations.length > 4 ? 'ов' : 'а'}</span>
              </div>
            </div>

            {/* Category breakdown */}
            <div className="space-y-1.5 flex-1">
              {Object.entries(metrics.categories).map(([cat, pct]) => (
                <div key={cat} className="flex justify-between text-xs">
                  <span className="text-slate-400">{CATEGORY_LABELS[cat] || cat}</span>
                  <span className="text-slate-300 font-mono tabular-nums">{pct.toFixed(0)}%</span>
                </div>
              ))}
            </div>
          </div>

          {/* Metrics cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="rounded-lg bg-slate-800/30 border border-slate-700/50 p-2.5 text-center">
              <p className="text-xs text-slate-500">Ож. доходность</p>
              <p className="text-sm font-bold text-emerald-400 font-mono tabular-nums">
                {(metrics.expectedReturn * 100).toFixed(1)}%
              </p>
            </div>
            <div className="rounded-lg bg-slate-800/30 border border-slate-700/50 p-2.5 text-center">
              <p className="text-xs text-slate-500">Ож. волатильность</p>
              <p className="text-sm font-bold text-amber-400 font-mono tabular-nums">
                {(metrics.expectedVol * 100).toFixed(1)}%
              </p>
            </div>
            <div className="rounded-lg bg-slate-800/30 border border-slate-700/50 p-2.5 text-center">
              <p className="text-xs text-slate-500">Бэктест CAGR</p>
              <p className={cn(
                'text-sm font-bold font-mono tabular-nums',
                metrics.backtestCAGR >= 0 ? 'text-emerald-400' : 'text-rose-400',
              )}>
                {(metrics.backtestCAGR * 100).toFixed(1)}%
              </p>
            </div>
            <div className="rounded-lg bg-slate-800/30 border border-slate-700/50 p-2.5 text-center">
              <p className="text-xs text-slate-500">Max Drawdown</p>
              <p className="text-sm font-bold text-rose-400 font-mono tabular-nums">
                {(metrics.backtestMaxDD * 100).toFixed(1)}%
              </p>
            </div>
          </div>

          {/* Backtest chart */}
          {metrics.backtestValues.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-slate-300 mb-2">
                Бэктест 2020–2026 (\$10,000)
              </h4>
              <div className="h-28 flex items-end gap-px px-1 rounded-lg bg-slate-900/50 p-2">
                {metrics.backtestValues
                  .filter((_, i) => i % Math.max(1, Math.floor(metrics.backtestValues.length / 120)) === 0)
                  .map((point, i) => {
                    const vals = metrics.backtestValues;
                    const minV = Math.min(...vals.map(v => v.value));
                    const maxV = Math.max(...vals.map(v => v.value));
                    const range = maxV - minV || 1;
                    const h = ((point.value - minV) / range) * 100;
                    return (
                      <div
                        key={i}
                        className={cn(
                          'flex-1 min-w-[1px] rounded-t-sm',
                          point.value >= 10000 ? 'bg-emerald-500/60' : 'bg-rose-500/60',
                        )}
                        style={{ height: `${h}%` }}
                        title={`${point.date}: $${point.value.toFixed(0)}`}
                      />
                    );
                  })}
              </div>
              <div className="flex justify-between text-xs text-slate-600 mt-1">
                <span>янв 2020</span>
                <span>итого: {metrics.backtestReturn >= 0 ? '+' : ''}{(metrics.backtestReturn * 100).toFixed(1)}%</span>
                <span>июн 2026</span>
              </div>
            </div>
          )}

          <p className="text-xs text-slate-600 italic">
            Упрощённая модель. Ожидаемая доходность и волатильность — исторические оценки. Не является рекомендацией.
          </p>
        </motion.div>
      )}
    </div>
  );
}
