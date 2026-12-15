'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, TrendingUp, TrendingDown, DollarSign } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useLiveSession } from '@/components/session/session-context';
import { useMirroredWidgetState } from '@/components/session/mirror-context';
import { compareDCAvsLumpSum, dcaValueCurve } from '@/lib/calculations/dca';
import { getHistoricalDataRange } from '@/lib/mock-historical';

// ============================================================
// Config
// ============================================================

const SCENARIOS = [
  {
    id: 'covid-recovery',
    name: 'COVID + восстановление',
    description: 'Инвестируем с начала 2020 — через обвал и рост',
    symbol: 'SPY',
    startDate: '2020-01-02',
    endDate: '2021-12-31',
  },
  {
    id: 'bull-2023-2024',
    name: 'Бычий рынок 2023–2024',
    description: 'Уверенный рост — когда лучше разом?',
    symbol: 'SPY',
    startDate: '2023-01-02',
    endDate: '2024-12-31',
  },
  {
    id: 'tariff-2025',
    name: 'Тарифная просадка 2025',
    description: 'Инвестируем в неопределённости',
    symbol: 'SPY',
    startDate: '2025-01-02',
    endDate: '2026-03-31',
  },
  {
    id: 'tech-nvda',
    name: 'NVIDIA 2020–2024',
    description: 'Гипер-рост одной акции',
    symbol: 'NVDA',
    startDate: '2020-01-02',
    endDate: '2024-12-31',
  },
];

const DEFAULT_TOTAL = 12000;
const DEFAULT_MONTHLY = 1000;

// ============================================================
// Component
// ============================================================

