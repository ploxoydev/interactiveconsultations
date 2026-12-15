'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, TrendingDown, TrendingUp, AlertTriangle, ChevronRight, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  portfolioValueSeries,
  drawdownSeries,
  maxDrawdown,
  findPeakAndTrough,
  cagr,
  yearsBetween,
  annualizedVolatility,
  dailyReturns,
} from '@/lib/calculations';
import type { PricePoint, AssetWeight } from '@/lib/calculations';
import { MOCK_HISTORICAL, getHistoricalDataRange } from '@/lib/mock-historical';

// ============================================================
// Types
// ============================================================

interface ScenarioConfig {
  id: string;
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  headlines: string[];
}

interface PortfolioPreset {
  id: string;
  name: string;
  allocations: AssetWeight[];
}

type Step = 'scenario' | 'portfolio' | 'animation' | 'decision' | 'reveal';

// ============================================================
// Config
// ============================================================

const SCENARIOS: ScenarioConfig[] = [
  {
    id: 'covid-2020',
    name: 'COVID-обвал 2020',
    description: 'Самое быстрое падение в истории (≈34% за месяц) и самое быстрое восстановление',
    startDate: '2019-12-01',
    endDate: '2021-06-30',
    headlines: [
      'Мировые рынки рухнули на фоне пандемии',
      'ВОЗ объявила пандемию COVID-19',
      'Торги приостановлены — сработали автоматические выключатели',
      'Нефть упала ниже нуля впервые в истории',
    ],
  },
  {
    id: 'tariff-2025',
    name: 'Тарифная просадка 2025',
    description: 'Падение ≈19% на фоне торговых войн и тарифных угроз',
    startDate: '2024-12-01',
    endDate: '2026-03-31',
    headlines: [
      'Новые тарифы на импорт вызвали распродажу',
      'Торговая война обострилась — рынки в красной зоне',
      'Инвесторы бегут в облигации и золото',
      'Аналитики предупреждают о рецессии',
    ],
  },
];

const PRESETS: PortfolioPreset[] = [
  {
    id: 'conservative',
    name: 'Консервативный',
    allocations: [
      { symbol: 'SPY', weight: 0.30 },
      { symbol: 'TLT', weight: 0.35 },
      { symbol: 'GLD', weight: 0.15 },
      { symbol: 'SHY', weight: 0.20 },
    ],
  },
  {
    id: 'balanced',
    name: 'Классика 60/40',
    allocations: [
      { symbol: 'SPY', weight: 0.40 },
      { symbol: 'QQQ', weight: 0.20 },
      { symbol: 'TLT', weight: 0.25 },
      { symbol: 'GLD', weight: 0.10 },
      { symbol: 'SHY', weight: 0.05 },
    ],
  },
  {
    id: 'aggressive',
    name: 'Агрессивный',
    allocations: [
      { symbol: 'QQQ', weight: 0.45 },
      { symbol: 'NVDA', weight: 0.20 },
      { symbol: 'AAPL', weight: 0.15 },
      { symbol: 'GLD', weight: 0.10 },
      { symbol: 'TLT', weight: 0.10 },
    ],
  },
  {
    id: 'all-equity',
    name: '100% Акции',
    allocations: [
      { symbol: 'SPY', weight: 0.40 },
      { symbol: 'QQQ', weight: 0.30 },
      { symbol: 'NVDA', weight: 0.15 },
      { symbol: 'AAPL', weight: 0.15 },
    ],
  },
];

const INITIAL_VALUE = 10000; // $10,000

// ============================================================
// Component
// ============================================================

