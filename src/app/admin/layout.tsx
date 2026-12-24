import { requireAdmin } from '@/lib/auth';
import Link from 'next/link';
import {
  Users, Radio, TrendingUp, ClipboardList, LayoutDashboard, BookOpen, CandlestickChart, BookMarked, ArrowLeft
} from 'lucide-react';
import { ThemeToggle } from '@/components/theme/theme-toggle';

const navItems = [
  { href: '/admin', label: 'Обзор', icon: LayoutDashboard },
  { href: '/admin/clients', label: 'Клиенты', icon: Users },
  { href: '/admin/sessions', label: 'Сессии', icon: Radio },
  { href: '/admin/materials', label: 'Материалы', icon: BookOpen },
  { href: '/admin/journal', label: 'Журнал', icon: BookMarked },
  { href: '/admin/ta-course', label: 'Курс ТА', icon: CandlestickChart },
  { href: '/admin/market', label: 'Котировки', icon: TrendingUp },
  { href: '/admin/audit', label: 'Аудит', icon: ClipboardList },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();

  return (
    <div className="min-h-screen bg-[#0b0f14] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-60 shrink-0 border-b lg:border-b-0 lg:border-r border-[#232c38] bg-[#11161d] flex flex-col">
        {/* Logo */}
        <div className="px-5 h-14 border-b border-[#232c38] flex items-center justify-between gap-2">
          <Link href="/admin" className="flex items-center gap-2 whitespace-nowrap">
            <span className="text-base font-semibold tracking-[0.18em] text-slate-100">
              АЛЬФА
            </span>
            <span className="text-xs text-[#8494a7] font-normal">Админ</span>
          </Link>
          <ThemeToggle />
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-3 px-3 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible">
          {navItems.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-2.5 whitespace-nowrap px-3 py-2 rounded-lg text-sm font-medium text-[#b6c2d1] hover:text-slate-100 hover:bg-[#171e27] transition-colors"
            >
              <Icon className="h-4 w-4 text-[#8494a7] shrink-0" />
              <span>{label}</span>
            </Link>
          ))}
        </nav>

        {/* Footer */}
        <div className="hidden lg:block px-5 py-3 border-t border-[#232c38]">
          <Link
            href="/app"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#b6c2d1] hover:text-slate-100 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Кабинет клиента
          </Link>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <main className="flex-1 mx-auto w-full max-w-[1280px] p-4 sm:p-6 lg:p-8 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
