'use client';

import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { RefreshCw, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { portfolioValueSeries } from '@/lib/calculations/portfolio';
import { getHistoricalDataRange } from '@/lib/mock-historical';

// ============================================================
// Drift & Rebalancer Widget — Module 9
// Shows how portfolio drifts over time and the effect of rebalancing
// ============================================================

interface Allocation {
  symbol: string;
  label: string;
  targetPct: number; // 0-100
  color: string;
}

const DEFAULT_ALLOCATIONS: Allocation[] = [
  { symbol: 'SPY', label: 'Акции (SPY)', targetPct: 60, color: '#10b981' },
  { symbol: 'TLT', label: 'Облигации (TLT)', targetPct: 25, color: '#3b82f6' },
  { symbol: 'GLD', label: 'Золото (GLD)', targetPct: 10, color: '#f59e0b' },
  { symbol: 'SHY', label: 'Кэш (SHY)', targetPct: 5, color: '#94a3b8' },
];

const PERIOD = { start: '2020-01-02', end: '2023-12-31' };

export default function DriftRebalancerWidget() {
  const [rebalanced, setRebalanced] = useState(false);
  const [rebalanceFreq, setRebalanceFreq] = useState<'none' | 'quarterly' | 'annual'>('none');

  // Compute portfolio with and without rebalancing
  const results = useMemo(() => {
    const assetData: Record<string, { date: string; close: number }[]> = {};
    for (const a of DEFAULT_ALLOCATIONS) {
      const data = getHistoricalDataRange(a.symbol, PERIOD.start, PERIOD.end);
      if (data) assetData[a.symbol] = data;
    }

    if (Object.keys(assetData).length === 0) return null;

    // Find common dates
    const refDates = assetData[DEFAULT_ALLOCATIONS[0].symbol]?.map(d => d.date) ?? [];
    const totalDays = refDates.length;

    // === No rebalancing (buy & hold) ===
    // Track per-asset values
    const initialValue = 10000;
    const initialShares: Record<string, number> = {};
    for (const a of DEFAULT_ALLOCATIONS) {
      const firstPrice = assetData[a.symbol]?.[0]?.close ?? 100;
      initialShares[a.symbol] = (initialValue * a.targetPct / 100) / firstPrice;
    }

    const driftSeries: { date: string; total: number; allocations: Record<string, number> }[] = [];
    for (let i = 0; i < totalDays; i++) {
      const values: Record<string, number> = {};
      let total = 0;
      for (const a of DEFAULT_ALLOCATIONS) {
        const price = assetData[a.symbol]?.[i]?.close ?? 100;
        values[a.symbol] = initialShares[a.symbol] * price;
        total += values[a.symbol];
      }
      const allocations: Record<string, number> = {};
      for (const a of DEFAULT_ALLOCATIONS) {
        allocations[a.symbol] = total > 0 ? (values[a.symbol] / total) * 100 : a.targetPct;
      }
      driftSeries.push({ date: refDates[i], total, allocations });
    }

    // === With rebalancing ===
    const rebalancedShares: Record<string, number> = { ...initialShares };
    const rebalSeries: { date: string; total: number; allocations: Record<string, number> }[] = [];

    for (let i = 0; i < totalDays; i++) {
      // Calculate current values
      const values: Record<string, number> = {};
      let total = 0;
      for (const a of DEFAULT_ALLOCATIONS) {
        const price = assetData[a.symbol]?.[i]?.close ?? 100;
        values[a.symbol] = rebalancedShares[a.symbol] * price;
        total += values[a.symbol];
      }

      // Check if rebalance needed
      const month = refDates[i].substring(0, 7);
      const prevMonth = i > 0 ? refDates[i - 1].substring(0, 7) : '';
      const isNewMonth = month !== prevMonth;
      const monthNum = parseInt(refDates[i].substring(5, 7));
      const shouldRebalance = isNewMonth && (
        rebalanceFreq === 'quarterly' && [1, 4, 7, 10].includes(monthNum) ||
        rebalanceFreq === 'annual' && monthNum === 1
      );

      if (shouldRebalance && total > 0) {
        for (const a of DEFAULT_ALLOCATIONS) {
          const price = assetData[a.symbol]?.[i]?.close ?? 100;
          rebalancedShares[a.symbol] = (total * a.targetPct / 100) / price;
          values[a.symbol] = total * a.targetPct / 100;
        }
      }

      const allocations: Record<string, number> = {};
      for (const a of DEFAULT_ALLOCATIONS) {
        allocations[a.symbol] = total > 0 ? (values[a.symbol] / total) * 100 : a.targetPct;
      }
      rebalSeries.push({ date: refDates[i], total, allocations });
    }

    // Final drift amounts
    const finalDrift = driftSeries[driftSeries.length - 1];
    const finalRebal = rebalSeries[rebalSeries.length - 1];

    return {
      driftSeries,
      rebalSeries,
      finalDrift,
      finalRebal,
      initialValue,
    };
  }, [rebalanceFreq]);

  if (!results) return <div className="text-slate-500 text-sm">Нет данных</div>;

  const { driftSeries, rebalSeries, finalDrift, finalRebal, initialValue } = results;
  const showRebalanced = rebalanceFreq !== 'none';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center gap-2">
        <RefreshCw className="h-5 w-5 text-emerald-400" />
        <h3 className="text-lg font-bold text-slate-100">Дрейф и ребалансировка</h3>
      </div>

      <p className="text-sm text-slate-400">
        Портфель 60/25/10/5 за 4 года (2020–2023). Смотрите, как доли «дрейфуют» без ребалансировки.
      </p>

      {/* Rebalance frequency */}
      <div className="flex gap-2">
        {(['none', 'quarterly', 'annual'] as const).map(freq => (
          <button
            key={freq}
            onClick={() => setRebalanceFreq(freq)}
            className={cn(
              'rounded-lg border px-3 py-1.5 text-xs transition-all',
              rebalanceFreq === freq
                ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300'
                : 'border-slate-700 bg-slate-800/50 text-slate-400 hover:border-slate-600',
            )}
          >
            {freq === 'none' ? 'Без ребалансировки' :
             freq === 'quarterly' ? 'Раз в квартал' : 'Раз в год'}
          </button>
        ))}
      </div>

      {/* Drift visualization (stacked area approximation) */}
      <div>
        <h4 className="text-sm font-semibold text-slate-300 mb-2">
          {showRebalanced ? 'С ребалансировкой' : 'Без ребалансировки'} — доли по месяцам
        </h4>
        <div className="h-24 flex gap-px rounded-lg overflow-hidden bg-slate-900/50">
          {(showRebalanced ? rebalSeries : driftSeries)
            .filter((_, i) => i % Math.max(1, Math.floor(driftSeries.length / 80)) === 0)
            .map((point, i) => (
              <div key={i} className="flex-1 flex flex-col">
                {DEFAULT_ALLOCATIONS.map(a => (
                  <div
                    key={a.symbol}
                    style={{
                      height: `${point.allocations[a.symbol]}%`,
                      backgroundColor: a.color,
                      opacity: 0.7,
                    }}
                  />
                ))}
              </div>
            ))}
        </div>
        {/* Legend */}
        <div className="flex items-center gap-3 mt-1.5 justify-center">
          {DEFAULT_ALLOCATIONS.map(a => (
            <div key={a.symbol} className="flex items-center gap-1">
              <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: a.color }} />
              <span className="text-xs text-slate-500">{a.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Comparison */}
      <div className="grid grid-cols-2 gap-3">
        {/* Without rebalancing */}
        <div className={cn(
          'rounded-xl border p-4',
          !showRebalanced ? 'border-amber-500/30 bg-amber-500/5' : 'border-slate-700 bg-slate-800/30',
        )}>
          <p className="text-xs text-slate-500 mb-2">Без ребалансировки</p>
          <p className="text-lg font-bold text-slate-200 font-mono tabular-nums mb-2">
            ${finalDrift.total.toFixed(0)}
          </p>
          <div className="space-y-1">
            {DEFAULT_ALLOCATIONS.map(a => {
              const actual = finalDrift.allocations[a.symbol];
              const diff = actual - a.targetPct;
              return (
                <div key={a.symbol} className="flex justify-between text-xs">
                  <span className="text-slate-400">{a.symbol}</span>
                  <span className={cn(
                    'font-mono tabular-nums',
                    Math.abs(diff) > 5 ? 'text-amber-400' : 'text-slate-300',
                  )}>
                    {actual.toFixed(0)}%
                    <span className="text-slate-600 ml-1">(цель {a.targetPct}%)</span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* With rebalancing */}
        <div className={cn(
          'rounded-xl border p-4',
          showRebalanced ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-slate-700 bg-slate-800/30',
        )}>
          <p className="text-xs text-slate-500 mb-2">
            {showRebalanced ? (rebalanceFreq === 'quarterly' ? 'Квартальная' : 'Годовая') : 'Выберите'} ребалансировка
          </p>
          <p className="text-lg font-bold text-slate-200 font-mono tabular-nums mb-2">
            {showRebalanced ? `$${finalRebal.total.toFixed(0)}` : '—'}
          </p>
          {showRebalanced && (
            <div className="space-y-1">
              {DEFAULT_ALLOCATIONS.map(a => {
                const actual = finalRebal.allocations[a.symbol];
                return (
                  <div key={a.symbol} className="flex justify-between text-xs">
                    <span className="text-slate-400">{a.symbol}</span>
                    <span className="text-emerald-300 font-mono tabular-nums">
                      {actual.toFixed(0)}%
                      <span className="text-slate-600 ml-1">(цель {a.targetPct}%)</span>
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {showRebalanced && (
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3">
          <p className="text-xs text-slate-400">
            <span className="text-emerald-400 font-medium">Вывод:</span>{' '}
            {finalRebal.total > finalDrift.total
              ? `Ребалансировка дала +$${(finalRebal.total - finalDrift.total).toFixed(0)} за счёт систематической покупки «дешёвого» и продажи «дорогого».`
              : `В этом периоде buy & hold дал чуть больше ($${(finalDrift.total - finalRebal.total).toFixed(0)}), но ребалансировка удерживала риск на целевом уровне.`}
          </p>
        </div>
      )}

      <p className="text-xs text-slate-600 italic">
        Образовательный материал. Упрощённая модель. Не является рекомендацией.
      </p>
    </div>
  );
}
