'use client';

/**
 * OptionsSetupTrainer Widget — Interactive trade setup decision simulator.
 * Real cases from presentation Slides 10 & 11:
 * - Case 1: QQQ 5M — Пробой и ретест уровня $704.20 (+210% на Put)
 * - Case 2: QQQ 5M — Отскок от сопротивления $717.50 с хвостами (+346% на Put)
 * - Case 3: TSLA 2M — Пробой и ретест поддержки $330.60 (+60% на Put)
 */
import React, { useState, useEffect } from 'react';
import { Target, ArrowRight, CheckCircle2, XCircle, AlertCircle, TrendingDown, TrendingUp, ShieldAlert } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLiveSession } from '@/components/session/session-context';
import { useMirroredWidgetState } from '@/components/session/mirror-context';

interface SetupCandle {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  isBreakout?: boolean;
  isRetest?: boolean;
  isBounce?: boolean;
  annotation?: string;
}

interface SetupCase {
  id: string;
  ticker: string;
  timeframe: string;
  title: string;
  context: string;
  levelPrice: number;
  levelType: 'Поддержка (1H)' | 'Сопротивление (1H)';
  chartDescription: string;
  candles: SetupCandle[];
  options: {
    setupType: 'breakout_retest' | 'bounce';
    action: 'BUY_CALL' | 'BUY_PUT' | 'WAIT';
    stopLossLocation: string;
  };
  explanation: string;
  realOutcome: {
    contract: string;
    entryPrice: number;
    exitPrice: number;
    profitPct: number;
    bars: string;
    note: string;
  };
}

