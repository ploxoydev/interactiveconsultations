'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { CheckCircle2, Circle, Clock, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Module, ModuleProgress } from '@/types';

interface ModuleWithProgress extends Module {
  status: 'not_started' | 'in_progress' | 'done';
}

interface ModuleRoadmapProps {
  modules: ModuleWithProgress[];
  topicSlug: string;
}

const statusConfig = {
  done: {
    icon: CheckCircle2,
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10 border-emerald-500/30',
    label: 'Завершён',
  },
  in_progress: {
    icon: Circle,
    color: 'text-amber-400',
    bg: 'bg-amber-500/10 border-amber-500/30',
    label: 'В процессе',
  },
  not_started: {
    icon: Circle,
    color: 'text-slate-600',
    bg: 'bg-slate-800/50 border-slate-700',
    label: 'Не начат',
  },
};

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.07 } },
};
const item = {
  hidden: { opacity: 0, x: -16 },
  show: { opacity: 1, x: 0, transition: { duration: 0.3 } },
};

export function ModuleRoadmap({ modules, topicSlug }: ModuleRoadmapProps) {
  return (
    <motion.div
      className="relative"
      variants={container}
      initial="hidden"
      animate="show"
    >
      {/* Vertical line */}
      <div className="absolute left-5 top-6 bottom-6 w-0.5 bg-slate-800" />

      <div className="space-y-3">
        {modules.map((mod, idx) => {
          const cfg = statusConfig[mod.status];
          const Icon = cfg.icon;
          const isDone = mod.status === 'done';

          return (
            <motion.div key={mod.id} variants={item}>
              <Link href={`/app/${topicSlug}/${mod.slug}`}>
                <div className={cn(
                  'relative ml-10 rounded-xl border p-4 transition-all duration-200',
                  'hover:border-emerald-500/30 hover:bg-slate-900 cursor-pointer group',
                  mod.status === 'in_progress' ? 'border-amber-500/30 bg-amber-500/5' : 'border-slate-800 bg-slate-900/50'
                )}>
                  {/* Circle on the line */}
                  <div className={cn(
                    'absolute -left-[2.1rem] top-1/2 -translate-y-1/2 flex items-center justify-center',
                    'w-6 h-6 rounded-full border-2',
                    isDone ? 'bg-emerald-500 border-emerald-500' : cfg.bg
                  )}>
                    <Icon className={cn('h-3.5 w-3.5', isDone ? 'text-white' : cfg.color)} />
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-mono text-slate-500">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <h3 className={cn(
                          'text-sm font-medium leading-tight',
                          isDone ? 'text-slate-300' : 'text-slate-100'
                        )}>
                          {mod.title}
                        </h3>
                        {mod.status === 'in_progress' && (
                          <span className="text-[10px] text-amber-400 border border-amber-500/30 rounded-full px-1.5 py-0.5">
                            В процессе
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-500 line-clamp-1">{mod.summary}</p>
                    </div>
                    <div className="flex items-center gap-2 text-slate-500 flex-shrink-0">
                      <span className="text-[10px] flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {mod.estimated_minutes} мин.
                      </span>
                      <ChevronRight className="h-4 w-4 group-hover:text-emerald-400 transition-colors" />
                    </div>
                  </div>
                </div>
              </Link>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}
