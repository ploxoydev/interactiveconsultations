'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Lock, ArrowRight } from 'lucide-react';
import { ProgressRing } from './progress-ring';
import type { Topic } from '@/types';

interface TopicCardProps {
  topic: Topic;
  entitled: boolean;
  progress: number;        // 0-100
  continueModuleSlug?: string;
}

export function TopicCard({ topic, entitled, progress, continueModuleSlug }: TopicCardProps) {
  if (!entitled) {
    return (
      <div className="relative rounded-xl border border-slate-800 bg-slate-900/50 p-6 overflow-hidden">
        <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-[2px] flex flex-col items-center justify-center gap-3 z-10">
          <div className="rounded-full bg-slate-800 p-3">
            <Lock className="h-6 w-6 text-slate-400" />
          </div>
          <p className="text-sm text-slate-400 text-center px-4">
            Откроется после подтверждения оплаты
          </p>
        </div>
        <div className="opacity-30 blur-[1px] select-none pointer-events-none">
          <div className="h-4 w-32 bg-slate-700 rounded mb-3" />
          <div className="h-3 w-48 bg-slate-800 rounded mb-2" />
          <div className="h-3 w-40 bg-slate-800 rounded" />
        </div>
      </div>
    );
  }

  const href = continueModuleSlug
    ? `/app/${topic.slug}/${continueModuleSlug}`
    : `/app/${topic.slug}`;

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      transition={{ duration: 0.2 }}
      className="group relative rounded-xl border border-slate-800 bg-slate-900/50 p-6 overflow-hidden hover:border-emerald-500/30 transition-colors"
    >
      {/* Glow on hover */}
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-transparent rounded-xl" />
      </div>

      <div className="relative z-10 flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-slate-100 text-lg leading-tight">{topic.title}</h3>
          {topic.description && (
            <p className="mt-1.5 text-sm text-slate-400 line-clamp-2">{topic.description}</p>
          )}
          <Link
            href={href}
            className="mt-4 inline-flex items-center gap-1.5 text-sm text-emerald-400 hover:text-emerald-300 font-medium transition-colors group/link"
          >
            {progress > 0 ? 'Продолжить' : 'Начать'}
            <ArrowRight className="h-3.5 w-3.5 group-hover/link:translate-x-0.5 transition-transform" />
          </Link>
        </div>
        <ProgressRing value={progress} size={72} />
      </div>
    </motion.div>
  );
}
