'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Lock,
  CheckCircle2,
  BookOpen,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { InteractiveTaChart } from './interactive-chart';
import { TaTaskRunner } from './task-runner';
import type { TaCourseData } from '@/types/ta-course';
import type { TaModuleProgressMap } from '@/lib/ta-course/store';

interface TaCoursePlayerProps {
  course: TaCourseData;
  initialProgress: TaModuleProgressMap;
  isAdmin: boolean;
}

const LOCAL_STORAGE_KEY = 'alpha_ta_course_progress_v1';

export function TaCoursePlayer({ course, initialProgress, isAdmin }: TaCoursePlayerProps) {
  const [progress, setProgress] = useState<TaModuleProgressMap>(initialProgress);
  const [activeModIdx, setActiveModIdx] = useState(0);
  const [activeTaskIdx, setActiveTaskIdx] = useState(0);

  // Merge localStorage backup on mount (so nothing is ever lost)
  useEffect(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as {
          progress?: TaModuleProgressMap;
          lastModIdx?: number;
          lastTaskIdx?: number;
        };
        if (parsed.progress && Object.keys(initialProgress).length === 0) {
          setProgress(parsed.progress);
        }
        if (typeof parsed.lastModIdx === 'number' && parsed.lastModIdx < course.modules.length) {
          setActiveModIdx(parsed.lastModIdx);
        }
        if (typeof parsed.lastTaskIdx === 'number') {
          setActiveTaskIdx(parsed.lastTaskIdx);
        }
      }
    } catch {
      // ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        LOCAL_STORAGE_KEY,
        JSON.stringify({ progress, lastModIdx: activeModIdx, lastTaskIdx: activeTaskIdx })
      );
    } catch {
      // ignore
    }
  }, [progress, activeModIdx, activeTaskIdx]);

  const isModuleUnlocked = (idx: number) => {
    if (isAdmin || idx === 0) return true;
    const prevMod = course.modules[idx - 1];
    if (!prevMod) return true;
    const prevProg = progress[prevMod.id];
    return Boolean(prevProg?.passed || (prevProg?.scorePct ?? 0) >= (prevMod.passScorePct || 70));
  };

  const activeModule = course.modules[activeModIdx] ?? course.modules[0];
  const activeTask = activeModule?.tasks[activeTaskIdx] ?? activeModule?.tasks[0];
  const activeModProg = progress[activeModule.id];

  const overallStats = useMemo(() => {
    const passedCount = course.modules.filter((m) => progress[m.id]?.passed).length;
    const pct = Math.round((passedCount / Math.max(1, course.modules.length)) * 100);
    return { passedCount, total: course.modules.length, pct };
  }, [course.modules, progress]);

  const handleTaskResult = async (correct: boolean) => {
    if (!activeTask) return;

    // Optimistic local update
    setProgress((prev) => {
      const mod = prev[activeModule.id]
        ? { ...prev[activeModule.id], answers: { ...prev[activeModule.id].answers } }
        : { answers: {}, scorePct: 0, passed: false };
      mod.answers[activeTask.id] = { correct, updatedAt: new Date().toISOString() };
      const correctCount = Object.values(mod.answers).filter((a) => a.correct).length;
      mod.scorePct = Math.round((correctCount / Math.max(1, activeModule.tasks.length)) * 100);
      mod.passed = mod.passed || mod.scorePct >= (activeModule.passScorePct || 70);
      return { ...prev, [activeModule.id]: mod };
    });

    try {
      const res = await fetch('/api/ta-course/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          moduleId: activeModule.id,
          taskId: activeTask.id,
          correct,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.progress) setProgress(data.progress);
      }
    } catch {
      // keep optimistic update
    }
  };

  const goToModule = (idx: number) => {
    if (!isModuleUnlocked(idx)) return;
    setActiveModIdx(idx);
    setActiveTaskIdx(0);
  };

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Free Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/app"
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Личный кабинет
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl lg:text-3xl font-bold text-slate-100">{course.title}</h1>
            <Badge className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
              <Sparkles className="h-3 w-3 mr-1" />
              Бесплатно для всех
            </Badge>
          </div>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">{course.description}</p>
        </div>

        <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800">
          <Trophy className="h-5 w-5 text-emerald-400" />
          <div>
            <div className="text-xs text-slate-400">Пройдено модулей</div>
            <div className="text-sm font-mono font-bold text-white">
              {overallStats.passedCount} / {overallStats.total} ({overallStats.pct}%)
            </div>
          </div>
        </div>
      </div>

      {/* Completion Certificate / Marketing CTA when all 8 modules are passed */}
      {overallStats.passedCount >= overallStats.total && overallStats.total > 0 && (
        <div className="rounded-2xl border border-emerald-500/50 bg-gradient-to-r from-emerald-950/60 via-slate-900 to-cyan-950/40 p-6 flex flex-wrap items-center justify-between gap-4 shadow-xl">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
              <Trophy className="h-4 w-4 text-amber-300" />
              Курс полностью пройден · 100%
            </div>
            <h2 className="text-xl font-bold text-white">
              Поздравляем! Вы прошли «Практикум технического анализа»
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Переходите к основным программам («Основы инвестирования» и «Дейтрейдинг опционами: 0–1 DTE»), ведите реальный торговый журнал или запишитесь на индивидуальную консультацию с разбором ваших сделок.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link href="/app/journal">
              <Button variant="outline" size="sm" className="text-xs">
                Открыть торговый журнал
              </Button>
            </Link>
            <Link href="/app/workspace">
              <Button size="sm" className="text-xs gap-1.5">
                К консультации и программам
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left Sidebar: 8 Modules with 70% Unlock Gate */}
        <aside className="lg:col-span-4 space-y-2.5">
          {course.modules.map((mod, idx) => {
            const unlocked = isModuleUnlocked(idx);
            const prog = progress[mod.id];
            const active = idx === activeModIdx;

            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => goToModule(idx)}
                disabled={!unlocked}
                className={`w-full text-left p-3.5 rounded-xl border transition-all ${
                  active
                    ? 'bg-emerald-500/15 border-emerald-500/50 text-white'
                    : unlocked
                      ? 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700'
                      : 'bg-slate-950/60 border-slate-800/60 text-slate-500 opacity-70 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 shrink-0">
                      {String(mod.order).padStart(2, '0')}
                    </span>
                    <span className="text-xs font-semibold truncate">{mod.title}</span>
                  </div>
                  {prog?.passed ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  ) : !unlocked ? (
                    <Lock className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                  ) : (
                    <span className="text-[11px] font-mono text-slate-400 shrink-0">
                      {prog?.scorePct ?? 0}%
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{mod.summary}</p>
                {!unlocked && (
                  <div className="text-[10px] text-amber-400/90 mt-1.5">
                    Откроется после ≥ 70% в модуле {idx}
                  </div>
                )}
              </button>
            );
          })}
        </aside>

        {/* Main Lesson Area */}
        <div className="lg:col-span-8 space-y-6">
          {/* 1. Short Theory */}
          <Card className="bg-slate-900/80 border-slate-800">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-lg flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-emerald-400" />
                  Модуль {activeModule.order}. {activeModule.title}
                </CardTitle>
                <span className="text-xs font-mono text-slate-400">
                  Результат: {activeModProg?.scorePct ?? 0}% (нужно ≥ {activeModule.passScorePct || 70}%)
                </span>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <ul className="space-y-2 text-sm text-slate-300 leading-relaxed list-disc pl-5">
                {activeModule.theory.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>

              {/* 2. Chart Example */}
              {activeModule.exampleChart && (
                <div className="space-y-2 pt-2">
                  <div className="text-xs font-semibold text-emerald-400 uppercase tracking-wide">
                    Пример на графике
                  </div>
                  <p className="text-xs text-slate-400">{activeModule.exampleNote}</p>
                  <InteractiveTaChart chart={activeModule.exampleChart} tool="none" height={240} />
                </div>
              )}
            </CardContent>
          </Card>

          {/* 3. Interactive Tasks */}
          <Card className="bg-slate-900/80 border-slate-800">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-sm">
                  Интерактивное задание {activeTaskIdx + 1} из {activeModule.tasks.length}
                </CardTitle>
                <div className="flex flex-wrap gap-1.5">
                  {activeModule.tasks.map((t, idx) => {
                    const ans = activeModProg?.answers?.[t.id];
                    const active = idx === activeTaskIdx;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setActiveTaskIdx(idx)}
                        className={`w-7 h-7 rounded-lg text-xs font-mono font-bold border transition-colors ${
                          active
                            ? 'bg-emerald-600 border-emerald-400 text-white'
                            : ans?.correct
                              ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                              : ans && !ans.correct
                                ? 'bg-rose-500/20 border-rose-500/40 text-rose-300'
                                : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-600'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              {activeTask && (
                <TaTaskRunner
                  task={activeTask}
                  hideHints={activeModule.hideHints}
                  previouslyPassed={Boolean(activeModProg?.answers?.[activeTask.id]?.correct)}
                  onResult={handleTaskResult}
                />
              )}

              {/* Task & Module Navigation */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-800">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={activeTaskIdx === 0}
                  onClick={() => setActiveTaskIdx((i) => Math.max(0, i - 1))}
                  className="gap-1.5 text-xs"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Предыдущее задание
                </Button>

                {activeTaskIdx < activeModule.tasks.length - 1 ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setActiveTaskIdx((i) => i + 1)}
                    className="gap-1.5 text-xs"
                  >
                    Следующее задание
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                ) : activeModIdx < course.modules.length - 1 ? (
                  <Button
                    type="button"
                    size="sm"
                    disabled={!isModuleUnlocked(activeModIdx + 1)}
                    onClick={() => goToModule(activeModIdx + 1)}
                    className="gap-1.5 text-xs"
                  >
                    {isModuleUnlocked(activeModIdx + 1) ? (
                      <>
                        К следующему модулю
                        <ArrowRight className="h-3.5 w-3.5" />
                      </>
                    ) : (
                      <>
                        <Lock className="h-3.5 w-3.5" />
                        Нужно ≥ 70% для перехода
                      </>
                    )}
                  </Button>
                ) : null}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
