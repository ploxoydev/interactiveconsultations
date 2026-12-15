'use client';

import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { LogOut, Phone, Radio, BookOpen, Search, Briefcase, FolderKanban, CandlestickChart, History, BookMarked, Brain } from 'lucide-react';
import { createBrowserClient } from '@/lib/db/supabase-client';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { Profile } from '@/types';

interface HeaderProps {
  user: Profile;
  callLink?: string;
}

export function Header({ user, callLink }: HeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const supabase = createBrowserClient();

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push('/login');
  }

  const isWorkspace = pathname?.startsWith('/app/workspace');
  const isMarketLab = pathname?.startsWith('/app/market-lab');
  const isOptions = pathname?.startsWith('/app/options');
  const isReplay = pathname?.startsWith('/app/replay');
  const isJournal = pathname?.startsWith('/app/journal');
  const isSimulators = pathname?.startsWith('/app/simulators');
  const isHome = pathname === '/app' || pathname?.startsWith('/app/osnovy') || pathname?.startsWith('/app/optsionniy');
  const isScreener = pathname?.startsWith('/app/screener');
  const isPortfolio = pathname?.startsWith('/app/portfolio');

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-900/80 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-14 items-center justify-between gap-4">
          {/* Logo & Main Nav */}
          <div className="flex items-center gap-6">
            <Link
              href="/app"
              className="text-lg font-bold tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-400 hover:opacity-80 transition-opacity"
            >
              АЛЬФА
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              <Link
                href="/app/workspace"
                className={cn(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                  isWorkspace
                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                )}
              >
                <FolderKanban className="h-3.5 w-3.5" />
                Пространство
              </Link>
              <Link
                href="/app"
                className={cn(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                  isHome
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                )}
              >
                <BookOpen className="h-3.5 w-3.5" />
                Курсы
              </Link>

              <Link
                href="/app/screener"
                className={cn(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                  isScreener
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                )}
              >
                <Search className="h-3.5 w-3.5" />
                Скринер и Отчёты
              </Link>

              <Link
                href="/app/market-lab"
                className={cn(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                  isMarketLab
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                )}
              >
                <CandlestickChart className="h-3.5 w-3.5" />
                Market Lab
              </Link>

              <Link
                href="/app/portfolio"
                className={cn(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                  isPortfolio
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                )}
              >
                <Briefcase className="h-3.5 w-3.5" />
                Мой портфель
              </Link>

              <Link
                href="/app/options"
                className={cn(
                  'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors',
                  isOptions
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                )}
              >
                <CandlestickChart className="h-3.5 w-3.5" />
                Опционы
              </Link>

              <Link
                href="/app/replay"
                className={cn(
                  'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors',
                  isReplay
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                )}
              >
                <History className="h-3.5 w-3.5" />
                Replay
              </Link>

              <Link
                href="/app/journal"
                className={cn(
                  'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors',
                  isJournal
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                )}
              >
                <BookMarked className="h-3.5 w-3.5" />
                Журнал
              </Link>

              <Link
                href="/app/simulators"
                className={cn(
                  'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors',
                  isSimulators
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                )}
              >
                <Brain className="h-3.5 w-3.5" />
                Кейсы
              </Link>
            </nav>
          </div>

          {/* Right side */}
          <div className="flex items-center gap-3">
            {user.role === 'admin' && (
              <>
                <Link
                  href="/admin/clients"
                  className="hidden sm:flex items-center gap-1.5 text-xs text-emerald-400 hover:text-emerald-300 font-medium whitespace-nowrap transition-colors"
                >
                  Админ-панель
                </Link>
                <Link
                  href="/admin/sessions"
                  className="hidden sm:flex items-center gap-1.5 text-xs text-slate-400 hover:text-emerald-400 whitespace-nowrap transition-colors"
                >
                  <Radio className="h-3.5 w-3.5" />
                  Сессии
                </Link>
              </>
            )}
            {callLink && (
              <a
                href={callLink}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:flex items-center gap-1.5 text-xs text-slate-400 hover:text-emerald-400 transition-colors"
              >
                <Phone className="h-3.5 w-3.5" />
                Звонок
              </a>
            )}
            <div className="flex items-center gap-2">
              <Avatar name={user.full_name || user.email} size="sm" />
              <span className="hidden sm:block text-sm text-slate-300 max-w-[120px] truncate">
                {user.full_name || user.email}
              </span>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleLogout}
              title="Выйти"
              className="text-slate-400 hover:text-rose-400"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}
