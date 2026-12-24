'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import * as Dialog from '@radix-ui/react-dialog';
import {
  LogOut,
  Phone,
  Radio,
  BookOpen,
  Search,
  Briefcase,
  FolderKanban,
  CandlestickChart,
  History,
  BookMarked,
  Brain,
  ChevronDown,
  Menu,
  X,
  Shield,
  SlidersHorizontal,
} from 'lucide-react';
import { createBrowserClient } from '@/lib/db/supabase-client';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/theme/theme-toggle';
import { cn } from '@/lib/utils';
import type { Profile } from '@/types';

interface HeaderProps {
  user: Profile;
  callLink?: string;
}

const ANALYSIS_ITEMS = [
  { href: '/app/screener', label: 'Скринер и Отчёты', desc: 'Мультипликаторы и 10-K', icon: Search },
  { href: '/app/market-lab', label: 'Market Lab', desc: 'Графики TradingView и уровни', icon: CandlestickChart },
  { href: '/app/options', label: 'Опционы', desc: 'Цепочки и конструктор стратегий', icon: SlidersHorizontal },
];

const PRACTICE_ITEMS = [
  { href: '/app/portfolio', label: 'Мой портфель', desc: 'Позиции, P&L и симулятор', icon: Briefcase },
  { href: '/app/journal', label: 'Журнал', desc: 'Сделки, календарь и ошибки', icon: BookMarked },
  { href: '/app/replay', label: 'Replay', desc: 'Тренировка на истории рынка', icon: History },
  { href: '/app/simulators', label: 'Кейсы', desc: 'Практические сценарии', icon: Brain },
];

