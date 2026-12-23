'use client';

import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  XCircle,
  Undo2,
  Trash2,
  Send,
  Lightbulb,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  InteractiveTaChart,
  type ChartToolMode,
  type ChartUserMark,
} from './interactive-chart';
import {
  TA_TASK_TYPE_LABELS,
  type TaCandleAnswer,
  type TaChoiceAnswer,
  type TaFibAnswer,
  type TaLineAnswer,
  type TaNumberAnswer,
  type TaPointAnswer,
  type TaReplayAnswer,
  type TaTask,
  type TaZoneAnswer,
} from '@/types/ta-course';

interface TaskRunnerProps {
  task: TaTask;
  hideHints?: boolean;
  previouslyPassed?: boolean;
  onResult: (correct: boolean) => void;
}

function parseNumberInput(raw: string, isRatio?: boolean): number | null {
  const cleaned = raw.trim().replace(',', '.');
  if (!cleaned) return null;
  if (isRatio && cleaned.includes(':')) {
    const parts = cleaned.split(':').map((p) => Number(p.trim()));
    if (parts.length === 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1]) && parts[0] > 0) {
      return parts[1] / parts[0];
    }
    return null;
  }
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function TaTaskRunner({
  task,
  hideHints = false,
  previouslyPassed,
  onResult,
}: TaskRunnerProps) {
  const [history, setHistory] = useState<ChartUserMark[]>([]);
  const [currentMark, setCurrentMark] = useState<ChartUserMark>({});
  const [pendingPoint, setPendingPoint] = useState<{ candleIndex: number; price: number } | null>(null);
  const [selectedOption, setSelectedOption] = useState<string>('');
  const [numberValue, setNumberValue] = useState<string>('');
  const [candleDraft, setCandleDraft] = useState({ open: 100, high: 104, low: 98, close: 102 });
  const [checked, setChecked] = useState<{ correct: boolean; message: string } | null>(null);
  const [showHint, setShowHint] = useState(false);

  // Reset local interaction state when switching tasks
  useEffect(() => {
    setHistory([]);
    setCurrentMark({});
    setPendingPoint(null);
    setSelectedOption('');
    setNumberValue('');
    setCandleDraft({ open: 100, high: 104, low: 98, close: 102 });
    setChecked(null);
    setShowHint(false);
  }, [task.id]);

  const chartTool: ChartToolMode = (() => {
    if (checked) return 'none';
    switch (task.type) {
      case 'zone':
        return 'zone';
      case 'line':
        return 'line';
      case 'fib':
        return 'fib';
      case 'point': {
        const ans = task.answer as TaPointAnswer;
        return ans.mode === 'candle' ? 'point-candle' : 'point-price';
      }
      default:
        return 'none';
    }
  })();

  const pushMark = (next: ChartUserMark) => {
    setHistory((prev) => [...prev, currentMark]);
    setCurrentMark(next);
  };

  const handleChartClick = (pt: { candleIndex: number; price: number }) => {
    if (checked) return;

    if (task.type === 'point') {
      const ans = task.answer as TaPointAnswer;
      const snappedPrice =
        ans.mode === 'candle' && task.chart?.candles[pt.candleIndex]
          ? (task.chart.candles[pt.candleIndex].high + task.chart.candles[pt.candleIndex].low) / 2
          : pt.price;
      pushMark({ point: { candleIndex: pt.candleIndex, price: snappedPrice } });
      return;
    }

    if (task.type === 'zone') {
      if (!pendingPoint) {
        setPendingPoint(pt);
      } else {
        pushMark({
          zone: {
            minPrice: Math.min(pendingPoint.price, pt.price),
            maxPrice: Math.max(pendingPoint.price, pt.price),
          },
        });
        setPendingPoint(null);
      }
      return;
    }

    if (task.type === 'line') {
      if (!pendingPoint) {
        setPendingPoint(pt);
      } else {
        pushMark({
          line: { x1: pendingPoint.candleIndex, y1: pendingPoint.price, x2: pt.candleIndex, y2: pt.price },
        });
        setPendingPoint(null);
      }
      return;
    }

    if (task.type === 'fib') {
      if (!pendingPoint) {
        setPendingPoint(pt);
      } else {
        pushMark({
          fib: { x1: pendingPoint.candleIndex, y1: pendingPoint.price, x2: pt.candleIndex, y2: pt.price },
        });
        setPendingPoint(null);
      }
    }
  };

  const handleUndo = () => {
    if (pendingPoint) {
      setPendingPoint(null);
      return;
    }
    if (history.length > 0) {
      const prev = history[history.length - 1];
      setCurrentMark(prev);
      setHistory((h) => h.slice(0, -1));
    }
  };

  const handleClear = () => {
    setHistory([]);
    setCurrentMark({});
    setPendingPoint(null);
    setSelectedOption('');
    setNumberValue('');
    setCandleDraft({ open: 100, high: 104, low: 98, close: 102 });
    setChecked(null);
  };

  const expectedMark: ChartUserMark | undefined = (() => {
    if (!checked || !task.chart) return undefined;
    if (task.type === 'zone') {
      const a = task.answer as TaZoneAnswer;
      return { zone: { minPrice: a.minPrice, maxPrice: a.maxPrice } };
    }
    if (task.type === 'line') {
      const a = task.answer as TaLineAnswer;
      return { line: { x1: a.x1, y1: a.y1, x2: a.x2, y2: a.y2 } };
    }
    if (task.type === 'fib') {
      const a = task.answer as TaFibAnswer;
      return { fib: { x1: a.x1, y1: a.y1, x2: a.x2, y2: a.y2 } };
    }
    if (task.type === 'point') {
      const a = task.answer as TaPointAnswer;
      if (a.mode === 'candle' && typeof a.candleIndex === 'number') {
        const c = task.chart.candles[a.candleIndex];
        return {
          point: {
            candleIndex: a.candleIndex,
            price: c ? (c.high + c.low) / 2 : 0,
          },
        };
      }
      if (a.mode === 'price' && typeof a.price === 'number') {
        return {
          point: {
            candleIndex: Math.floor(task.chart.candles.length / 2),
            price: a.price,
          },
        };
      }
    }
    return undefined;
  })();

  const handleCheck = () => {
    let correct = false;
    let message = '';

    if (task.type === 'choice' || task.type === 'replay') {
      const a = task.answer as TaChoiceAnswer | TaReplayAnswer;
      if (!selectedOption) {
        setChecked({ correct: false, message: 'Сначала выберите вариант ответа.' });
        return;
      }
      correct = selectedOption === a.correctId;
      message = correct ? 'Верно! Отличная оценка ситуации.' : 'Неверно — посмотрите разбор и продолжение графика.';
    } else if (task.type === 'number') {
      const a = task.answer as TaNumberAnswer;
      const parsed = parseNumberInput(numberValue, a.isRatio);
      if (parsed === null) {
        setChecked({ correct: false, message: 'Введите число (для соотношения можно написать 1:3).' });
        return;
      }
      correct = Math.abs(parsed - a.value) <= a.tolerance;
      message = correct
        ? 'Верно! Расчёт выполнен точно.'
        : `Неверно. Эталонный ответ: ${a.isRatio ? `1:${a.value}` : `${a.value}${a.unit ? ` ${a.unit}` : ''}`}.`;
    } else if (task.type === 'candle') {
      const a = task.answer as TaCandleAnswer;
      const tol = a.tolerance ?? 0.5;
      correct =
        Math.abs(candleDraft.open - a.open) <= tol &&
        Math.abs(candleDraft.high - a.high) <= tol &&
        Math.abs(candleDraft.low - a.low) <= tol &&
        Math.abs(candleDraft.close - a.close) <= tol;
      message = correct
        ? 'Верно! Свеча собрана точно по 4 ценам.'
        : `Проверьте значения: O=${a.open}, H=${a.high}, L=${a.low}, C=${a.close}.`;
    } else if (task.type === 'point') {
      const a = task.answer as TaPointAnswer;
      if (!currentMark.point) {
        setChecked({ correct: false, message: 'Сначала поставьте точку на графике.' });
        return;
      }
      if (a.mode === 'candle' && typeof a.candleIndex === 'number') {
        const tol = a.candleTolerance ?? 0;
        correct = Math.abs(currentMark.point.candleIndex - a.candleIndex) <= tol;
        message = correct ? 'Верно! Нужная свеча найдена.' : `Не та свеча. Эталон показан зелёным кругом (свеча №${a.candleIndex + 1}).`;
      } else if (a.mode === 'price' && typeof a.price === 'number') {
        const pctTol = a.priceTolerancePct ?? 2.5;
        const diffPct = (Math.abs(currentMark.point.price - a.price) / a.price) * 100;
        correct = diffPct <= pctTol;
        message = correct ? 'Верно! Уровень отмечен точно.' : `Мимо. Эталонный уровень — около $${a.price.toFixed(2)}.`;
      }
    } else if (task.type === 'zone') {
      const a = task.answer as TaZoneAnswer;
      if (!currentMark.zone) {
        setChecked({ correct: false, message: 'Кликните на графике две цены (нижнюю и верхнюю границу зоны).' });
        return;
      }
      const tol = (a.maxPrice * (a.tolerancePct ?? 2)) / 100;
      const minOk = Math.abs(currentMark.zone.minPrice - a.minPrice) <= tol;
      const maxOk = Math.abs(currentMark.zone.maxPrice - a.maxPrice) <= tol;
      correct = minOk && maxOk;
      message = correct
        ? 'Верно! Ценовая зона выделена точно.'
        : `Зона смещена. Эталон выделен зелёным: $${a.minPrice.toFixed(1)}–$${a.maxPrice.toFixed(1)}.`;
    } else if (task.type === 'line') {
      const a = task.answer as TaLineAnswer;
      if (!currentMark.line) {
        setChecked({ correct: false, message: 'Кликните на графике две точки, чтобы провести линию.' });
        return;
      }
      const pTol = a.priceTolerancePct ?? 3;
      const iTol = a.indexTolerance ?? 3;
      const direct =
        Math.abs(currentMark.line.x1 - a.x1) <= iTol &&
        Math.abs(currentMark.line.x2 - a.x2) <= iTol &&
        (Math.abs(currentMark.line.y1 - a.y1) / a.y1) * 100 <= pTol &&
        (Math.abs(currentMark.line.y2 - a.y2) / a.y2) * 100 <= pTol;
      const reversed =
        Math.abs(currentMark.line.x1 - a.x2) <= iTol &&
        Math.abs(currentMark.line.x2 - a.x1) <= iTol &&
        (Math.abs(currentMark.line.y1 - a.y2) / a.y2) * 100 <= pTol &&
        (Math.abs(currentMark.line.y2 - a.y1) / a.y1) * 100 <= pTol;
      correct = direct || reversed;
      message = correct
        ? 'Верно! Линия проведена по ключевым точкам.'
        : 'Линия не совпала с эталоном (показана зелёным пунктиром).';
    } else if (task.type === 'fib') {
      const a = task.answer as TaFibAnswer;
      if (!currentMark.fib) {
        setChecked({ correct: false, message: 'Кликните минимум и максимум импульса, чтобы натянуть сетку Фибоначчи.' });
        return;
      }
      const pTol = a.priceTolerancePct ?? 3;
      const loU = Math.min(currentMark.fib.y1, currentMark.fib.y2);
      const hiU = Math.max(currentMark.fib.y1, currentMark.fib.y2);
      const loE = Math.min(a.y1, a.y2);
      const hiE = Math.max(a.y1, a.y2);
      correct =
        (Math.abs(loU - loE) / loE) * 100 <= pTol &&
        (Math.abs(hiU - hiE) / hiE) * 100 <= pTol;
      message = correct
        ? 'Верно! Сетка Фибоначчи натянута на весь импульс.'
        : 'Сетка смещена. Проверьте минимум и максимум импульса (эталон зелёным).';
    }

    setChecked({ correct, message });
    onResult(correct);
  };

  // Candle preview geometry for task.type === 'candle'
  const renderCandleBuilder = () => {
    const { open, high, low, close } = candleDraft;
    const min = Math.min(open, high, low, close, 94);
    const max = Math.max(open, high, low, close, 108);
    const span = Math.max(1, max - min);
    const yOf = (v: number) => 20 + ((max - v) / span) * 160;
    const isUp = close >= open;
    const color = isUp ? '#10b981' : '#f43f5e';

    return (
      <div className="grid md:grid-cols-2 gap-4 items-center p-4 rounded-xl bg-slate-950 border border-slate-800">
        <svg viewBox="0 0 220 200" className="w-full max-w-[240px] mx-auto bg-slate-900/50 rounded-lg border border-slate-800">
          <line x1={110} x2={110} y1={yOf(Math.max(high, open, close))} y2={yOf(Math.min(low, open, close))} stroke={color} strokeWidth={3} />
          <rect
            x={82}
            y={yOf(Math.max(open, close))}
            width={56}
            height={Math.max(4, Math.abs(yOf(open) - yOf(close)))}
            fill={color}
            rx={3}
          />
          <text x={150} y={yOf(high) + 4} fill="#94a3b8" fontSize="11">H: {high}</text>
          <text x={150} y={yOf(low) + 4} fill="#94a3b8" fontSize="11">L: {low}</text>
          <text x={16} y={yOf(open) + 4} fill="#cbd5e1" fontSize="11">O: {open}</text>
          <text x={16} y={yOf(close) + 4} fill="#e2e8f0" fontSize="11">C: {close}</text>
        </svg>

        <div className="space-y-3 text-xs">
          {(['open', 'high', 'low', 'close'] as const).map((field) => (
            <label key={field} className="block space-y-1">
              <div className="flex justify-between">
                <span className="uppercase text-slate-400 font-semibold">{field}</span>
                <span className="font-mono text-white">{candleDraft[field]}</span>
              </div>
              <input
                type="range"
                min={92}
                max={110}
                step={0.5}
                disabled={Boolean(checked)}
                value={candleDraft[field]}
                onChange={(e) =>
                  setCandleDraft((prev) => ({ ...prev, [field]: Number(e.target.value) }))
                }
                className="w-full accent-emerald-500"
              />
            </label>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Header & Single Clear Instruction */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="outline" className="text-[11px] bg-emerald-500/10 border-emerald-500/30 text-emerald-300">
              {TA_TASK_TYPE_LABELS[task.type]}
            </Badge>
            {previouslyPassed && !checked && (
              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" /> Решено верно
              </span>
            )}
          </div>
          <h3 className="text-base font-bold text-slate-100">{task.title}</h3>
          <p className="text-sm text-slate-300 mt-1">{task.instruction}</p>
        </div>

        {!hideHints && task.hint && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowHint((v) => !v)}
            className="text-xs text-amber-300 gap-1"
          >
            <Lightbulb className="h-3.5 w-3.5" />
            Подсказка
          </Button>
        )}
      </div>

      {showHint && !hideHints && task.hint && (
        <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200">
          {task.hint}
        </div>
      )}

      {/* Visual Chart for Chart-based Tasks */}
      {task.chart && (
        <InteractiveTaChart
          chart={task.chart}
          tool={chartTool}
          userMark={currentMark}
          expectedMark={expectedMark}
          pendingPoint={pendingPoint}
          showReveal={Boolean(checked && task.type === 'replay')}
          onChartClick={handleChartClick}
        />
      )}

      {/* Pending 2-click helper status */}
      {pendingPoint && !checked && (
        <div className="text-xs text-amber-300 font-mono">
          Первая точка выбрана (${pendingPoint.price.toFixed(2)}) — кликните вторую точку на графике.
        </div>
      )}

      {/* Candle Builder */}
      {task.type === 'candle' && renderCandleBuilder()}

      {/* Choice / Replay Options */}
      {(task.type === 'choice' || task.type === 'replay') && (
        <div className="space-y-2">
          {(task.answer as TaChoiceAnswer | TaReplayAnswer).options.map((opt) => {
            const active = selectedOption === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={Boolean(checked)}
                onClick={() => setSelectedOption(opt.id)}
                className={`w-full text-left px-4 py-2.5 rounded-xl border text-sm transition-colors ${
                  active
                    ? 'bg-emerald-500/15 border-emerald-500/50 text-white font-medium'
                    : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Number Input */}
      {task.type === 'number' && (
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={numberValue}
            disabled={Boolean(checked)}
            onChange={(e) => setNumberValue(e.target.value)}
            placeholder={
              (task.answer as TaNumberAnswer).isRatio ? 'Например: 1:3' : 'Введите число'
            }
            className="w-56 rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm font-mono text-white"
          />
          {(task.answer as TaNumberAnswer).unit && (
            <span className="text-xs text-slate-400">{(task.answer as TaNumberAnswer).unit}</span>
          )}
        </div>
      )}

      {/* Action Buttons: Отменить / Очистить / Проверить */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <Button type="button" variant="outline" size="sm" onClick={handleUndo} className="gap-1.5 text-xs">
          <Undo2 className="h-3.5 w-3.5" />
          Отменить
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={handleClear} className="gap-1.5 text-xs">
          <Trash2 className="h-3.5 w-3.5" />
          Очистить
        </Button>
        <Button type="button" size="sm" onClick={handleCheck} className="gap-1.5 text-xs ml-auto">
          <Send className="h-3.5 w-3.5" />
          Проверить
        </Button>
      </div>

      {/* Result Banner (Icon + Text + Color) */}
      {checked && (
        <div
          className={`p-4 rounded-xl border text-sm space-y-1.5 ${
            checked.correct
              ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-100'
              : 'bg-rose-950/40 border-rose-500/40 text-rose-100'
          }`}
        >
          <div className="flex items-center gap-2 font-bold">
            {checked.correct ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>Правильно: {checked.message}</span>
              </>
            ) : (
              <>
                <XCircle className="h-4 w-4 text-rose-400 shrink-0" />
                <span>Нужно доработать: {checked.message}</span>
              </>
            )}
          </div>
          <p className="text-xs text-slate-200 leading-relaxed">{task.explanation}</p>
        </div>
      )}
    </div>
  );
}
