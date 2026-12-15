'use client';

/**
 * LevelBuilderTrainer Widget — Interactive 1H Candlestick Chart Level Trainer.
 * Strictly adheres to author's methodology from Presentation Slide 9:
 * 1. Red 1H candle -> draw resistance level at OPEN price (top border of body).
 * 2. Green 1H candle -> draw support level at OPEN price (bottom border of body).
 * 3. Breakout -> if a future candle breaks through the level, user must delete it!
 * 4. Step-by-step interactive simulator with automated verification & feedback.
 */
import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Layers,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  HelpCircle,
  Play,
  ArrowRight,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLiveSession } from '@/components/session/session-context';
import { useMirroredWidgetState } from '@/components/session/mirror-context';

export interface Candle {
  id: number;
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
}

interface DrawnLevel {
  id: string;
  candleId: number;
  price: number;
  type: 'resistance' | 'support';
  time: string;
  isBroken: boolean;
  brokenByCandleTime?: string;
  isSameColorSuccession?: boolean;
}

// 1H QQQ sequence based on presentation Slide 9 & 11
const INITIAL_CANDLES: Candle[] = [
  { id: 1, time: '09:30', open: 708.31, high: 709.2, low: 705.4, close: 706.1 }, // Red: Open=708.31 (Resistance)
  { id: 2, time: '10:30', open: 706.1, high: 707.5, low: 703.18, close: 704.2 }, // Red: Open=706.10 (Resistance)
  { id: 3, time: '11:30', open: 704.2, high: 705.8, low: 701.6, close: 702.5 },  // Red: Open=704.20 (Resistance)
  { id: 4, time: '12:30', open: 702.5, high: 704.1, low: 701.5, close: 703.8 },  // Green: Open=702.50 (Support)
  { id: 5, time: '13:30', open: 703.8, high: 706.3, low: 703.5, close: 705.8 },  // Green: High reaches 706.3 (wick touches level, but body 705.8 is BELOW 706.10 -> RETEST, NOT broken!)
  { id: 6, time: '14:30', open: 705.8, high: 708.2, low: 705.2, close: 707.4 },  // Green: Close 707.40 breaks 706.10 with BODY -> BROKEN!
  { id: 7, time: '15:30', open: 707.4, high: 708.5, low: 705.5, close: 706.0 },  // Red: Open=707.40 (Resistance)
];

