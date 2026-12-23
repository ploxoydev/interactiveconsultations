'use client';

/**
 * ClientProgressSidebar — left vertical roadmap sidebar for client module view.
 * Accurately replicates the master roadmap design:
 * - Top status: "Выполнено X из Y модулей" with filled gradient progress bar
 * - Dedicated vertical timeline spine on the left with concentric target rings (◎)
 * - Neon green line fill for completed segments
 * - Modular rounded cards with number badge, title, time estimate, and summary text
 */
import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Clock, ChevronRight, Lock, BookOpen, ChevronDown, ChevronUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Module, ModuleStatus } from '@/types';

interface ClientProgressSidebarProps {
  modules: Module[];
  currentModuleSlug: string;
  topicSlug: string;
  isLocked?: boolean;
  progressByModuleId?: Record<string, ModuleStatus>;
}

export function ClientProgressSidebar({
  modules,
  currentModuleSlug,
  topicSlug,
  isLocked = false,
  progressByModuleId = {},
}: ClientProgressSidebarProps) {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session');

  // Server-backed module progress map (updated immediately via custom event)
  const [statusMap, setStatusMap] = useState<Record<string, ModuleStatus>>(progressByModuleId);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  useEffect(() => {
    setStatusMap(progressByModuleId);
  }, [progressByModuleId]);

  useEffect(() => {
    function handleProgressUpdated(e: Event) {
      const detail = (e as CustomEvent<{ moduleId: string; status: ModuleStatus }>).detail;
      if (!detail?.moduleId || !detail?.status) return;
      setStatusMap((prev) => {
        // Never downgrade a completed module visually
        if (prev[detail.moduleId] === 'done' && detail.status === 'in_progress') {
          return prev;
        }
        return { ...prev, [detail.moduleId]: detail.status };
      });
    }

    window.addEventListener('alpha:progress-updated', handleProgressUpdated);
    return () => window.removeEventListener('alpha:progress-updated', handleProgressUpdated);
  }, []);

  const currentIdx = useMemo(() => {
    return modules.findIndex((m) => m.slug === currentModuleSlug);
  }, [modules, currentModuleSlug]);

  // Determine real state for each module from saved server progress
  const modulesWithState = useMemo(() => {
    return modules.map((mod) => {
      const status = statusMap[mod.id] ?? 'not_started';
      const isDone = status === 'done';
      const isInProgress = status === 'in_progress';
      const isCurrent = mod.slug === currentModuleSlug;

      return {
        ...mod,
        isDone,
        isInProgress,
        isCurrent,
        isUpcoming: !isDone && !isInProgress && !isCurrent,
      };
    });
  }, [modules, statusMap, currentModuleSlug]);

  const completedCount = modulesWithState.filter((m) => m.isDone).length;
  const progressPct = Math.round((completedCount / (modules.length || 1)) * 100);

  const sessionQuery = sessionId ? `?session=${sessionId}` : '';

  return (
    <aside className="w-full lg:w-[370px] shrink-0">
      {/* Mobile Toggle Button (< lg) */}
      <div className="lg:hidden mb-4">
        <button
          onClick={() => setIsMobileOpen((prev) => !prev)}
          className="w-full flex items-center justify-between p-3.5 rounded-2xl border border-slate-800 bg-slate-900/90 backdrop-blur-md text-left shadow-lg"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
              <BookOpen className="h-4 w-4 text-emerald-400" />
            </div>
            <div>
              <span className="text-xs font-semibold text-slate-200 block">
                Модуль {currentIdx + 1} из {modules.length}
              </span>
              <span className="text-[11px] text-slate-400">
                Выполнено {completedCount} из {modules.length} ({progressPct}%)
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold text-emerald-400">
              {progressPct}%
            </span>
            {isMobileOpen ? (
              <ChevronUp className="h-4 w-4 text-slate-400" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-400" />
            )}
          </div>
        </button>
      </div>

      {/* Main Container: Collapsible on mobile, sticky on desktop */}
      <div
        className={cn(
          'bg-slate-950/80 backdrop-blur-xl border border-slate-800/80 rounded-2xl p-4 lg:p-5 shadow-2xl transition-all',
          'lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto custom-scrollbar',
          !isMobileOpen && 'hidden lg:block'
        )}
      >
        {/* Top Header: Matching exact design "Выполнено X из Y модулей" */}
        <div className="mb-5 pb-4 border-b border-slate-800/70">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-xs font-medium text-slate-400 tracking-wide">
              Выполнено <span className="text-slate-100 font-semibold">{completedCount}</span> из {modules.length} модулей
            </h2>
            <span className="text-xs font-mono font-bold text-emerald-400">
              {progressPct}%
            </span>
          </div>

          {/* Filled Progress Bar */}
          <div className="h-1.5 w-full bg-slate-800/90 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-300 rounded-full transition-all duration-500 ease-out shadow-[0_0_10px_rgba(16,185,129,0.5)]"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Roadmap: Vertical continuous spine + concentric rings (◎) + card list */}
        <div className="space-y-3">
          {modulesWithState.map((mod, idx) => {
            const isLast = idx === modulesWithState.length - 1;
            // The segment line going downwards from this node is green if this node is done
            const isSegmentCompleted = mod.isDone;

            const card = (
              <div
                className={cn(
                  'group flex-1 min-w-0 p-3.5 rounded-2xl border transition-all duration-200 text-left',
                  mod.isCurrent &&
                    'border-emerald-500/60 bg-emerald-950/20 shadow-lg shadow-emerald-950/40 ring-1 ring-emerald-500/30',
                  mod.isDone && !mod.isCurrent &&
                    'border-slate-800/80 bg-slate-900/40 hover:border-slate-700 hover:bg-slate-900/70',
                  mod.isUpcoming &&
                    'border-slate-800/50 bg-slate-900/20 opacity-75 hover:opacity-100 hover:border-slate-700/70 hover:bg-slate-900/40'
                )}
              >
                {/* Header row: [01] Title ......... ⏱ 15 мин. > */}
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={cn(
                        'text-[11px] font-mono font-semibold px-1.5 py-0.5 rounded border transition-colors',
                        mod.isCurrent
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : mod.isDone
                            ? 'bg-slate-800/80 text-emerald-400 border-emerald-500/30'
                            : 'bg-slate-800/60 text-slate-400 border-slate-700/50'
                      )}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <h3
                      className={cn(
                        'text-xs font-semibold truncate leading-tight transition-colors',
                        mod.isCurrent
                          ? 'text-white'
                          : mod.isDone
                            ? 'text-slate-200 group-hover:text-white'
                            : 'text-slate-400 group-hover:text-slate-200'
                      )}
                    >
                      {mod.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 text-slate-500 text-[11px]">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3 text-slate-500" />
                      {mod.estimated_minutes} мин.
                    </span>
                    {isLocked ? (
                      <Lock className="h-3 w-3 text-amber-400/80 ml-0.5" />
                    ) : (
                      <ChevronRight
                        className={cn(
                          'h-3.5 w-3.5 transition-transform duration-200',
                          mod.isCurrent
                            ? 'text-emerald-400'
                            : 'text-slate-600 group-hover:text-slate-300 group-hover:translate-x-0.5'
                        )}
                      />
                    )}
                  </div>
                </div>

                {/* Second row: Summary / description text */}
                <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                  {mod.summary}
                </p>

                {/* Status footer pill */}
                <div className="mt-2 flex items-center gap-2">
                  {mod.isDone && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      Пройден
                    </span>
                  )}
                  {!mod.isDone && mod.isInProgress && !mod.isCurrent && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                      В процессе
                    </span>
                  )}
                  {mod.isCurrent && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-300 bg-emerald-500/20 px-2 py-0.5 rounded-full border border-emerald-500/40">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                      Текущий
                    </span>
                  )}
                </div>
              </div>
            );

            return (
              <div key={mod.id} className="relative flex items-stretch gap-3">
                {/* Left Column: Spine & Concentric Target Ring (◎) */}
                <div className="relative flex flex-col items-center shrink-0 w-6 pt-3.5">
                  {/* Concentric Circle Node ◎ */}
                  <div
                    className={cn(
                      'relative z-10 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all duration-300',
                      mod.isDone
                        ? 'border-emerald-400 bg-slate-950 shadow-[0_0_10px_rgba(16,185,129,0.4)]'
                        : mod.isCurrent
                          ? 'border-emerald-400 bg-slate-950 ring-4 ring-emerald-500/25 shadow-[0_0_12px_rgba(16,185,129,0.6)]'
                          : 'border-slate-700 bg-slate-950'
                    )}
                  >
                    {/* Inner concentric ring / bullseye dot */}
                    <div
                      className={cn(
                        'w-2 h-2 rounded-full transition-all duration-300',
                        mod.isDone
                          ? 'bg-emerald-400 shadow-[0_0_6px_#34d399]'
                          : mod.isCurrent
                            ? 'bg-emerald-400 animate-pulse'
                            : 'bg-slate-700'
                      )}
                    />
                  </div>

                  {/* Vertical connecting line going to next item */}
                  {!isLast && (
                    <div
                      className={cn(
                        'absolute top-[28px] bottom-[-16px] w-[2px] transition-colors duration-300',
                        isSegmentCompleted
                          ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]'
                          : 'bg-slate-800'
                      )}
                    />
                  )}
                </div>

                {/* Right Column: Clickable or Static Module Card */}
                {isLocked || mod.isCurrent ? (
                  <div className="flex-1 min-w-0 cursor-default select-none">
                    {card}
                  </div>
                ) : (
                  <Link
                    href={`/app/${topicSlug}/${mod.slug}${sessionQuery}`}
                    onClick={() => setIsMobileOpen(false)}
                    className="flex-1 min-w-0 block"
                  >
                    {card}
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