export function Header({ user, callLink }: HeaderProps) {
  const router = useRouter();
  const pathname = usePathname() ?? '';
  const supabase = createBrowserClient();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push('/login');
  }

  const isWorkspace = pathname.startsWith('/app/workspace');
  const isCourses =
    pathname === '/app' ||
    pathname.startsWith('/app/osnovy') ||
    pathname.startsWith('/app/optsionniy') ||
    pathname.startsWith('/app/tehanaliz');
  const isAnalysisActive = ANALYSIS_ITEMS.some((item) => pathname.startsWith(item.href));
  const isPracticeActive = PRACTICE_ITEMS.some((item) => pathname.startsWith(item.href));

  const navLinkClass = (active: boolean) =>
    cn(
      'inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors duration-150 cursor-pointer',
      active
        ? 'bg-[#171e27] text-slate-100 border border-[#323f50]'
        : 'text-[#b6c2d1] border border-transparent hover:text-slate-100 hover:bg-[#171e27]/70'
    );

  const dropdownContentClass =
    'z-50 min-w-[260px] rounded-xl border border-[#323f50] bg-[#11161d] p-1.5 shadow-xl shadow-black/40';

  const dropdownItemClass = (active: boolean) =>
    cn(
      'flex items-start gap-3 rounded-lg px-3 py-2 text-sm outline-none transition-colors cursor-pointer',
      active
        ? 'bg-[#171e27] text-slate-100'
        : 'text-[#b6c2d1] hover:bg-[#171e27] hover:text-slate-100 focus:bg-[#171e27] focus:text-slate-100'
    );

  return (
    <header className="sticky top-0 z-40 border-b border-[#232c38] bg-[#11161d]">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="flex h-14 items-center justify-between gap-4">
          {/* Left: Logo + Primary Nav */}
          <div className="flex items-center gap-6 min-w-0">
            <Link
              href="/app"
              className="shrink-0 whitespace-nowrap text-base font-semibold tracking-[0.18em] text-slate-100 hover:text-white transition-colors"
            >
              АЛЬФА
            </Link>

            <nav aria-label="Основная навигация" className="hidden lg:flex items-center gap-1">
              <Link href="/app/workspace" className={navLinkClass(isWorkspace)}>
                <FolderKanban className="h-4 w-4 shrink-0 text-[#8494a7]" />
                <span>Пространство</span>
              </Link>

              <Link href="/app" className={navLinkClass(isCourses)}>
                <BookOpen className="h-4 w-4 shrink-0 text-[#8494a7]" />
                <span>Курсы</span>
              </Link>

              {/* Анализ dropdown */}
              <DropdownMenu.Root>
                <DropdownMenu.Trigger asChild>
                  <button type="button" className={navLinkClass(isAnalysisActive)}>
                    <span>Анализ</span>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#8494a7]" />
                  </button>
                </DropdownMenu.Trigger>
                <DropdownMenu.Portal>
                  <DropdownMenu.Content align="start" sideOffset={8} className={dropdownContentClass}>
                    {ANALYSIS_ITEMS.map(({ href, label, desc, icon: Icon }) => {
                      const active = pathname.startsWith(href);
                      return (
                        <DropdownMenu.Item key={href} asChild>
                          <Link href={href} className={dropdownItemClass(active)}>
                            <Icon className={cn('h-4 w-4 shrink-0 mt-0.5', active ? 'text-emerald-400' : 'text-[#8494a7]')} />
                            <div className="min-w-0">
                              <div className="font-medium leading-tight text-slate-100">{label}</div>
                              <div className="text-xs text-[#8494a7] mt-0.5">{desc}</div>
                            </div>
                          </Link>
                        </DropdownMenu.Item>
                      );
                    })}
                  </DropdownMenu.Content>
                </DropdownMenu.Portal>
              </DropdownMenu.Root>

              {/* Практика dropdown */}
              <DropdownMenu.Root>
                <DropdownMenu.Trigger asChild>
                  <button type="button" className={navLinkClass(isPracticeActive)}>
                    <span>Практика</span>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#8494a7]" />
                  </button>
                </DropdownMenu.Trigger>
                <DropdownMenu.Portal>
                  <DropdownMenu.Content align="start" sideOffset={8} className={dropdownContentClass}>
                    {PRACTICE_ITEMS.map(({ href, label, desc, icon: Icon }) => {
                      const active = pathname.startsWith(href);
                      return (
                        <DropdownMenu.Item key={href} asChild>
                          <Link href={href} className={dropdownItemClass(active)}>
                            <Icon className={cn('h-4 w-4 shrink-0 mt-0.5', active ? 'text-emerald-400' : 'text-[#8494a7]')} />
                            <div className="min-w-0">
                              <div className="font-medium leading-tight text-slate-100">{label}</div>
                              <div className="text-xs text-[#8494a7] mt-0.5">{desc}</div>
                            </div>
                          </Link>
                        </DropdownMenu.Item>
                      );
                    })}
                  </DropdownMenu.Content>
                </DropdownMenu.Portal>
              </DropdownMenu.Root>
            </nav>
          </div>

          {/* Right: Admin, Call, Profile, Logout, Mobile menu */}
          <div className="flex items-center gap-2 shrink-0">
            {user.role === 'admin' && (
              <DropdownMenu.Root>
                <DropdownMenu.Trigger asChild>
                  <button
                    type="button"
                    className="hidden sm:inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-[#323f50] bg-[#171e27] px-3 py-1.5 text-sm font-medium text-slate-100 hover:bg-[#232c38] transition-colors cursor-pointer"
                  >
                    <Shield className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    <span>Админ</span>
                    <ChevronDown className="h-3.5 w-3.5 text-[#8494a7] shrink-0" />
                  </button>
                </DropdownMenu.Trigger>
                <DropdownMenu.Portal>
                  <DropdownMenu.Content align="end" sideOffset={8} className={cn(dropdownContentClass, 'min-w-[210px]')}>
                    <DropdownMenu.Item asChild>
                      <Link href="/admin/clients" className={dropdownItemClass(pathname.startsWith('/admin/clients'))}>
                        <Shield className="h-4 w-4 text-[#8494a7] shrink-0 mt-0.5" />
                        <span>Админ-панель</span>
                      </Link>
                    </DropdownMenu.Item>
                    <DropdownMenu.Item asChild>
                      <Link href="/admin/sessions" className={dropdownItemClass(pathname.startsWith('/admin/sessions'))}>
                        <Radio className="h-4 w-4 text-[#8494a7] shrink-0 mt-0.5" />
                        <span>Живые сессии</span>
                      </Link>
                    </DropdownMenu.Item>
                  </DropdownMenu.Content>
                </DropdownMenu.Portal>
              </DropdownMenu.Root>
            )}

            {callLink && (
              <a
                href={callLink}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg px-2.5 py-1.5 text-sm text-[#b6c2d1] hover:text-slate-100 hover:bg-[#171e27] transition-colors"
              >
                <Phone className="h-4 w-4 shrink-0" />
                <span>Звонок</span>
              </a>
            )}

            <div className="hidden sm:flex items-center gap-2 pl-2 ml-1 border-l border-[#232c38] min-w-0">
              <Avatar name={user.full_name || user.email} size="sm" />
              <span className="hidden xl:block text-sm text-slate-200 max-w-[140px] truncate whitespace-nowrap">
                {user.full_name || user.email}
              </span>
            </div>

            <ThemeToggle className="hidden sm:inline-flex" />

            <Button
              variant="ghost"
              size="icon"
              onClick={handleLogout}
              title="Выйти"
              aria-label="Выйти"
              className="hidden sm:inline-flex text-[#8494a7] hover:text-rose-400 shrink-0"
            >
              <LogOut className="h-4 w-4" />
            </Button>

            {/* Mobile Drawer Trigger */}
            <Dialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
              <Dialog.Trigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Открыть меню"
                  className="lg:hidden text-slate-200"
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-50 bg-black/70" />
                <Dialog.Content className="fixed inset-y-0 right-0 z-50 w-full max-w-xs border-l border-[#232c38] bg-[#11161d] p-5 flex flex-col gap-5 overflow-y-auto focus:outline-none">
                  <div className="flex items-center justify-between pb-3 border-b border-[#232c38]">
                    <Dialog.Title className="text-base font-semibold tracking-[0.18em] text-slate-100">
                      АЛЬФА
                    </Dialog.Title>
                    <Dialog.Close asChild>
                      <Button variant="ghost" size="icon" aria-label="Закрыть меню">
                        <X className="h-4 w-4" />
                      </Button>
                    </Dialog.Close>
                  </div>

                  <div className="space-y-1">
                    <Link
                      href="/app/workspace"
                      onClick={() => setMobileOpen(false)}
                      className={cn(dropdownItemClass(isWorkspace), 'items-center')}
                    >
                      <FolderKanban className="h-4 w-4 text-[#8494a7]" />
                      <span className="font-medium">Пространство</span>
                    </Link>
                    <Link
                      href="/app"
                      onClick={() => setMobileOpen(false)}
                      className={cn(dropdownItemClass(isCourses), 'items-center')}
                    >
                      <BookOpen className="h-4 w-4 text-[#8494a7]" />
                      <span className="font-medium">Курсы</span>
                    </Link>
                  </div>

                  <div className="space-y-1">
                    <p className="px-3 text-xs font-medium uppercase tracking-wider text-[#8494a7]">
                      Анализ
                    </p>
                    {ANALYSIS_ITEMS.map(({ href, label, icon: Icon }) => (
                      <Link
                        key={href}
                        href={href}
                        onClick={() => setMobileOpen(false)}
                        className={cn(dropdownItemClass(pathname.startsWith(href)), 'items-center')}
                      >
                        <Icon className="h-4 w-4 text-[#8494a7]" />
                        <span>{label}</span>
                      </Link>
                    ))}
                  </div>

                  <div className="space-y-1">
                    <p className="px-3 text-xs font-medium uppercase tracking-wider text-[#8494a7]">
                      Практика
                    </p>
                    {PRACTICE_ITEMS.map(({ href, label, icon: Icon }) => (
                      <Link
                        key={href}
                        href={href}
                        onClick={() => setMobileOpen(false)}
                        className={cn(dropdownItemClass(pathname.startsWith(href)), 'items-center')}
                      >
                        <Icon className="h-4 w-4 text-[#8494a7]" />
                        <span>{label}</span>
                      </Link>
                    ))}
                  </div>

                  {user.role === 'admin' && (
                    <div className="space-y-1 pt-2 border-t border-[#232c38]">
                      <p className="px-3 text-xs font-medium uppercase tracking-wider text-[#8494a7]">
                        Управление
                      </p>
                      <Link
                        href="/admin/clients"
                        onClick={() => setMobileOpen(false)}
                        className={cn(dropdownItemClass(pathname.startsWith('/admin/clients')), 'items-center')}
                      >
                        <Shield className="h-4 w-4 text-emerald-400" />
                        <span>Админ-панель</span>
                      </Link>
                      <Link
                        href="/admin/sessions"
                        onClick={() => setMobileOpen(false)}
                        className={cn(dropdownItemClass(pathname.startsWith('/admin/sessions')), 'items-center')}
                      >
                        <Radio className="h-4 w-4 text-[#8494a7]" />
                        <span>Живые сессии</span>
                      </Link>
                    </div>
                  )}

                  <div className="mt-auto pt-4 border-t border-[#232c38] space-y-3">
                    <ThemeToggle showLabel className="w-full justify-start border border-[#232c38]" />
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar name={user.full_name || user.email} size="sm" />
                        <span className="text-sm text-slate-200 truncate">
                          {user.full_name || user.email}
                        </span>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleLogout}
                        className="shrink-0 gap-1.5"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Выйти
                      </Button>
                    </div>
                  </div>
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
          </div>
        </div>
      </div>
    </header>
  );
}