export default function LevelBuilderTrainerWidget() {
  const [candles, setCandles] = useState<Candle[]>(INITIAL_CANDLES);
  const [levels, setLevels] = useState<DrawnLevel[]>([]);
  const [selectedCandleId, setSelectedCandleId] = useState<number | null>(null);
  const [verified, setVerified] = useState(false);
  const { emitWidgetState } = useLiveSession();
  const mirrored = useMirroredWidgetState('level-builder-trainer');

  useEffect(() => {
    if (!mirrored) return;
    if (Array.isArray(mirrored.fullLevels)) {
      setLevels(mirrored.fullLevels as DrawnLevel[]);
    }
    if (typeof mirrored.verified === 'boolean') {
      setVerified(mirrored.verified);
    }
  }, [mirrored]);

  // Price scale calculations for SVG chart
  const { minPrice, maxPrice, priceRange } = useMemo(() => {
    let min = Infinity;
    let max = -Infinity;
    candles.forEach((c) => {
      if (c.low < min) min = c.low;
      if (c.high > max) max = c.high;
    });
    return {
      minPrice: Math.floor(min) - 1,
      maxPrice: Math.ceil(max) + 1,
      priceRange: Math.ceil(max) + 1 - (Math.floor(min) - 1),
    };
  }, [candles]);

  const svgHeight = 320;
  const svgWidth = 620;
  const chartPaddingTop = 20;
  const chartPaddingBottom = 30;
  const chartPaddingLeft = 20;
  const chartPaddingRight = 75;

  const getPriceY = (price: number) => {
    const usableHeight = svgHeight - chartPaddingTop - chartPaddingBottom;
    const pct = (price - minPrice) / priceRange;
    return svgHeight - chartPaddingBottom - pct * usableHeight;
  };

  const getCandleX = (index: number) => {
    const usableWidth = svgWidth - chartPaddingLeft - chartPaddingRight;
    const step = usableWidth / (candles.length + 1);
    return chartPaddingLeft + (index + 1) * step;
  };

  // Helper: Author's Rule — levels are ONLY placed on candles that CHANGED COLOR!
  // (green follows red -> support; red follows green -> resistance; green follows green -> NO LEVEL!).
  const isColorChangeCandle = (index: number, candleList: Candle[]): boolean => {
    if (index === 0) return true; // Session opening candle
    const currentIsGreen = candleList[index].close >= candleList[index].open;
    const prevIsGreen = candleList[index - 1].close >= candleList[index - 1].open;
    return currentIsGreen !== prevIsGreen;
  };

  // Helper to check if level is broken by subsequent candles
  // CRITICAL RULE: A level is broken ONLY by candle BODY!
  // Touching or piercing with a wick (shadow) is a RETEST or BOUNCE, NOT a breakout.
  const checkBreakout = (candleIndex: number, price: number, type: 'resistance' | 'support') => {
    for (let i = candleIndex + 1; i < candles.length; i++) {
      const c = candles[i];
      const bodyTop = Math.max(c.open, c.close);
      const bodyBottom = Math.min(c.open, c.close);

      // For resistance (red candle open): broken ONLY if candle BODY closes or trades above level
      if (type === 'resistance' && bodyTop > price) {
        return { isBroken: true, brokenBy: c.time };
      }
      // For support (green candle open): broken ONLY if candle BODY closes or trades below level
      if (type === 'support' && bodyBottom < price) {
        return { isBroken: true, brokenBy: c.time };
      }
    }
    return { isBroken: false };
  };

  // Click on candle to draw level by author's rules
  const handleCandleClick = (candle: Candle, index: number) => {
    const isGreen = candle.close >= candle.open;
    const levelPrice = candle.open; // Always at OPEN!
    const levelType: 'resistance' | 'support' = isGreen ? 'support' : 'resistance';

    // Check if level already exists for this candle
    const existing = levels.find((l) => l.candleId === candle.id);
    if (existing) {
      // Toggle remove
      setLevels((prev) => prev.filter((l) => l.id !== existing.id));
      return;
    }

    const isColorChange = isColorChangeCandle(index, candles);
    const { isBroken, brokenBy } = checkBreakout(index, levelPrice, levelType);

    const newLevel: DrawnLevel = {
      id: `lvl-${candle.id}`,
      candleId: candle.id,
      price: levelPrice,
      type: levelType,
      time: candle.time,
      isBroken: !!isBroken,
      brokenByCandleTime: brokenBy,
      isSameColorSuccession: !isColorChange,
    };

    setLevels((prev) => [...prev, newLevel]);
    setSelectedCandleId(candle.id);
  };

  const deleteLevel = (id: string) => {
    setLevels((prev) => prev.filter((l) => l.id !== id));
  };

  const resetAll = () => {
    setLevels([]);
    setSelectedCandleId(null);
    setVerified(false);
  };

  // Auto-solve according to exact author's methodology:
  // 1. Levels are placed ONLY on candles that changed color!
  //    (Green after red -> buyers replaced sellers; red after green -> sellers replaced buyers.
  //     Green after green or red after red -> NO LEVEL!).
  // 2. Only UNBROKEN levels remain!
  const autoSolve = () => {
    const correctLevels: DrawnLevel[] = [];
    candles.forEach((c, idx) => {
      // Rule 1: Must be a color-change candle!
      if (!isColorChangeCandle(idx, candles)) return;

      const isGreen = c.close >= c.open;
      const price = c.open;
      const type: 'resistance' | 'support' = isGreen ? 'support' : 'resistance';
      const { isBroken, brokenBy } = checkBreakout(idx, price, type);

      // Rule 2: In author's system: only UNBROKEN levels remain!
      if (!isBroken) {
        correctLevels.push({
          id: `lvl-${c.id}`,
          candleId: c.id,
          price,
          type,
          time: c.time,
          isBroken: false,
          isSameColorSuccession: false,
        });
      }
    });
    setLevels(correctLevels);
    setVerified(true);
  };

  useEffect(() => {
    emitWidgetState('level-builder-trainer', {
      levelsCount: levels.length,
      levels: levels.map((l) => ({ price: l.price, type: l.type, isBroken: l.isBroken })),
      fullLevels: levels,
      verified,
    });
  }, [levels, verified, emitWidgetState]);

  // Broken levels that the user has NOT deleted yet
  const brokenUndeletedCount = levels.filter((l) => l.isBroken && !l.isSameColorSuccession).length;
  // Wrong levels placed on candles that did NOT change color
  const wrongColorCount = levels.filter((l) => l.isSameColorSuccession).length;
  // Valid unbroken levels
  const validLevelsCount = levels.filter((l) => !l.isBroken && !l.isSameColorSuccession).length;

  return (
    <div className="space-y-4">
      {/* Rule Header Bar */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Layers className="h-4 w-4 text-emerald-400" />
            Тренажёр: построение часовых уровней (1H)
          </h3>
          <div className="flex items-center gap-2">
            <button
              onClick={autoSolve}
              className="px-2.5 py-1 rounded bg-purple-600/30 hover:bg-purple-600/50 text-purple-200 text-xs font-semibold border border-purple-500/40 transition-colors flex items-center gap-1"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Показать эталон
            </button>
            <button
              onClick={resetAll}
              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-400 text-xs transition-colors flex items-center gap-1"
            >
              <RotateCcw className="h-3 w-3" />
              Сброс
            </button>
          </div>
        </div>

        {/* 4 Pillars of the Author's System */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
          <div className="p-2.5 rounded-lg bg-rose-950/20 border border-rose-500/30 flex items-start gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 mt-1 shrink-0" />
            <div>
              <strong className="text-rose-300 block">Красная часовая свеча</strong>
              <span className="text-slate-400 text-[11px]">
                Уровень по <strong>цене открытия (Open)</strong> — верхней границе тела. Зона сопротивления.
              </span>
            </div>
          </div>

          <div className="p-2.5 rounded-lg bg-emerald-950/20 border border-emerald-500/30 flex items-start gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 mt-1 shrink-0" />
            <div>
              <strong className="text-emerald-300 block">Зелёная часовая свеча</strong>
              <span className="text-slate-400 text-[11px]">
                Уровень по <strong>цене открытия (Open)</strong> — нижней границе тела. Зона поддержки.
              </span>
            </div>
          </div>

          <div className="p-2.5 rounded-lg bg-cyan-950/20 border border-cyan-500/30 flex items-start gap-2">
            <Sparkles className="h-3.5 w-3.5 text-cyan-400 mt-0.5 shrink-0" />
            <div>
              <strong className="text-cyan-300 block">Правило смены цвета</strong>
              <span className="text-slate-400 text-[11px]">
                Уровень ставится <strong>только при смене цвета</strong> (покупатели сменили продавцов или наоборот). На свечах того же цвета — не ставим!
              </span>
            </div>
          </div>

          <div className="p-2.5 rounded-lg bg-amber-950/20 border border-amber-500/30 flex items-start gap-2">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-400 mt-0.5 shrink-0" />
            <div>
              <strong className="text-amber-300 block">Правило пробоя (Телом)</strong>
              <span className="text-slate-400 text-[11px]">
                Пробитым считается уровень <strong>только при пробое телом свечи</strong>. Касание фитилём — это ретест, уровень в силе!
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Candlestick Chart Area (SVG) */}
      <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 shadow-2xl relative select-none overflow-hidden">
        <div className="text-[11px] text-slate-400 mb-2 flex items-center justify-between">
          <span>График: <strong>QQQ 1H (Часовой)</strong> · Кликайте по свечам для проведения уровней</span>
          <span className="font-mono text-emerald-400">Начерчено уровней: {levels.length}</span>
        </div>

        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-[320px] bg-slate-950/60 rounded-lg border border-slate-800/80 cursor-crosshair"
        >
          {/* Price grid lines */}
          {Array.from({ length: 6 }).map((_, i) => {
            const price = minPrice + (priceRange / 5) * i;
            const y = getPriceY(price);
            return (
              <g key={i}>
                <line
                  x1={chartPaddingLeft}
                  y1={y}
                  x2={svgWidth - chartPaddingRight}
                  y2={y}
                  stroke="#334155"
                  strokeWidth="0.5"
                  strokeDasharray="3 3"
                />
                <text
                  x={svgWidth - chartPaddingRight + 8}
                  y={y + 3}
                  fill="#64748b"
                  fontSize="10"
                  fontFamily="monospace"
                >
                  ${price.toFixed(2)}
                </text>
              </g>
            );
          })}

          {/* Drawn Levels Lines */}
          {levels.map((lvl) => {
            const y = getPriceY(lvl.price);
            const isBroken = lvl.isBroken;
            const isWrongColor = lvl.isSameColorSuccession;

            return (
              <g key={lvl.id} className="group cursor-pointer" onClick={() => deleteLevel(lvl.id)}>
                <line
                  x1={chartPaddingLeft}
                  y1={y}
                  x2={svgWidth - chartPaddingRight}
                  y2={y}
                  stroke={isWrongColor ? '#f59e0b' : isBroken ? '#f59e0b' : lvl.type === 'resistance' ? '#ef4444' : '#10b981'}
                  strokeWidth={isWrongColor || isBroken ? '1.5' : '2'}
                  strokeDasharray={isWrongColor || isBroken ? '4 4' : undefined}
                  className="transition-all"
                />
                {/* Level Tag Pill */}
                <rect
                  x={svgWidth - chartPaddingRight - (isWrongColor ? 115 : 80)}
                  y={y - 10}
                  width={isWrongColor ? 113 : 78}
                  height="16"
                  rx="3"
                  fill={isWrongColor || isBroken ? '#78350f' : lvl.type === 'resistance' ? '#7f1d1d' : '#064e3b'}
                  stroke={isWrongColor || isBroken ? '#f59e0b' : lvl.type === 'resistance' ? '#ef4444' : '#10b981'}
                  strokeWidth="0.8"
                />
                <text
                  x={svgWidth - chartPaddingRight - (isWrongColor ? 58 : 41)}
                  y={y + 2}
                  fill={isWrongColor || isBroken ? '#fef3c7' : '#ffffff'}
                  fontSize="9"
                  fontWeight="bold"
                  textAnchor="middle"
                  fontFamily="monospace"
                >
                  {isWrongColor
                    ? '⚠ НЕТ СМЕНЫ ЦВЕТА'
                    : isBroken
                      ? '⚠ ПРОБИТ'
                      : lvl.type === 'resistance'
                        ? 'СОПР'
                        : 'ПОДД'} ${lvl.price.toFixed(1)}
                </text>
              </g>
            );
          })}

          {/* Candlesticks Rendering */}
          {candles.map((candle, idx) => {
            const isGreen = candle.close >= candle.open;
            const x = getCandleX(idx);
            const highY = getPriceY(candle.high);
            const lowY = getPriceY(candle.low);
            const openY = getPriceY(candle.open);
            const closeY = getPriceY(candle.close);

            const bodyTop = Math.min(openY, closeY);
            const bodyHeight = Math.max(Math.abs(closeY - openY), 3);
            const bodyWidth = 24;

            const isSelected = selectedCandleId === candle.id;

            return (
              <g
                key={candle.id}
                onClick={() => handleCandleClick(candle, idx)}
                className="cursor-pointer transition-transform hover:opacity-90"
              >
                {/* Wick */}
                <line
                  x1={x}
                  y1={highY}
                  x2={x}
                  y2={lowY}
                  stroke={isGreen ? '#10b981' : '#ef4444'}
                  strokeWidth="1.5"
                />

                {/* Candle Body */}
                <rect
                  x={x - bodyWidth / 2}
                  y={bodyTop}
                  width={bodyWidth}
                  height={bodyHeight}
                  rx="2"
                  fill={isGreen ? '#10b981' : '#ef4444'}
                  stroke={isSelected ? '#38bdf8' : isGreen ? '#059669' : '#dc2626'}
                  strokeWidth={isSelected ? '2' : '1'}
                />

                {/* Open Price Dot (where level is drawn) */}
                <circle
                  cx={x}
                  cy={openY}
                  r="3.5"
                  fill="#ffffff"
                  stroke={isGreen ? '#10b981' : '#ef4444'}
                  strokeWidth="1.5"
                />

                {/* Time Label */}
                <text
                  x={x}
                  y={svgHeight - 10}
                  fill="#94a3b8"
                  fontSize="9"
                  fontFamily="monospace"
                  textAnchor="middle"
                >
                  {candle.time}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-white border border-slate-700 inline-block" />
            Белая точка на свече — <strong>Цена открытия (Open)</strong>, где строится уровень.
          </span>
          <span className="text-[11px] text-slate-500">
            Кликните по линии уровня, чтобы удалить её
          </span>
        </div>
      </div>

      {/* Analysis & Task Status */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            Анализ начерченных уровней:
          </h4>
          <span className="text-xs text-slate-400 font-mono">
            Актуальных: <strong className="text-emerald-400">{validLevelsCount}</strong>
            {wrongColorCount > 0 && (
              <>
                {' '}| Неверных (нет смены цвета): <strong className="text-amber-400 font-bold">{wrongColorCount}</strong>
              </>
            )}
            {brokenUndeletedCount > 0 && (
              <>
                {' '}| Пробитых: <strong className="text-amber-400 font-bold">{brokenUndeletedCount}</strong>
              </>
            )}
          </span>
        </div>

        {levels.length === 0 ? (
          <p className="text-xs text-slate-500 italic py-2">
            Вы ещё не начертили ни одного уровня. Кликните по красным и зелёным свечам, сменившим цвет, на графике выше.
          </p>
        ) : (
          <div className="space-y-2">
            {levels.map((lvl) => (
              <div
                key={lvl.id}
                className={cn(
                  'p-2.5 rounded-lg border text-xs flex items-center justify-between gap-3 transition-all',
                  lvl.isSameColorSuccession || lvl.isBroken
                    ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                    : lvl.type === 'resistance'
                      ? 'border-rose-500/30 bg-rose-500/5 text-slate-200'
                      : 'border-emerald-500/30 bg-emerald-500/5 text-slate-200'
                )}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      'px-1.5 py-0.5 rounded text-[10px] font-bold uppercase',
                      lvl.type === 'resistance' ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/20 text-emerald-300'
                    )}
                  >
                    {lvl.type === 'resistance' ? 'Сопротивление' : 'Поддержка'}
                  </span>
                  <span className="font-mono font-bold text-white">${lvl.price.toFixed(2)}</span>
                  <span className="text-slate-400 text-[11px]">(Свеча {lvl.time})</span>
                </div>

                <div className="flex items-center gap-2">
                  {lvl.isSameColorSuccession ? (
                    <div className="flex items-center gap-1.5 text-amber-400 font-semibold text-[11px]">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>Цвет не сменился ({lvl.time} идёт после такой же свечи)! Сотрите:</span>
                      <button
                        onClick={() => deleteLevel(lvl.id)}
                        className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 transition-colors flex items-center gap-1"
                      >
                        <Trash2 className="h-3 w-3" />
                        Стереть
                      </button>
                    </div>
                  ) : lvl.isBroken ? (
                    <div className="flex items-center gap-1.5 text-amber-400 font-semibold text-[11px]">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>Пробит свечой {lvl.brokenByCandleTime}! Сотрите его:</span>
                      <button
                        onClick={() => deleteLevel(lvl.id)}
                        className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 transition-colors flex items-center gap-1"
                      >
                        <Trash2 className="h-3 w-3" />
                        Стереть
                      </button>
                    </div>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-emerald-400 font-medium text-[11px]">
                      <CheckCircle2 className="h-3 w-3" />
                      Актуален
                    </span>
                  )}
                  <button
                    onClick={() => deleteLevel(lvl.id)}
                    className="text-slate-500 hover:text-rose-400 p-1"
                    title="Удалить"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* System Summary */}
        <div className="bg-slate-950/80 p-3 rounded-lg border border-slate-800 text-xs text-slate-400 space-y-1">
          <p className="font-semibold text-slate-200">
            🎯 Главный вывод системы:
          </p>
          <p className="text-[11px] leading-relaxed">
            Мы не рисуем уровни «на глаз» по шпилькам. Мы отмечаем <strong>только точки смены покупателей на продавцов и наоборот</strong> (свечи, сменившие цвет) строго по <strong>цене открытия (Open)</strong>. Если уровень пробивается телом свечи в следующих часах — мы безжалостно <strong>стираем его</strong>. На графике должны оставаться только «чистые» нетронутые уровни, от которых мы ищем вход на 5M/2M.
          </p>
        </div>
      </div>
    </div>
  );
}