const CASES: SetupCase[] = [
  {
    id: 'qqq-retest',
    ticker: 'QQQ',
    timeframe: '5M',
    title: 'Кейс 1: QQQ — Пробой с ретестом уровня 704.20$',
    context: 'Часовой уровень поддержки 704.20$ пробит полнотелой 5-минутной красной свечой вниз. Следующие две свечи возвращаются к уровню снизу вверх и тестируют его своими хвостами (фитилями), не закрываясь телом выше уровня.',
    levelPrice: 704.20,
    levelType: 'Поддержка (1H)',
    chartDescription: 'Свеча 09:40 пробила телом $704.20. Свечи 09:45 и 09:50 делают ретест и касаются уровня верхними хвостами.',
    candles: [
      { time: '09:35', open: 705.50, high: 705.90, low: 704.30, close: 704.60, annotation: 'Подход к 1H' },
      { time: '09:40', open: 704.60, high: 704.70, low: 702.80, close: 703.10, isBreakout: true, annotation: '1. Пробой телом' },
      { time: '09:45', open: 703.10, high: 704.20, low: 703.00, close: 703.60, isRetest: true, annotation: '2. Ретест 1' },
      { time: '09:50', open: 703.60, high: 704.20, low: 703.30, close: 703.70, isRetest: true, annotation: '3. Ретест 2' },
      { time: '09:55', open: 703.70, high: 703.80, low: 701.30, close: 701.60, annotation: '4. Вход в PUT' },
    ],
    options: {
      setupType: 'breakout_retest',
      action: 'BUY_PUT',
      stopLossLocation: 'Выше тела пробойной свечи (704.80$)',
    },
    explanation: 'Классический сетап «Пробой с ретестом»: уровень поддержки пробит телом свечи, 2-я и 3-я свечи вернулись подтвердить уровень снизу, касаясь его своими хвостами. Тела свечей остались ниже уровня — это идеальная точка входа в покупку PUT!',
    realOutcome: {
      contract: 'QQQ Put $704 (0 DTE)',
      entryPrice: 0.78,
      exitPrice: 2.41,
      profitPct: 210.19,
      bars: '30 минут (6 пятиминутных баров)',
      note: 'Опцион вырос более чем в 3 раза благодаря взрывной Гамме на 0 DTE',
    },
  },
  {
    id: 'qqq-bounce',
    ticker: 'QQQ',
    timeframe: '5M',
    title: 'Кейс 2: QQQ — Отскок от сопротивления 717.50$',
    context: 'Цена подошла к часовому уровню сопротивления 717.50$. Три 5-минутные свечи оставляют длинные шпильки (хвосты) за уровнем, ни одно тело свечи не смогло закрыться выше 717.50$.',
    levelPrice: 717.50,
    levelType: 'Сопротивление (1H)',
    chartDescription: '3 длинных хвоста в уровень $717.50. Покупатели выдохлись, начинается разворотное движение вниз.',
    candles: [
      { time: '09:35', open: 715.40, high: 717.00, low: 715.20, close: 716.80, annotation: 'Подход к сопротивлению' },
      { time: '09:40', open: 716.80, high: 717.90, low: 716.30, close: 716.90, isBounce: true, annotation: 'Хвост 1 (укол уровня)' },
      { time: '09:45', open: 716.90, high: 717.85, low: 716.40, close: 716.70, isBounce: true, annotation: 'Хвост 2 (нет сил пробить)' },
      { time: '09:50', open: 716.70, high: 717.80, low: 716.20, close: 716.50, isBounce: true, annotation: 'Хвост 3 (Сетап «Отскок»)' },
      { time: '09:55', open: 716.50, high: 716.60, low: 714.20, close: 714.50, annotation: 'Красный разворот: Вход PUT' },
    ],
    options: {
      setupType: 'bounce',
      action: 'BUY_PUT',
      stopLossLocation: 'Сразу за максимальный хвост (718.00$)',
    },
    explanation: 'Сетап «Отскок от уровня»: 3 хвостика возле часового сопротивления без закрепления телом показывают слабость покупателей и плотность продавцов. Входим в покупку PUT в разворот со стоп-лоссом сразу за хвосты!',
    realOutcome: {
      contract: 'QQQ Put $717 (0 DTE)',
      entryPrice: 1.03,
      exitPrice: 4.58,
      profitPct: 346.36,
      bars: '30 минут (6 пятиминутных баров)',
      note: 'Премия взлетела с $103 до $458 на контракт (+346%)',
    },
  },
  {
    id: 'tsla-breakout',
    ticker: 'TSLA',
    timeframe: '2M',
    title: 'Кейс 3: TSLA — Пробой внутридневной базы 330.60$',
    context: 'TSLA консолидируется на 2-минутном графике. Импульсная свеча пробивает уровень 330.60$ вниз, следующая свеча делает быстрый ретест уровня хвостом снизу вверх.',
    levelPrice: 330.60,
    levelType: 'Поддержка (1H)',
    chartDescription: 'Быстрый пробой на 2M, возврат на ретест 330.58$ хвостом, продолжение падения.',
    candles: [
      { time: '09:40', open: 331.40, high: 331.70, low: 330.50, close: 330.80, annotation: 'Консолидация' },
      { time: '09:42', open: 330.80, high: 330.90, low: 329.30, close: 329.50, isBreakout: true, annotation: 'Пробой базы телом' },
      { time: '09:44', open: 329.50, high: 330.60, low: 329.40, close: 329.70, isRetest: true, annotation: 'Быстрый ретест хвостом' },
      { time: '09:46', open: 329.70, high: 329.80, low: 328.20, close: 328.40, annotation: 'Импульс вниз: Вход PUT' },
    ],
    options: {
      setupType: 'breakout_retest',
      action: 'BUY_PUT',
      stopLossLocation: 'За локальный максимум ретеста (331.10$)',
    },
    explanation: 'На быстрых графиках (2M) пробой с ретестом формируется за 4–6 минут. Вход строго на касании уровня хвостом при ретесте, стоп минимальный.',
    realOutcome: {
      contract: 'TSLA Put $325 (0 DTE)',
      entryPrice: 2.85,
      exitPrice: 4.57,
      profitPct: 60.31,
      bars: '30 минут (15 двухминутных баров)',
      note: 'Уверенный профит +60.31% на быстром импульсе',
    },
  },
  {
    id: 'qqq-call-breakout',
    ticker: 'QQQ',
    timeframe: '5M',
    title: 'Кейс 4: QQQ — Импульсный отскок вверх от базы 691.50$',
    context: 'Цена QQQ опустилась к сильной часовой поддержке 691.50$. На 5-минутном графике две свечи оставляют длинные нижние хвосты (отказ продавцов толкать цену ниже), после чего мощная зелёная свеча пробивает вверх.',
    levelPrice: 691.50,
    levelType: 'Поддержка (1H)',
    chartDescription: 'Свечи 10:10 и 10:15 касаются уровня $691.50 нижними хвостами, но тела закрываются выше. Вход в рост (CALL)!',
    candles: [
      { time: '10:05', open: 692.60, high: 692.75, low: 691.60, close: 691.80, annotation: 'Подход к 1H' },
      { time: '10:10', open: 691.80, high: 692.05, low: 691.20, close: 691.85, isBounce: true, annotation: 'Хвост 1 вниз' },
      { time: '10:15', open: 691.85, high: 692.15, low: 691.25, close: 692.05, isBounce: true, annotation: 'Хвост 2 (отказ)' },
      { time: '10:20', open: 692.05, high: 693.10, low: 692.00, close: 692.95, annotation: 'Импульс: Вход CALL' },
      { time: '10:25', open: 692.95, high: 693.65, low: 692.85, close: 693.45, annotation: 'Тейк +62%' },
    ],
    options: {
      setupType: 'bounce',
      action: 'BUY_CALL',
      stopLossLocation: 'Сразу под минимальные нижние хвосты (691.10$)',
    },
    explanation: 'Сетап «Отскок от поддержки»: нижние шпильки (хвосты) под уровнем 691.50$ без закрытия тела вниз подтверждают, что покупатели выкупили весь объём. Открываем покупку CALL!',
    realOutcome: {
      contract: 'QQQ Call $692 (0 DTE)',
      entryPrice: 1.63,
      exitPrice: 2.65,
      profitPct: 62.29,
      bars: '10 минут (всего 2 пятиминутных бара)',
      note: 'Молниеносная отработка отскока вверх: +62.29% всего за 10 минут!',
    },
  },
];

