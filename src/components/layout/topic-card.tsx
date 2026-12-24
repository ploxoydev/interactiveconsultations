'use client';

import Link from 'next/link';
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
      <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-[#232c38] bg-[#11161d] p-6 text-center min-h-[156px]">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#232c38] bg-[#171e27]">
          <Lock className="h-5 w-5 text-[#8494a7]" />
        </div>
        <div className="space-y-1">
          <h3 className="text-base font-medium text-slate-200">{topic.title}</h3>
          <p className="text-sm text-[#8494a7]">
            Откроется после подтверждения оплаты
          </p>
        </div>
      </div>
    );
  }

  const href = continueModuleSlug
    ? `/app/${topic.slug}/${continueModuleSlug}`
    : `/app/${topic.slug}`;

  return (
    <Link
      href={href}
      className="group flex items-start justify-between gap-5 rounded-xl border border-[#232c38] bg-[#11161d] p-6 transition-colors duration-150 hover:border-[#323f50] hover:bg-[#171e27]/60"
    >
      <div className="flex-1 min-w-0 flex flex-col justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-slate-100 leading-snug">
            {topic.title}
          </h3>
          {topic.description && (
            <p className="mt-1.5 text-sm text-[#b6c2d1] line-clamp-2 leading-relaxed">
              {topic.description}
            </p>
          )}
        </div>
        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-400 group-hover:text-emerald-300 transition-colors">
          {progress > 0 ? 'Продолжить' : 'Начать'}
          <ArrowRight className="h-4 w-4 shrink-0" />
        </span>
      </div>
      <div className="shrink-0">
        <ProgressRing value={progress} size={64} />
      </div>
    </Link>
  );
}
