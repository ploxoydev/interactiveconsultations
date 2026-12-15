'use client';

import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Activity, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { simulateVolatilityDecay, theoreticalDecay } from '@/lib/calculations/volatility-decay';

// ============================================================
// Volatility Decay Simulator
// Shows how leveraged ETFs lose value in choppy markets
// ============================================================

const LEVERAGE_COLORS: Record<number, { bar: string; text: string; label: string }> = {
  1: { bar: 'bg-slate-400/70', text: 'text-slate-300', label: 'Базовый (1×)' },
  2: { bar: 'bg-amber-500/70', text: 'text-amber-400', label: '2× плечо' },
  3: { bar: 'bg-rose-500/70', text: 'text-rose-400', label: '3× плечо' },
};

export default function VolatilityDecaySimWidget() {
  const [amplitude, setAmplitude] = useState(2);
  const [numDays, setNumDays] = useState(60);
  const [showResult, setShowResult] = useState(false);

  const result = useMemo(() => {
    return simulateVolatilityDecay({
      dailyAmplitude: amplitude,
      numDays,
      leverages: [1, 2, 3],
    });
  }, [amplitude, numDays]);

  // Theoretical values for comparison
  const theoretical = useMemo(() => {
    const pairs = Math.floor(numDays / 2);
    return [1, 2, 3].map(lev => ({
      leverage: lev,
      value: theoreticalDecay(amplitude, lev, pairs),
    }));
  }, [amplitude, numDays]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center gap-2">
        <Activity className="h-5 w-5 text-amber-400" />
        <h3 className="text-lg font-bold text-slate-100">Volatility Decay — затухание плеча</h3>
      </div>

      <p className="text-sm text-slate-400">
        Индекс каждый день ходит ±{amplitude}% и за {numDays} дней возвращается примерно «на место». 
        Но плечевой ETF — нет. Чем выше плечо и волатильность, тем сильнее «съедается» капитал.
      </p>

      {/* Controls */}
      <div className="space-y-4">
        {/* Amplitude slider */}
        <div className="space-y-2">
          <div className="flex justify-between">
            <label className="text-xs text-slate-500 font-medium">Дневная амплитуда</label>
            <span className="text-xs text-emerald-400 font-mono tabular-nums">±{amplitude}%</span>
          </div>
          <input
            type="range"
            min={1}
            max={5}
            step={0.5}
            value={amplitude}
            onChange={e => { setAmplitude(Number(e.target.value)); setShowResult(false); }}
            className="w-full accent-emerald-500 h-1.5"
          />
          <div className="flex justify-between text-xs text-slate-600">
            <span>±1%</span>
            <span>±3%</span>
            <span>±5%</span>
          </div>
        </div>

        {/* Days slider */}
        <div className="space-y-2">
          <div className="flex justify-between">
            <label className="text-xs text-slate-500 font-medium">Количество дней</label>
            <span className="text-xs text-emerald-400 font-mono tabular-nums">{numDays} дней</span>
          </div>
          <input
            type="range"
            min={10}
            max={252}
            step={2}
            value={numDays}
            onChange={e => { setNumDays(Number(e.target.value)); setShowResult(false); }}
            className="w-full accent-emerald-500 h-1.5"
          />
          <div className="flex justify-between text-xs text-slate-600">
            <span>10 дн</span>
            <span>~6 мес</span>
            <span>1 год</span>
          </div>
        </div>
      </div>

      <Button onClick={() => setShowResult(true)} className="w-full">
        Запустить симуляцию
      </Button>

      {/* Results */}
      {showResult && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          {/* Chart */}
          <div className="space-y-2">
            <h4 className="text-sm font-semibold text-slate-300">Стоимость \$100 по дням</h4>
            <div className="h-36 flex items-end px-1 rounded-lg bg-slate-900/50 p-2 relative">
              {/* Render all 3 series overlaid */}
              {result.series[0].values
                .filter((_, i) => i % Math.max(1, Math.floor(result.series[0].values.length / 100)) === 0)
                .map((_, filteredIdx, filteredArr) => {
                  const originalIdx = filteredIdx * Math.max(1, Math.floor(result.series[0].values.length / 100));
                  
                  // Find min/max across all series
                  const allValues = result.series.flatMap(s => s.values.map(v => v.value));
                  const minV = Math.min(...allValues, 0);
                  const maxV = Math.max(...allValues);
                  const range = maxV - minV || 1;

                  return (
                    <div key={filteredIdx} className="flex-1 min-w-[1px] relative" style={{ height: '100%' }}>
                      {result.series.map((s, si) => {
                        const val = s.values[Math.min(originalIdx, s.values.length - 1)]?.value ?? 100;
                        const h = ((val - minV) / range) * 100;
                        const colors = LEVERAGE_COLORS[s.leverage] || LEVERAGE_COLORS[1];
                        const width = si === 0 ? '100%' : si === 1 ? '70%' : '40%';
                        const left = si === 0 ? '0%' : si === 1 ? '15%' : '30%';

                        return (
                          <div
                            key={s.leverage}
                            className={cn('absolute bottom-0 rounded-t-sm', colors.bar)}
                            style={{ height: `${h}%`, width, left, opacity: 0.7 + si * 0.1 }}
                          />
                        );
                      })}
                    </div>
                  );
                })}

              {/* $100 reference line */}
              <div
                className="absolute left-0 right-0 border-t border-dashed border-slate-600"
                style={{
                  bottom: `${(() => {
                    const allValues = result.series.flatMap(s => s.values.map(v => v.value));
                    const minV = Math.min(...allValues, 0);
                    const maxV = Math.max(...allValues);
                    const range = maxV - minV || 1;
                    return ((100 - minV) / range) * 100;
                  })()}%`,
                }}
              >
                <span className="absolute -top-3 right-0 text-xs text-slate-500 font-mono">$100</span>
              </div>
            </div>

            {/* Legend */}
            <div className="flex items-center gap-4 justify-center">
              {result.series.map(s => {
                const colors = LEVERAGE_COLORS[s.leverage] || LEVERAGE_COLORS[1];
                return (
                  <div key={s.leverage} className="flex items-center gap-1.5">
                    <div className={cn('w-2.5 h-2.5 rounded-sm', colors.bar)} />
                    <span className="text-xs text-slate-500">{colors.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Results table */}
          <div className="overflow-x-auto rounded-lg border border-slate-800">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/50">
                  <th className="text-left p-2 text-slate-500">Плечо</th>
                  <th className="text-right p-2 text-slate-500">Итого</th>
                  <th className="text-right p-2 text-slate-500">Доходность</th>
                  <th className="text-right p-2 text-slate-500">Теория</th>
                </tr>
              </thead>
              <tbody>
                {result.series.map((s, i) => {
                  const colors = LEVERAGE_COLORS[s.leverage] || LEVERAGE_COLORS[1];
                  const theo = theoretical[i];
                  return (
                    <tr key={s.leverage} className="border-b border-slate-800/50">
                      <td className={cn('p-2 font-medium', colors.text)}>
                        {colors.label}
                      </td>
                      <td className="p-2 text-right text-slate-300 font-mono tabular-nums">
                        ${s.finalValue.toFixed(2)}
                      </td>
                      <td className={cn(
                        'p-2 text-right font-mono tabular-nums',
                        s.totalReturn >= 0 ? 'text-emerald-400' : 'text-rose-400',
                      )}>
                        {s.totalReturn >= 0 ? '+' : ''}{(s.totalReturn * 100).toFixed(2)}%
                      </td>
                      <td className="p-2 text-right text-slate-500 font-mono tabular-nums">
                        ${theo.value.toFixed(2)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Warning callout */}
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-400 mt-0.5 flex-shrink-0" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-amber-300">Почему плечевой ETF теряет?</p>
                <p className="text-xs text-slate-400">
                  При ±{amplitude}% ежедневно, базовый индекс за пару дней теряет{' '}
                  <span className="font-mono tabular-nums">{(amplitude * amplitude / 100 * 100).toFixed(2)}%</span>.
                  Для 3× плеча потери за пару:{' '}
                  <span className="text-rose-400 font-mono tabular-nums">
                    {(9 * amplitude * amplitude / 100 * 100).toFixed(2)}%
                  </span>.
                  За {Math.floor(numDays / 2)} таких пар эффект кумулятивный.
                </p>
                <p className="text-xs text-slate-500 mt-2">
                  Формула: (1 − L²×a²)^n, где L = плечо, a = амплитуда, n = пар дней
                </p>
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-600 italic">
            Упрощённая модель. Реальные плечевые ETF имеют дополнительные расходы. Не является рекомендацией.
          </p>
        </motion.div>
      )}
    </div>
  );
}
