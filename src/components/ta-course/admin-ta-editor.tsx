'use client';

import React, { useState } from 'react';
import { Save, Plus, Trash2, CheckCircle2, BarChart3, DownloadCloud, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  InteractiveTaChart,
  type ChartToolMode,
  type ChartUserMark,
} from '@/components/ta-course/interactive-chart';
import type { TaFunnelSummary } from '@/lib/ta-course/store';
import {
  TA_TASK_TYPE_LABELS,
  type OhlcCandle,
  type TaCourseData,
  type TaFibAnswer,
  type TaLineAnswer,
  type TaNumberAnswer,
  type TaPointAnswer,
  type TaTask,
  type TaTaskType,
  type TaZoneAnswer,
} from '@/types/ta-course';

interface AdminTaEditorProps {
  initialCourse: TaCourseData;
  funnel?: TaFunnelSummary;
}

export function AdminTaEditor({ initialCourse, funnel }: AdminTaEditorProps) {
  const [course, setCourse] = useState<TaCourseData>(initialCourse);
  const [modIdx, setModIdx] = useState(0);
  const [taskIdx, setTaskIdx] = useState(0);
  const [pendingPoint, setPendingPoint] = useState<{ candleIndex: number; price: number } | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  // Real ticker candles import
  const [importTicker, setImportTicker] = useState('QQQ');
  const [importInterval, setImportInterval] = useState('1d');
  const [importing, setImporting] = useState(false);

  const activeMod = course.modules[modIdx];
  const activeTask = activeMod?.tasks[taskIdx];

  const updateTask = (updater: (t: TaTask) => TaTask) => {
    setCourse((prev) => {
      const modules = prev.modules.map((m, mi) => {
        if (mi !== modIdx) return m;
        return {
          ...m,
          tasks: m.tasks.map((t, ti) => (ti === taskIdx ? updater(t) : t)),
        };
      });
      return { ...prev, modules };
    });
  };

  const handleAddTask = () => {
    if (!activeMod) return;
    const baseChart = activeMod.exampleChart ?? activeMod.tasks[0]?.chart;
    const newTask: TaTask = {
      id: `${activeMod.id}-t${Date.now()}`,
      type: 'zone',
      title: 'Новое задание',
      instruction: 'Инструментом «Зона цены» выделите эталонную область на графике.',
      explanation: 'Добавьте разбор решения для клиента.',
      chart: baseChart ? JSON.parse(JSON.stringify(baseChart)) : undefined,
      answer: { minPrice: 100, maxPrice: 102, tolerancePct: 2 },
    };
    setCourse((prev) => ({
      ...prev,
      modules: prev.modules.map((m, mi) =>
        mi === modIdx ? { ...m, tasks: [...m.tasks, newTask] } : m
      ),
    }));
    setTaskIdx(activeMod.tasks.length);
  };

  const handleDeleteTask = (ti: number) => {
    if (!activeMod || activeMod.tasks.length <= 1) return;
    setCourse((prev) => ({
      ...prev,
      modules: prev.modules.map((m, mi) =>
        mi === modIdx ? { ...m, tasks: m.tasks.filter((_, idx) => idx !== ti) } : m
      ),
    }));
    setTaskIdx(Math.max(0, ti - 1));
  };

  const handleImportCandles = async () => {
    const sym = importTicker.trim().toUpperCase();
    if (!sym || !activeTask) return;
    setImporting(true);
    setSavedMsg(null);
    try {
      const range = importInterval === '1h' ? '1mo' : '3mo';
      const res = await fetch(
        `/api/market/history?symbol=${encodeURIComponent(sym)}&range=${range}&interval=${importInterval}`
      );
      if (!res.ok) throw new Error('Не удалось загрузить свечи');
      const data = await res.json();
      const rawBars = Array.isArray(data.bars) ? data.bars : [];
      if (rawBars.length < 10) {
        setSavedMsg(`Недостаточно свечей для ${sym}`);
        return;
      }
      const slice: OhlcCandle[] = rawBars.slice(-20).map((b: Record<string, number>) => ({
        open: Number(Number(b.open).toFixed(2)),
        high: Number(Number(b.high).toFixed(2)),
        low: Number(Number(b.low).toFixed(2)),
        close: Number(Number(b.close).toFixed(2)),
        volume: Math.round(Number(b.volume ?? 0)),
      }));
      updateTask((t) => ({
        ...t,
        chart: {
          ...(t.chart ?? { title: `${sym} (${importInterval})`, timeframe: importInterval, candles: slice }),
          title: `${sym} (${importInterval})`,
          timeframe: importInterval,
          candles: slice,
        },
      }));
      setSavedMsg(`Загружено ${slice.length} реальных свечей ${sym} (${importInterval}). Не забудьте нажать «Сохранить изменения».`);
    } catch {
      setSavedMsg('Ошибка при импорте свечей из Yahoo Finance.');
    } finally {
      setImporting(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setSavedMsg(null);
    try {
      const res = await fetch('/api/ta-course', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ course }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.course) setCourse(data.course);
        setSavedMsg('Курс и эталоны успешно сохранены');
      } else {
        const err = await res.json();
        setSavedMsg(err.error || 'Ошибка сохранения');
      }
    } finally {
      setSaving(false);
    }
  };

  const chartTool: ChartToolMode = (() => {
    if (!activeTask?.chart) return 'none';
    if (activeTask.type === 'zone') return 'zone';
    if (activeTask.type === 'line') return 'line';
    if (activeTask.type === 'fib') return 'fib';
    if (activeTask.type === 'point') {
      const a = activeTask.answer as TaPointAnswer;
      return a.mode === 'candle' ? 'point-candle' : 'point-price';
    }
    return 'none';
  })();

  const expectedMark: ChartUserMark | undefined = (() => {
    if (!activeTask?.chart) return undefined;
    if (activeTask.type === 'zone') {
      const a = activeTask.answer as TaZoneAnswer;
      return { zone: { minPrice: a.minPrice, maxPrice: a.maxPrice } };
    }
    if (activeTask.type === 'line') {
      const a = activeTask.answer as TaLineAnswer;
      return { line: { x1: a.x1, y1: a.y1, x2: a.x2, y2: a.y2 } };
    }
    if (activeTask.type === 'fib') {
      const a = activeTask.answer as TaFibAnswer;
      return { fib: { x1: a.x1, y1: a.y1, x2: a.x2, y2: a.y2 } };
    }
    if (activeTask.type === 'point') {
      const a = activeTask.answer as TaPointAnswer;
      if (a.mode === 'candle' && typeof a.candleIndex === 'number') {
        const c = activeTask.chart.candles[a.candleIndex];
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
            candleIndex: Math.floor(activeTask.chart.candles.length / 2),
            price: a.price,
          },
        };
      }
    }
    return undefined;
  })();

  const handleMarkupClick = (pt: { candleIndex: number; price: number }) => {
    if (!activeTask) return;
    if (activeTask.type === 'point') {
      const a = activeTask.answer as TaPointAnswer;
      updateTask((t) => ({
        ...t,
        answer:
          a.mode === 'candle'
            ? { ...a, candleIndex: pt.candleIndex }
            : { ...a, price: pt.price },
      }));
      return;
    }

    if (activeTask.type === 'zone') {
      if (!pendingPoint) {
        setPendingPoint(pt);
      } else {
        const a = activeTask.answer as TaZoneAnswer;
        updateTask((t) => ({
          ...t,
          answer: {
            ...a,
            minPrice: Math.min(pendingPoint.price, pt.price),
            maxPrice: Math.max(pendingPoint.price, pt.price),
          },
        }));
        setPendingPoint(null);
      }
      return;
    }

    if (activeTask.type === 'line' || activeTask.type === 'fib') {
      if (!pendingPoint) {
        setPendingPoint(pt);
      } else {
        const a = activeTask.answer as TaLineAnswer | TaFibAnswer;
        updateTask((t) => ({
          ...t,
          answer: {
            ...a,
            x1: pendingPoint.candleIndex,
            y1: pendingPoint.price,
            x2: pt.candleIndex,
            y2: pt.price,
          },
        }));
        setPendingPoint(null);
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">
            Редактор курса «Технический анализ»
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Добавляйте задания и отмечайте эталонные зоны, линии, свечи и сетки Фибоначчи прямо на графике.
          </p>
        </div>

        <Button onClick={handleSave} disabled={saving} className="gap-2">
          <Save className="h-4 w-4" />
          {saving ? 'Сохранение...' : 'Сохранить изменения'}
        </Button>
      </div>

      {savedMsg && (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" />
          {savedMsg}
        </div>
      )}

      {/* Funnel Analytics Summary */}
      {funnel && (
        <Card className="bg-slate-900/80 border-slate-800">
          <CardHeader className="pb-2 flex flex-row flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-emerald-400" />
              Воронка прохождения бесплатного курса ТА
            </CardTitle>
            <div className="flex items-center gap-3 text-xs font-mono">
              <span className="text-slate-300">Начали: <strong className="text-white">{funnel.totalLearners}</strong></span>
              <span className="text-emerald-400">Завершили все 8: <strong>{funnel.completedCourse}</strong></span>
            </div>
          </CardHeader>
          <CardContent className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
            {funnel.byModule.map((m) => (
              <div key={m.moduleId} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs">
                <div className="font-mono text-[10px] text-slate-500">Модуль {m.order}</div>
                <div className="font-mono font-bold text-white mt-0.5">
                  {m.passed} <span className="text-slate-500 font-normal">/ {m.started}</span>
                </div>
                <div className="text-[10px] text-emerald-400 truncate">сдали / начали</div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Modules List */}
        <div className="lg:col-span-3 space-y-2">
          {course.modules.map((m, idx) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setModIdx(idx);
                setTaskIdx(0);
                setPendingPoint(null);
              }}
              className={`w-full text-left p-3 rounded-xl border text-xs transition-colors ${
                idx === modIdx
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-white'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="font-semibold">
                {m.order}. {m.title}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Заданий: {m.tasks.length}
              </div>
            </button>
          ))}
        </div>

        {/* Task List + Visual Editor */}
        <div className="lg:col-span-9 space-y-4">
          {activeMod && (
            <Card>
              <CardHeader className="pb-3 flex flex-row items-center justify-between">
                <CardTitle className="text-base">
                  Модуль {activeMod.order}: {activeMod.title}
                </CardTitle>
                <Button size="sm" variant="outline" onClick={handleAddTask} className="gap-1.5 text-xs">
                  <Plus className="h-3.5 w-3.5" />
                  Добавить задание
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {activeMod.tasks.map((t, ti) => (
                    <div key={t.id} className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setTaskIdx(ti);
                          setPendingPoint(null);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs border ${
                          ti === taskIdx
                            ? 'bg-emerald-600/25 border-emerald-500/50 text-white'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        {ti + 1}. {TA_TASK_TYPE_LABELS[t.type]}
                      </button>
                      {activeMod.tasks.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteTask(ti)}
                          className="p-1 text-slate-500 hover:text-rose-400"
                          title="Удалить задание"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {activeTask && (
                  <div className="space-y-4 pt-3 border-t border-slate-800">
                    <div className="grid sm:grid-cols-2 gap-3">
                      <input
                        value={activeTask.title}
                        onChange={(e) => updateTask((t) => ({ ...t, title: e.target.value }))}
                        placeholder="Название задания"
                        className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-100"
                      />
                      <select
                        value={activeTask.type}
                        onChange={(e) =>
                          updateTask((t) => ({ ...t, type: e.target.value as TaTaskType }))
                        }
                        className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-100"
                      >
                        {Object.entries(TA_TASK_TYPE_LABELS).map(([k, lbl]) => (
                          <option key={k} value={k}>
                            {lbl}
                          </option>
                        ))}
                      </select>
                    </div>

                    <textarea
                      value={activeTask.instruction}
                      onChange={(e) => updateTask((t) => ({ ...t, instruction: e.target.value }))}
                      rows={2}
                      placeholder="Инструкция для клиента..."
                      className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-100"
                    />

                    <textarea
                      value={activeTask.explanation}
                      onChange={(e) => updateTask((t) => ({ ...t, explanation: e.target.value }))}
                      rows={2}
                      placeholder="Разбор / объяснение после проверки..."
                      className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-100"
                    />

                    {activeTask.type === 'number' && (
                      <div className="grid grid-cols-3 gap-3 text-xs">
                        <label className="space-y-1">
                          <span className="text-slate-400">Эталон</span>
                          <input
                            type="number"
                            step="any"
                            value={(activeTask.answer as TaNumberAnswer).value}
                            onChange={(e) =>
                              updateTask((t) => ({
                                ...t,
                                answer: {
                                  ...(t.answer as TaNumberAnswer),
                                  value: Number(e.target.value),
                                },
                              }))
                            }
                            className="w-full rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-1.5 text-white font-mono"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="text-slate-400">Допуск (±)</span>
                          <input
                            type="number"
                            step="any"
                            value={(activeTask.answer as TaNumberAnswer).tolerance}
                            onChange={(e) =>
                              updateTask((t) => ({
                                ...t,
                                answer: {
                                  ...(t.answer as TaNumberAnswer),
                                  tolerance: Number(e.target.value),
                                },
                              }))
                            }
                            className="w-full rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-1.5 text-white font-mono"
                          />
                        </label>
                      </div>
                    )}

                    {/* Visual Answer-Key Markup Directly on the Chart */}
                    {activeTask.chart && (
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Badge variant="outline" className="text-[11px] text-emerald-300 border-emerald-500/40">
                            Разметка эталона прямо на графике ({TA_TASK_TYPE_LABELS[activeTask.type]})
                          </Badge>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <input
                              value={importTicker}
                              onChange={(e) => setImportTicker(e.target.value.toUpperCase())}
                              placeholder="QQQ"
                              className="w-20 rounded-lg bg-slate-950 border border-slate-800 px-2 py-1 text-[11px] font-mono text-white uppercase"
                            />
                            <select
                              value={importInterval}
                              onChange={(e) => setImportInterval(e.target.value)}
                              className="rounded-lg bg-slate-950 border border-slate-800 px-2 py-1 text-[11px] text-slate-200"
                            >
                              <option value="1d">1D</option>
                              <option value="1h">1H</option>
                            </select>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={importing}
                              onClick={() => void handleImportCandles()}
                              className="h-7 text-[11px] gap-1"
                            >
                              {importing ? <Loader2 className="h-3 w-3 animate-spin" /> : <DownloadCloud className="h-3 w-3" />}
                              Загрузить свечи
                            </Button>
                          </div>
                        </div>
                        {pendingPoint && (
                          <span className="text-xs text-amber-300 font-mono block">
                            Первая точка: ${pendingPoint.price.toFixed(2)} — кликните вторую
                          </span>
                        )}
                        <InteractiveTaChart
                          chart={activeTask.chart}
                          tool={chartTool}
                          expectedMark={expectedMark}
                          pendingPoint={pendingPoint}
                          onChartClick={handleMarkupClick}
                        />
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
