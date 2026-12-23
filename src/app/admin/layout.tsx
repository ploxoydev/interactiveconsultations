import { requireAdmin } from '@/lib/auth';
import Link from 'next/link';
import {
  Users, Radio, TrendingUp, ClipboardList, LayoutDashboard, BookOpen, CandlestickChart, BookMarked
} from 'lucide-react';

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
    <div className="min-h-screen bg-slate-950 flex">
      {/* Sidebar */}
      <aside className="w-60 flex-shrink-0 border-r border-slate-800 bg-slate-900 flex flex-col">
        {/* Logo */}
        <div className="px-5 py-4 border-b border-slate-800">
          <Link href="/admin">
            <span className="text-lg font-bold tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-400">
              АЛЬФА
            </span>
            <span className="ml-2 text-xs text-slate-500 font-normal">Администратор</span>
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4 px-3 space-y-1">
          {navItems.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors group"
            >
              <Icon className="h-4 w-4 group-hover:text-emerald-400 transition-colors" />
              {label}
            </Link>
          ))}
        </nav>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-800">
          <Link
            href="/app"
            className="text-xs text-slate-600 hover:text-slate-400 transition-colors"
          >
            ← Кабинет клиента
          </Link>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-h-screen overflow-hidden">
        <main className="flex-1 p-8 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