export default function OptionsSetupTrainerWidget() {
  const [currentCaseIdx, setCurrentCaseIdx] = useState(0);
  const [selectedSetup, setSelectedSetup] = useState<'breakout_retest' | 'bounce' | null>(null);
  const [selectedAction, setSelectedAction] = useState<'BUY_CALL' | 'BUY_PUT' | 'WAIT' | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const { emitWidgetState } = useLiveSession();
  const mirrored = useMirroredWidgetState('options-setup-trainer');

  useEffect(() => {
    if (!mirrored) return;
    if (typeof mirrored.currentCaseIdx === 'number') setCurrentCaseIdx(mirrored.currentCaseIdx);
    if (mirrored.selectedSetup !== undefined) {
      setSelectedSetup((mirrored.selectedSetup as 'breakout_retest' | 'bounce' | null) ?? null);
    }
    if (mirrored.selectedAction !== undefined) {
      setSelectedAction((mirrored.selectedAction as 'BUY_CALL' | 'BUY_PUT' | 'WAIT' | null) ?? null);
    }
    if (typeof mirrored.submitted === 'boolean') setSubmitted(mirrored.submitted);
  }, [mirrored]);

  const c = CASES[currentCaseIdx];

  const isSetupCorrect = selectedSetup === c.options.setupType;
  const isActionCorrect = selectedAction === c.options.action;
  const isAllCorrect = isSetupCorrect && isActionCorrect;

  useEffect(() => {
    emitWidgetState('options-setup-trainer', {
      caseId: c.id,
      currentCaseIdx,
      selectedSetup,
      selectedAction,
      submitted,
      isAllCorrect,
    });
  }, [c.id, currentCaseIdx, selectedSetup, selectedAction, submitted, isAllCorrect, emitWidgetState]);

  const handleSelectCase = (idx: number) => {
    setCurrentCaseIdx(idx);
    setSelectedSetup(null);
    setSelectedAction(null);
    setSubmitted(false);
  };

  const handleSubmit = () => {
    setSubmitted(true);
    emitWidgetState('options-setup-trainer', {
      caseId: c.id,
      selectedSetup,
      selectedAction,
      isAllCorrect,
    });
  };

  return (
    <div className="space-y-4">
      {/* Case Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
        {CASES.map((item, idx) => (
          <button
            key={item.id}
            onClick={() => handleSelectCase(idx)}
            className={cn(
              'px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all',
              currentCaseIdx === idx
                ? 'bg-emerald-500 text-white shadow-md shadow-emerald-900/40'
                : 'bg-slate-900 hover:bg-slate-800 text-slate-400'
            )}
          >
            {item.ticker} ({item.timeframe})
          </button>
        ))}
      </div>

      {/* Case Card */}
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-4">
        <div>
          <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider">
            Реальный сетап из практики
          </span>
          <h3 className="text-base font-bold text-white mt-0.5">{c.title}</h3>
          <p className="text-xs text-slate-300 mt-2 leading-relaxed bg-slate-950/70 p-3 rounded-lg border border-slate-800">
            {c.context}
          </p>
        </div>

        {/* Level badge */}
        <div className="flex items-center gap-3 text-xs">
          <span className="px-2.5 py-1 rounded bg-slate-800 border border-slate-700 text-slate-300">
            Уровень: <strong className="text-white font-mono">${c.levelPrice.toFixed(2)}</strong> ({c.levelType})
          </span>
          <span className="text-slate-400 italic text-[11px]">{c.chartDescription}</span>
        </div>

        {/* Interactive Candlestick Chart Window */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-2 shadow-inner">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold text-slate-200 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              График {c.ticker} ({c.timeframe}): Свечи, фитили и 1H уровень
            </span>
            <span className="font-mono text-[11px] text-cyan-400">
              1H Уровень: ${c.levelPrice.toFixed(2)}
            </span>
          </div>

          {(() => {
            let minP = Math.min(...c.candles.map((cd) => cd.low), c.levelPrice) - 0.5;
            let maxP = Math.max(...c.candles.map((cd) => cd.high), c.levelPrice) + 0.7;
            const pRange = maxP - minP;
            const svgW = 600;
            const svgH = 220;
            const padT = 32;
            const padB = 40;
            const padL = 40;
            const padR = 85;

            const getY = (p: number) => {
              const usableH = svgH - padT - padB;
              return svgH - padB - ((p - minP) / pRange) * usableH;
            };

            const getX = (idx: number) => {
              const usableW = svgW - padL - padR;
              return padL + (idx + 0.5) * (usableW / c.candles.length);
            };

            const levelY = getY(c.levelPrice);

            return (
              <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-[220px] bg-slate-900/80 rounded-lg border border-slate-800/80">
                {/* Horizontal Level Line */}
                <line
                  x1={padL - 10}
                  y1={levelY}
                  x2={svgW - padR + 5}
                  y2={levelY}
                  stroke="#ef4444"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                />
                <rect
                  x={svgW - padR - 10}
                  y={levelY - 10}
                  width="78"
                  height="20"
                  rx="3"
                  fill="#7f1d1d"
                  stroke="#ef4444"
                  strokeWidth="0.8"
                />
                <text
                  x={svgW - padR + 29}
                  y={levelY + 4}
                  textAnchor="middle"
                  fill="#fee2e2"
                  fontSize="9.5"
                  fontFamily="monospace"
                  fontWeight="bold"
                >
                  ${c.levelPrice.toFixed(2)}
                </text>

                {/* Candles */}
                {c.candles.map((cd, idx) => {
                  const x = getX(idx);
                  const isGreen = cd.close >= cd.open;
                  const bodyTop = Math.max(cd.open, cd.close);
                  const bodyBottom = Math.min(cd.open, cd.close);
                  const yHigh = getY(cd.high);
                  const yLow = getY(cd.low);
                  const yBodyTop = getY(bodyTop);
                  const yBodyBottom = getY(bodyBottom);
                  const bodyH = Math.max(4, yBodyBottom - yBodyTop);

                  // Stagger annotation position to prevent any overlap
                  const annotationY =
                    cd.isBreakout || idx === c.candles.length - 1
                      ? yLow + 14 // Below for breakdown & continuation
                      : idx % 2 === 0
                        ? yHigh - 7
                        : yHigh - 16; // Alternate heights for upper wicks

                  return (
                    <g key={cd.time}>
                      {/* Upper & Lower Wick */}
                      <line
                        x1={x}
                        y1={yHigh}
                        x2={x}
                        y2={yLow}
                        stroke={isGreen ? '#10b981' : '#ef4444'}
                        strokeWidth="1.8"
                      />
                      {/* Body */}
                      <rect
                        x={x - 14}
                        y={yBodyTop}
                        width="28"
                        height={bodyH}
                        rx="1.5"
                        fill={isGreen ? '#10b981' : '#ef4444'}
                        stroke={isGreen ? '#34d399' : '#f87171'}
                        strokeWidth="0.6"
                      />
                      {/* Annotation Callout */}
                      {cd.annotation && (
                        <text
                          x={x}
                          y={annotationY}
                          textAnchor="middle"
                          fill={cd.isRetest || cd.isBounce ? '#fbbf24' : cd.isBreakout ? '#f87171' : '#94a3b8'}
                          fontSize="9.5"
                          fontWeight="bold"
                        >
                          {cd.annotation}
                        </text>
                      )}
                      {/* Time at bottom */}
                      <text
                        x={x}
                        y={svgH - 10}
                        textAnchor="middle"
                        fill="#64748b"
                        fontSize="9"
                        fontFamily="monospace"
                      >
                        {cd.time}
                      </text>
                    </g>
                  );
                })}
              </svg>
            );
          })()}
        </div>

        {/* Step 1: Identify Setup */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-200 block">
            1. Какой сетап формируется на графике?
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {[
              { id: 'breakout_retest', title: 'Пробой и ретест уровня', desc: 'Тело свечи пробило уровень, возврат на тест' },
              { id: 'bounce', title: 'Отскок от уровня', desc: '2–3 хвоста без закрытия тела за уровнем' },
            ].map((opt) => (
              <button
                key={opt.id}
                onClick={() => !submitted && setSelectedSetup(opt.id as any)}
                className={cn(
                  'p-3 rounded-lg border text-left transition-all text-xs',
                  selectedSetup === opt.id
                    ? 'border-emerald-500 bg-emerald-500/15 text-white ring-1 ring-emerald-500/30'
                    : 'border-slate-800 bg-slate-950 hover:border-slate-700 text-slate-300'
                )}
              >
                <strong className="block text-slate-100">{opt.title}</strong>
                <span className="text-[11px] text-slate-400">{opt.desc}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Step 2: Choose Trade Action */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-200 block">
            2. Какую сделку открываем по правилам системы?
          </label>
          <div className="grid grid-cols-3 gap-2.5">
            {[
              { id: 'BUY_PUT', title: 'Покупка PUT (вниз)', color: 'border-rose-500/40 text-rose-300' },
              { id: 'BUY_CALL', title: 'Покупка CALL (вверх)', color: 'border-emerald-500/40 text-emerald-300' },
              { id: 'WAIT', title: 'Ждать подтверждения', color: 'border-slate-700 text-slate-400' },
            ].map((action) => (
              <button
                key={action.id}
                onClick={() => !submitted && setSelectedAction(action.id as any)}
                className={cn(
                  'p-3 rounded-lg border text-center transition-all text-xs font-bold',
                  selectedAction === action.id
                    ? 'bg-purple-600 text-white border-purple-500 shadow-md'
                    : `bg-slate-950 ${action.color} hover:bg-slate-800`
                )}
              >
                {action.title}
              </button>
            ))}
          </div>
        </div>

        {/* Submit Button */}
        {!submitted ? (
          <button
            onClick={handleSubmit}
            disabled={!selectedSetup || !selectedAction}
            className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold text-xs transition-colors shadow-md shadow-emerald-950/40 flex items-center justify-center gap-1.5"
          >
            <Target className="h-4 w-4" />
            Проверить решение по системе
          </button>
        ) : (
          <div
            className={cn(
              'p-4 rounded-xl border space-y-2 text-xs transition-all',
              isAllCorrect
                ? 'bg-emerald-950/30 border-emerald-500/50 text-emerald-200'
                : 'bg-amber-950/30 border-amber-500/50 text-amber-200'
            )}
          >
            <div className="flex items-center gap-2 font-bold text-sm">
              {isAllCorrect ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  <span>Абсолютно верно! Сетап отработан идеально.</span>
                </>
              ) : (
                <>
                  <AlertCircle className="h-4 w-4 text-amber-400" />
                  <span>Есть неточность. Давайте разберём логику:</span>
                </>
              )}
            </div>

            <p className="text-slate-300 text-xs leading-relaxed">{c.explanation}</p>

            <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="text-slate-400">
                🛡️ Стоп-лосс: <strong className="text-rose-400">{c.options.stopLossLocation}</strong>
              </span>
            </div>

            {/* Real Case Result from Slide 11 */}
            <div className="mt-3 p-3.5 rounded-xl bg-slate-950 border border-emerald-500/40 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1">
                  <TrendingDown className="h-3.5 w-3.5 text-emerald-400" />
                  Результат реальной сделки (Слайд 11)
                </span>
                <span className="px-2.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-xs font-black ring-1 ring-emerald-500/50">
                  +{c.realOutcome.profitPct.toFixed(1)}%
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
                <div className="bg-slate-900/80 p-2 rounded border border-slate-800">
                  <span className="text-[10px] text-slate-500 font-sans block">Контракт</span>
                  <strong className="text-white text-xs">{c.realOutcome.contract}</strong>
                </div>
                <div className="bg-slate-900/80 p-2 rounded border border-slate-800">
                  <span className="text-[10px] text-slate-500 font-sans block">Вход (Ask)</span>
                  <strong className="text-slate-300 text-xs">${c.realOutcome.entryPrice.toFixed(2)}</strong>
                </div>
                <div className="bg-slate-900/80 p-2 rounded border border-slate-800">
                  <span className="text-[10px] text-slate-500 font-sans block">Выход (Take)</span>
                  <strong className="text-emerald-400 text-xs">${c.realOutcome.exitPrice.toFixed(2)}</strong>
                </div>
                <div className="bg-slate-900/80 p-2 rounded border border-slate-800">
                  <span className="text-[10px] text-slate-500 font-sans block">Время сделки</span>
                  <strong className="text-cyan-300 text-[11px] font-sans">{c.realOutcome.bars}</strong>
                </div>
              </div>

              <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
                💡 {c.realOutcome.note}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