export default function DCAvsLumpSumWidget() {
  const { emitWidgetState } = useLiveSession();
  const mirrored = useMirroredWidgetState('dca-vs-lump-sum');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [selectedScenario, setSelectedScenario] = useState(SCENARIOS[0]);
  const [totalAmount, setTotalAmount] = useState(DEFAULT_TOTAL);
  const [monthlyAmount, setMonthlyAmount] = useState(DEFAULT_MONTHLY);

  useEffect(() => {
    if (!mirrored) return;
    if (typeof mirrored.symbol === 'string' && typeof mirrored.scenario === 'string') {
      const found = SCENARIOS.find((s) => s.name === mirrored.scenario);
      if (found) setSelectedScenario(found);
    }
    if (typeof mirrored.totalAmount === 'number') setTotalAmount(mirrored.totalAmount);
    if (typeof mirrored.monthlyAmount === 'number') setMonthlyAmount(mirrored.monthlyAmount);
  }, [mirrored]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      emitWidgetState('dca-vs-lump-sum', {
        scenario: selectedScenario.name,
        symbol: selectedScenario.symbol,
        totalAmount,
        monthlyAmount,
      });
    }, 500);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [selectedScenario, totalAmount, monthlyAmount, emitWidgetState]);
  const [showResult, setShowResult] = useState(false);

  // Get price data
  const prices = useMemo(() => {
    return getHistoricalDataRange(selectedScenario.symbol, selectedScenario.startDate, selectedScenario.endDate) ?? [];
  }, [selectedScenario]);

  // Calculate DCA vs Lump Sum
  const result = useMemo(() => {
    if (prices.length < 2) return null;
    try {
      return compareDCAvsLumpSum({
        monthlyAmount,
        totalAmount,
        prices,
      });
    } catch {
      return null;
    }
  }, [prices, monthlyAmount, totalAmount]);

  // Value curve for chart
  const curve = useMemo(() => {
    if (prices.length < 2) return [];
    return dcaValueCurve(monthlyAmount, totalAmount, prices);
  }, [prices, monthlyAmount, totalAmount]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center gap-2">
        <BarChart3 className="h-5 w-5 text-emerald-400" />
        <h3 className="text-lg font-bold text-slate-100">DCA vs Разовая покупка</h3>
      </div>

      <p className="text-sm text-slate-400">
        Сравните: вложить всю сумму сразу или инвестировать по частям каждый месяц. Результат зависит от сценария рынка.
      </p>

      {/* Scenario selector */}
      <div className="space-y-2">
        <label className="text-xs text-slate-500 font-medium">Сценарий</label>
        <div className="grid grid-cols-2 gap-2">
          {SCENARIOS.map(s => (
            <button
              key={s.id}
              onClick={() => { setSelectedScenario(s); setShowResult(false); }}
              className={cn(
                'text-left rounded-lg border p-3 transition-all text-xs',
                selectedScenario.id === s.id
                  ? 'border-emerald-500/50 bg-emerald-500/10'
                  : 'border-slate-700 bg-slate-800/50 hover:border-slate-600',
              )}
            >
              <p className="font-medium text-slate-200">{s.name}</p>
              <p className="text-slate-500 mt-0.5">{s.description}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Amount inputs */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs text-slate-500 font-medium">Общая сумма ($)</label>
          <input
            type="number"
            value={totalAmount}
            onChange={e => { setTotalAmount(Number(e.target.value)); setShowResult(false); }}
            min={1000}
            step={1000}
            className="w-full bg-slate-800/50 border border-slate-700 rounded-lg p-2.5 text-sm text-slate-200 font-mono tabular-nums focus:outline-none focus:border-emerald-500/50"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs text-slate-500 font-medium">Ежемесячно ($)</label>
          <input
            type="number"
            value={monthlyAmount}
            onChange={e => { setMonthlyAmount(Number(e.target.value)); setShowResult(false); }}
            min={100}
            step={100}
            className="w-full bg-slate-800/50 border border-slate-700 rounded-lg p-2.5 text-sm text-slate-200 font-mono tabular-nums focus:outline-none focus:border-emerald-500/50"
          />
        </div>
      </div>

      {!showResult && (
        <Button onClick={() => setShowResult(true)} disabled={!result} className="w-full">
          Сравнить стратегии
        </Button>
      )}

      {/* Results */}
      {showResult && result && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          {/* Winner banner */}
          <div className={cn(
            'rounded-xl border p-4 text-center',
            result.winner === 'dca'
              ? 'border-blue-500/30 bg-blue-500/5'
              : result.winner === 'lump_sum'
                ? 'border-purple-500/30 bg-purple-500/5'
                : 'border-slate-700 bg-slate-800/30',
          )}>
            <p className="text-sm font-medium text-slate-200">
              {result.winner === 'dca' ? '🏆 DCA выиграл' :
               result.winner === 'lump_sum' ? '🏆 Разовая покупка выиграла' :
               '🤝 Ничья'}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Разница: <span className="font-mono tabular-nums">${Math.abs(result.difference).toLocaleString('en-US', { maximumFractionDigits: 0 })}</span>
            </p>
          </div>

          {/* Comparison cards */}
          <div className="grid grid-cols-2 gap-3">
            {/* DCA */}
            <div className={cn(
              'rounded-xl border p-4',
              result.winner === 'dca' ? 'border-blue-500/40 bg-blue-500/5' : 'border-slate-700 bg-slate-800/30',
            )}>
              <div className="flex items-center gap-1.5 mb-3">
                <DollarSign className="h-4 w-4 text-blue-400" />
                <span className="text-sm font-semibold text-blue-300">DCA</span>
              </div>
              <div className="space-y-2">
                <div>
                  <p className="text-xs text-slate-500">Итого</p>
                  <p className="text-lg font-bold text-slate-200 font-mono tabular-nums">
                    ${result.dca.finalValue.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Доходность</p>
                  <p className={cn(
                    'text-sm font-mono tabular-nums',
                    result.dca.totalReturn >= 0 ? 'text-emerald-400' : 'text-rose-400',
                  )}>
                    {result.dca.totalReturn >= 0 ? '+' : ''}{(result.dca.totalReturn * 100).toFixed(1)}%
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Средняя цена</p>
                  <p className="text-sm text-slate-300 font-mono tabular-nums">
                    ${result.dca.averageCostBasis.toFixed(2)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Вложено</p>
                  <p className="text-sm text-slate-300 font-mono tabular-nums">
                    ${result.dca.totalInvested.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                  </p>
                </div>
              </div>
            </div>

            {/* Lump Sum */}
            <div className={cn(
              'rounded-xl border p-4',
              result.winner === 'lump_sum' ? 'border-purple-500/40 bg-purple-500/5' : 'border-slate-700 bg-slate-800/30',
            )}>
              <div className="flex items-center gap-1.5 mb-3">
                <TrendingUp className="h-4 w-4 text-purple-400" />
                <span className="text-sm font-semibold text-purple-300">Разом</span>
              </div>
              <div className="space-y-2">
                <div>
                  <p className="text-xs text-slate-500">Итого</p>
                  <p className="text-lg font-bold text-slate-200 font-mono tabular-nums">
                    ${result.lumpSum.finalValue.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Доходность</p>
                  <p className={cn(
                    'text-sm font-mono tabular-nums',
                    result.lumpSum.totalReturn >= 0 ? 'text-emerald-400' : 'text-rose-400',
                  )}>
                    {result.lumpSum.totalReturn >= 0 ? '+' : ''}{(result.lumpSum.totalReturn * 100).toFixed(1)}%
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Цена покупки</p>
                  <p className="text-sm text-slate-300 font-mono tabular-nums">
                    ${result.lumpSum.buyPrice.toFixed(2)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Вложено</p>
                  <p className="text-sm text-slate-300 font-mono tabular-nums">
                    ${result.lumpSum.totalInvested.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Value chart */}
          {curve.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-slate-300 mb-2">Динамика стоимости</h4>
              <div className="h-28 flex items-end gap-px px-1 rounded-lg bg-slate-900/50 p-2 relative">
                {/* Lump sum line (background) */}
                {curve
                  .filter((_, i) => i % Math.max(1, Math.floor(curve.length / 120)) === 0)
                  .map((point, i, arr) => {
                    const allVals = arr.flatMap(p => [p.dcaValue, p.lumpValue]);
                    const minV = Math.min(...allVals, 0);
                    const maxV = Math.max(...allVals);
                    const range = maxV - minV || 1;
                    const lumpH = ((point.lumpValue - minV) / range) * 100;
                    const dcaH = ((point.dcaValue - minV) / range) * 100;

                    return (
                      <div key={i} className="flex-1 min-w-[1px] relative" style={{ height: '100%' }}>
                        <div
                          className="absolute bottom-0 w-full rounded-t-sm bg-purple-500/40"
                          style={{ height: `${lumpH}%` }}
                        />
                        <div
                          className="absolute bottom-0 w-full rounded-t-sm bg-blue-500/60"
                          style={{ height: `${dcaH}%`, width: '60%', left: '20%' }}
                        />
                      </div>
                    );
                  })}
              </div>
              <div className="flex items-center gap-4 mt-1.5 justify-center">
                <div className="flex items-center gap-1">
                  <div className="w-2.5 h-2.5 rounded-sm bg-blue-500/60" />
                  <span className="text-xs text-slate-500">DCA</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-2.5 h-2.5 rounded-sm bg-purple-500/40" />
                  <span className="text-xs text-slate-500">Разовая</span>
                </div>
              </div>
            </div>
          )}

          {/* Takeaway */}
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
            <p className="text-xs text-slate-400">
              <span className="text-emerald-400 font-medium">Вывод:</span>{' '}
              {result.winner === 'dca'
                ? 'В этом сценарии DCA выиграл, потому что рынок падал — и вы покупали дешевле. DCA снижает риск плохого тайминга.'
                : result.winner === 'lump_sum'
                  ? 'В этом сценарии разовая покупка выиграла, потому что рынок рос с самого начала. Статистически lump sum выигрывает ~65% времени на растущих рынках.'
                  : 'Обе стратегии дали похожий результат. DCA — про снижение риска, а не максимизацию доходности.'}
            </p>
          </div>

          <p className="text-xs text-slate-600 italic">
            Образовательный материал. Прошлые результаты не гарантируют будущих.
          </p>
        </motion.div>
      )}
    </div>
  );
}
