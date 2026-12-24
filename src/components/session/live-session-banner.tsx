'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Radio, ArrowRight } from 'lucide-react';
import type { LiveSession } from '@/types';

const TOPIC_META: Record<string, { title: string; slug: string; firstModule: string }> = {
  topic_1: {
    title: 'Основы инвестирования',
    slug: 'osnovy-investirovaniya',
    firstModule: 'zachem-investirovat',
  },
  topic_2: {
    title: 'Дейтрейдинг опционами: 0–1 DTE',
    slug: 'optsionniy-treyding',
    firstModule: 'vvedenie-0-1-dte',
  },
};

export function LiveSessionBanner({ userRole }: { userRole: 'admin' | 'client' }) {
  const searchParams = useSearchParams();
  const currentSessionParam = searchParams.get('session');
  const [activeSession, setActiveSession] = useState<LiveSession | null>(null);

  useEffect(() => {
    if (userRole === 'admin') return;

    let cancelled = false;
    const poll = async () => {
      try {
        const res = await fetch('/api/sessions', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        const sessions: LiveSession[] = Array.isArray(data.sessions) ? data.sessions : [];
        const live = sessions.find((s) => s.status === 'active') ?? null;
        if (!cancelled) setActiveSession(live);
      } catch {
        // ignore network hiccups
      }
    };

    void poll();
    const timer = window.setInterval(() => {
      void poll();
    }, 5000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [userRole]);

  // Hide for admin or when already inside the same live session
  if (!activeSession || currentSessionParam === activeSession.id) return null;

  const meta = TOPIC_META[activeSession.topic_id] ?? TOPIC_META.topic_1;
  const joinHref = `/app/${meta.slug}/${meta.firstModule}?session=${activeSession.id}`;

  return (
    <div className="bg-emerald-950/80 border-b border-emerald-500/40 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs sm:text-sm text-emerald-100">
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-500/20 border border-emerald-500/40">
            <Radio className="h-3.5 w-3.5 text-emerald-400 animate-pulse" />
          </span>
          <span>
            Консультант начал живую сессию по курсу{' '}
            <strong className="text-white">«{meta.title}»</strong>
          </span>
        </div>
        <Link
          href={joinHref}
          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition-colors shadow-sm"
        >
          Подключиться к сессии
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