export default function TimeMachineWidget() {
  const [step, setStep] = useState<Step>('scenario');
  const [selectedScenario, setSelectedScenario] = useState<ScenarioConfig | null>(null);
  const [selectedPreset, setSelectedPreset] = useState<PortfolioPreset | null>(null);
  const [decision, setDecision] = useState<'sell' | 'hold' | null>(null);
  const [animationProgress, setAnimationProgress] = useState(0);
  const [animationComplete, setAnimationComplete] = useState(false);

  // ============================================================
  // Computed portfolio data
  // ============================================================
  const portfolioData = useMemo(() => {
    if (!selectedScenario || !selectedPreset) return null;

    const assetPrices = new Map<string, PricePoint[]>();
    for (const alloc of selectedPreset.allocations) {
      const data = getHistoricalDataRange(alloc.symbol, selectedScenario.startDate, selectedScenario.endDate);
      if (data && data.length > 0) {
        assetPrices.set(alloc.symbol, data);
      }
    }

    if (assetPrices.size === 0) return null;

    const values = portfolioValueSeries(assetPrices, selectedPreset.allocations, INITIAL_VALUE);
    if (values.length < 2) return null;

    const dd = drawdownSeries(values);
    const maxDD = maxDrawdown(values);
    const peakTrough = findPeakAndTrough(values);

    // Split into pre-trough and post-trough
    const troughIdx = peakTrough ? values.findIndex(v => v.date === peakTrough.troughDate) : -1;

    // Calculate what happens if you sell at the trough
    const troughValue = troughIdx >= 0 ? values[troughIdx].value : INITIAL_VALUE;
    const finalValue = values[values.length - 1].value;

    // Per-asset breakdown at peak, trough, and end
    const perAsset = selectedPreset.allocations.map(alloc => {
      const data = assetPrices.get(alloc.symbol);
      if (!data || data.length === 0) return null;

      const peakData = peakTrough ? data.find(p => p.date >= peakTrough.peakDate) : data[0];
      const troughData = peakTrough ? data.find(p => p.date >= peakTrough.troughDate) : data[0];
      const endData = data[data.length - 1];

      const peakPrice = peakData?.close ?? data[0].close;
      const troughPrice = troughData?.close ?? data[0].close;
      const endPrice = endData.close;

      return {
        symbol: alloc.symbol,
        weight: alloc.weight,
        peakPrice,
        troughPrice,
        endPrice,
        drawdownPct: peakPrice > 0 ? ((troughPrice - peakPrice) / peakPrice) * 100 : 0,
        recoveryPct: troughPrice > 0 ? ((endPrice - troughPrice) / troughPrice) * 100 : 0,
      };
    }).filter(Boolean);

    const years = yearsBetween(values[0].date, values[values.length - 1].date);
    const totalReturn = (finalValue - INITIAL_VALUE) / INITIAL_VALUE;
    const annCAGR = cagr(INITIAL_VALUE, finalValue, years);

    return {
      values,
      drawdown: dd,
      maxDrawdown: maxDD,
      peakTrough,
      troughIdx,
      troughValue,
      finalValue,
      perAsset,
      totalReturn,
      cagr: annCAGR,
      years,
    };
  }, [selectedScenario, selectedPreset]);

  // ============================================================
  // Animation
  // ============================================================
  const startAnimation = useCallback(() => {
    if (!portfolioData) return;
    setStep('animation');
    setAnimationProgress(0);
    setAnimationComplete(false);

    const troughIdx = portfolioData.troughIdx;
    const totalPoints = troughIdx > 0 ? troughIdx : Math.floor(portfolioData.values.length * 0.4);
    let frame = 0;

    const interval = setInterval(() => {
      frame++;
      const progress = Math.min(frame / totalPoints, 1);
      setAnimationProgress(progress);

      if (progress >= 1) {
        clearInterval(interval);
        setAnimationComplete(true);
        setTimeout(() => setStep('decision'), 800);
      }
    }, 50);

    return () => clearInterval(interval);
  }, [portfolioData]);

  // ============================================================
  // Reset
  // ============================================================
  const reset = () => {
    setStep('scenario');
    setSelectedScenario(null);
    setSelectedPreset(null);
    setDecision(null);
    setAnimationProgress(0);
    setAnimationComplete(false);
  };

  // ============================================================
  // Visible data points for animation
  // ============================================================
  const visibleData = useMemo(() => {
    if (!portfolioData) return [];
    const count = Math.max(1, Math.floor(animationProgress * (portfolioData.troughIdx > 0 ? portfolioData.troughIdx : portfolioData.values.length * 0.4)));
    return portfolioData.values.slice(0, count + 1);
  }, [portfolioData, animationProgress]);

  // ============================================================
  // Render
  // ============================================================
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Clock className="h-5 w-5 text-emerald-400" />
          <h3 className="text-lg font-bold text-slate-100">Машина времени</h3>
        </div>
        {step !== 'scenario' && (
          <Button variant="ghost" size="sm" onClick={reset} className="gap-1.5 text-slate-400">
            <RotateCcw className="h-3.5 w-3.5" />
            Начать заново
          </Button>
        )}
      </div>

      <AnimatePresence mode="wait">
        {/* Step 1: Select Scenario */}
        {step === 'scenario' && (
          <motion.div
            key="scenario"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            <p className="text-sm text-slate-400">
              Выберите исторический кризис, чтобы посмотреть, как повёл бы себя ваш портфель:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SCENARIOS.map(s => (
                <button
                  key={s.id}
                  onClick={() => {
                    setSelectedScenario(s);
                    setStep('portfolio');
                  }}
                  className={cn(
                    'text-left rounded-xl border p-4 transition-all duration-200',
                    'border-slate-700 bg-slate-800/50 hover:border-emerald-500/50 hover:bg-emerald-500/5',
                  )}
                >
                  <h4 className="font-semibold text-slate-200 mb-1">{s.name}</h4>
                  <p className="text-xs text-slate-500">{s.description}</p>
                </button>
              ))}
            </div>
          </motion.div>
        )}

        {/* Step 2: Select Portfolio */}
        {step === 'portfolio' && (
          <motion.div
            key="portfolio"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            <div className="rounded-lg bg-slate-800/30 border border-slate-700/50 p-3">
              <p className="text-xs text-slate-500">Сценарий:</p>
              <p className="text-sm text-slate-200 font-medium">{selectedScenario?.name}</p>
            </div>

            <p className="text-sm text-slate-400">
              Выберите тип портфеля. Начальная сумма: <span className="text-emerald-400 font-mono tabular-nums">${INITIAL_VALUE.toLocaleString()}</span>
            </p>

            <div className="grid grid-cols-2 gap-3">
              {PRESETS.map(p => (
                <button
                  key={p.id}
                  onClick={() => {
                    setSelectedPreset(p);
                    setTimeout(startAnimation, 300);
                  }}
                  className={cn(
                    'text-left rounded-xl border p-4 transition-all duration-200',
                    'border-slate-700 bg-slate-800/50 hover:border-emerald-500/50 hover:bg-emerald-500/5',
                  )}
                >
                  <h4 className="font-semibold text-slate-200 text-sm mb-2">{p.name}</h4>
                  <div className="space-y-1">
                    {p.allocations.map(a => (
                      <div key={a.symbol} className="flex justify-between text-xs">
                        <span className="text-slate-500">{a.symbol}</span>
                        <span className="text-slate-400 font-mono tabular-nums">{(a.weight * 100).toFixed(0)}%</span>
                      </div>
                    ))}
                  </div>
                </button>
              ))}
            </div>
          </motion.div>
        )}

        {/* Step 3: Animation — watching the crash */}
        {step === 'animation' && portfolioData && (
          <motion.div
            key="animation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-4"
          >
            {/* Headlines ticker */}
            <div className="rounded-lg bg-rose-500/10 border border-rose-500/30 p-3">
              <div className="flex items-center gap-2 mb-1">
                <AlertTriangle className="h-4 w-4 text-rose-400" />
                <span className="text-xs font-semibold text-rose-400 uppercase">Breaking News</span>
              </div>
              <p className="text-sm text-rose-300">
                {selectedScenario?.headlines[Math.min(
                  Math.floor(animationProgress * selectedScenario.headlines.length),
                  selectedScenario.headlines.length - 1,
                )]}
              </p>
            </div>

            {/* Value display */}
            <div className="text-center space-y-2">
              <p className="text-xs text-slate-500">Стоимость вашего портфеля</p>
              <motion.p
                className={cn(
                  'text-3xl font-bold font-mono tabular-nums',
                  visibleData.length > 0 && visibleData[visibleData.length - 1].value < INITIAL_VALUE
                    ? 'text-rose-400'
                    : 'text-emerald-400',
                )}
                key={visibleData.length}
              >
                ${visibleData.length > 0
                  ? visibleData[visibleData.length - 1].value.toLocaleString('en-US', { maximumFractionDigits: 0 })
                  : INITIAL_VALUE.toLocaleString()}
              </motion.p>
              {visibleData.length > 0 && (
                <p className={cn(
                  'text-sm font-mono tabular-nums',
                  visibleData[visibleData.length - 1].value < INITIAL_VALUE
                    ? 'text-rose-400/80'
                    : 'text-emerald-400/80',
                )}>
                  {((visibleData[visibleData.length - 1].value - INITIAL_VALUE) / INITIAL_VALUE * 100).toFixed(1)}%
                </p>
              )}
            </div>

            {/* Mini chart (CSS bars) */}
            <div className="h-24 flex items-end gap-px px-2">
              {visibleData.map((point, i) => {
                const minVal = Math.min(...visibleData.map(p => p.value));
                const maxVal = Math.max(...visibleData.map(p => p.value), INITIAL_VALUE);
                const range = maxVal - minVal || 1;
                const height = ((point.value - minVal) / range) * 100;
                const isDown = point.value < INITIAL_VALUE;

                return (
                  <motion.div
                    key={i}
                    initial={{ height: 0 }}
                    animate={{ height: `${height}%` }}
                    className={cn(
                      'flex-1 min-w-[2px] rounded-t-sm',
                      isDown ? 'bg-rose-500/70' : 'bg-emerald-500/70',
                    )}
                  />
                );
              })}
            </div>

            {/* Progress */}
            <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-rose-500 rounded-full"
                style={{ width: `${animationProgress * 100}%` }}
              />
            </div>
          </motion.div>
        )}

        {/* Step 4: Decision point */}
        {step === 'decision' && portfolioData && (
          <motion.div
            key="decision"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="space-y-4"
          >
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-5 text-center space-y-3">
              <AlertTriangle className="h-8 w-8 text-amber-400 mx-auto" />
              <h4 className="text-lg font-bold text-slate-100">Момент решения</h4>
              <p className="text-sm text-slate-400">
                Ваш портфель упал до{' '}
                <span className="text-rose-400 font-mono font-bold tabular-nums">
                  ${portfolioData.troughValue.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                </span>{' '}
                (<span className="text-rose-400 font-mono tabular-nums">
                  {(portfolioData.maxDrawdown * 100).toFixed(1)}%
                </span>)
              </p>
              <p className="text-sm text-slate-400">
                Новости пугают. Все говорят, что будет ещё хуже. Что вы делаете?
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => {
                  setDecision('sell');
                  setStep('reveal');
                }}
                className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-4 hover:border-rose-500/60 transition-all"
              >
                <TrendingDown className="h-5 w-5 text-rose-400 mb-2" />
                <h5 className="font-semibold text-rose-300 text-sm">Продать всё</h5>
                <p className="text-xs text-slate-500 mt-1">Зафиксировать убыток, сохранить оставшееся</p>
              </button>

              <button
                onClick={() => {
                  setDecision('hold');
                  setStep('reveal');
                }}
                className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 hover:border-emerald-500/60 transition-all"
              >
                <TrendingUp className="h-5 w-5 text-emerald-400 mb-2" />
                <h5 className="font-semibold text-emerald-300 text-sm">Держать</h5>
                <p className="text-xs text-slate-500 mt-1">Не паниковать, подождать восстановления</p>
              </button>
            </div>
          </motion.div>
        )}

        {/* Step 5: Reveal */}
        {step === 'reveal' && portfolioData && (
          <motion.div
            key="reveal"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-5"
          >
            {/* Outcome comparison */}
            <div className="grid grid-cols-2 gap-3">
              {/* Sell outcome */}
              <div className={cn(
                'rounded-xl border p-4',
                decision === 'sell' ? 'border-rose-500/50 bg-rose-500/10' : 'border-slate-700 bg-slate-800/30',
              )}>
                <p className="text-xs text-slate-500 mb-1">
                  Продали на дне {decision === 'sell' && '← ваш выбор'}
                </p>
                <p className="text-xl font-bold text-rose-400 font-mono tabular-nums">
                  ${portfolioData.troughValue.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                </p>
                <p className="text-xs text-rose-400/70 font-mono tabular-nums mt-1">
                  {(portfolioData.maxDrawdown * 100).toFixed(1)}% убыток зафиксирован
                </p>
              </div>

              {/* Hold outcome */}
              <div className={cn(
                'rounded-xl border p-4',
                decision === 'hold' ? 'border-emerald-500/50 bg-emerald-500/10' : 'border-slate-700 bg-slate-800/30',
              )}>
                <p className="text-xs text-slate-500 mb-1">
                  Держали {decision === 'hold' && '← ваш выбор'}
                </p>
                <p className={cn(
                  'text-xl font-bold font-mono tabular-nums',
                  portfolioData.finalValue >= INITIAL_VALUE ? 'text-emerald-400' : 'text-amber-400',
                )}>
                  ${portfolioData.finalValue.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                </p>
                <p className={cn(
                  'text-xs font-mono tabular-nums mt-1',
                  portfolioData.totalReturn >= 0 ? 'text-emerald-400/70' : 'text-amber-400/70',
                )}>
                  {portfolioData.totalReturn >= 0 ? '+' : ''}{(portfolioData.totalReturn * 100).toFixed(1)}% итого
                </p>
              </div>
            </div>

            {/* Lesson */}
            <div className={cn(
              'rounded-xl border p-4',
              decision === 'hold'
                ? 'border-emerald-500/20 bg-emerald-500/5'
                : 'border-amber-500/20 bg-amber-500/5',
            )}>
              {decision === 'hold' ? (
                <>
                  <p className="text-sm text-emerald-300 font-medium mb-1">✅ Вы сделали правильный выбор!</p>
                  <p className="text-xs text-slate-400">
                    Терпение — главное качество инвестора. Рынки восстанавливались после каждого кризиса в истории.
                    Те, кто держал, получили{' '}
                    <span className="text-emerald-400 font-mono tabular-nums">
                      ${(portfolioData.finalValue - portfolioData.troughValue).toLocaleString('en-US', { maximumFractionDigits: 0 })}
                    </span>{' '}
                    дополнительно по сравнению с продажей на дне.
                  </p>
                </>
              ) : (
                <>
                  <p className="text-sm text-amber-300 font-medium mb-1">⚠️ Паническая продажа стоила дорого</p>
                  <p className="text-xs text-slate-400">
                    Продав на дне, вы зафиксировали убыток{' '}
                    <span className="text-rose-400 font-mono tabular-nums">
                      ${(INITIAL_VALUE - portfolioData.troughValue).toLocaleString('en-US', { maximumFractionDigits: 0 })}
                    </span>{' '}
                    и упустили восстановление. Те, кто держал, получили{' '}
                    <span className="text-emerald-400 font-mono tabular-nums">
                      ${portfolioData.finalValue.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                    </span>{' '}
                    вместо ваших{' '}
                    <span className="text-rose-400 font-mono tabular-nums">
                      ${portfolioData.troughValue.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                    </span>.
                  </p>
                </>
              )}
            </div>

            {/* Full chart (all data) */}
            <div>
              <h4 className="text-sm font-semibold text-slate-300 mb-2">Полный путь портфеля</h4>
              <div className="h-32 flex items-end gap-px px-1 rounded-lg bg-slate-900/50 p-2">
                {portfolioData.values
                  .filter((_, i) => i % Math.max(1, Math.floor(portfolioData.values.length / 150)) === 0)
                  .map((point, i, arr) => {
                    const minVal = Math.min(...arr.map(p => p.value));
                    const maxVal = Math.max(...arr.map(p => p.value));
                    const range = maxVal - minVal || 1;
                    const height = ((point.value - minVal) / range) * 100;
                    const isDown = point.value < INITIAL_VALUE;
                    const isTrough = portfolioData.peakTrough && point.date === portfolioData.peakTrough.troughDate;

                    return (
                      <div
                        key={i}
                        className={cn(
                          'flex-1 min-w-[1px] rounded-t-sm transition-colors',
                          isDown ? 'bg-rose-500/60' : 'bg-emerald-500/60',
                        )}
                        style={{ height: `${height}%` }}
                        title={`${point.date}: $${point.value.toFixed(0)}`}
                      />
                    );
                  })}
              </div>
            </div>

            {/* Per-asset table */}
            <div>
              <h4 className="text-sm font-semibold text-slate-300 mb-2">По активам</h4>
              <div className="overflow-x-auto rounded-lg border border-slate-800">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-900/50">
                      <th className="text-left p-2 text-slate-500">Актив</th>
                      <th className="text-right p-2 text-slate-500">Вес</th>
                      <th className="text-right p-2 text-slate-500">Просадка</th>
                      <th className="text-right p-2 text-slate-500">Восстановление</th>
                    </tr>
                  </thead>
                  <tbody>
                    {portfolioData.perAsset.map((asset: any) => (
                      <tr key={asset.symbol} className="border-b border-slate-800/50">
                        <td className="p-2 text-slate-300 font-medium">{asset.symbol}</td>
                        <td className="p-2 text-right text-slate-400 font-mono tabular-nums">{(asset.weight * 100).toFixed(0)}%</td>
                        <td className="p-2 text-right text-rose-400 font-mono tabular-nums">{asset.drawdownPct.toFixed(1)}%</td>
                        <td className={cn(
                          'p-2 text-right font-mono tabular-nums',
                          asset.recoveryPct >= 0 ? 'text-emerald-400' : 'text-rose-400',
                        )}>
                          {asset.recoveryPct >= 0 ? '+' : ''}{asset.recoveryPct.toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-lg bg-slate-800/30 border border-slate-700/50 p-3 text-center">
                <p className="text-xs text-slate-500 mb-0.5">Max Drawdown</p>
                <p className="text-sm font-bold text-rose-400 font-mono tabular-nums">
                  {(portfolioData.maxDrawdown * 100).toFixed(1)}%
                </p>
              </div>
              <div className="rounded-lg bg-slate-800/30 border border-slate-700/50 p-3 text-center">
                <p className="text-xs text-slate-500 mb-0.5">CAGR</p>
                <p className={cn(
                  'text-sm font-bold font-mono tabular-nums',
                  portfolioData.cagr >= 0 ? 'text-emerald-400' : 'text-rose-400',
                )}>
                  {portfolioData.cagr >= 0 ? '+' : ''}{(portfolioData.cagr * 100).toFixed(1)}%
                </p>
              </div>
              <div className="rounded-lg bg-slate-800/30 border border-slate-700/50 p-3 text-center">
                <p className="text-xs text-slate-500 mb-0.5">Период</p>
                <p className="text-sm font-bold text-slate-300 font-mono tabular-nums">
                  {portfolioData.years.toFixed(1)} лет
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 italic">
              Образовательный материал. Не является индивидуальной инвестиционной рекомендацией. Прошлые результаты не гарантируют будущих.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
