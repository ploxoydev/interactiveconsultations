'use client';

import React, { useState } from 'react';
import { Save, Plus, Trash2, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  InteractiveTaChart,
  type ChartToolMode,
  type ChartUserMark,
} from '@/components/ta-course/interactive-chart';
import {
  TA_TASK_TYPE_LABELS,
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
}

export function AdminTaEditor({ initialCourse }: AdminTaEditorProps) {
  const [course, setCourse] = useState<TaCourseData>(initialCourse);
  const [modIdx, setModIdx] = useState(0);
  const [taskIdx, setTaskIdx] = useState(0);
  const [pendingPoint, setPendingPoint] = useState<{ candleIndex: number; price: number } | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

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
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Badge variant="outline" className="text-[11px] text-emerald-300 border-emerald-500/40">
                            Разметка эталона прямо на графике ({TA_TASK_TYPE_LABELS[activeTask.type]})
                          </Badge>
                          {pendingPoint && (
                            <span className="text-xs text-amber-300 font-mono">
                              Первая точка: ${pendingPoint.price.toFixed(2)} — кликните вторую
                            </span>
                          )}
                        </div>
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
