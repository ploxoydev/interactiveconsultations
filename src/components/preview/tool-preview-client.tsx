'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Lock,
  Sparkles,
  Plus,
  Download,
  TrendingUp,
  Search,
  CandlestickChart,
  Briefcase,
  Sliders,
  BookMarked,
  PlayCircle,
  X,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TradingViewAdvancedChart } from '@/components/market/tradingview-advanced-chart';
import { ThemeToggle } from '@/components/theme/theme-toggle';

export type PreviewToolSlug =
  | 'screener'
  | 'market-lab'
  | 'portfolio'
  | 'options'
  | 'journal'
  | 'replay';

const TOOL_SHORT_LABEL: Record<PreviewToolSlug, string> = {
  screener: 'Скринер',
  'market-lab': 'Market Lab',
  portfolio: 'Портфель',
  options: 'Опционы',
  journal: 'Журнал',
  replay: 'Replay',
};

const TOOL_META: Record<
  PreviewToolSlug,
  { title: string; subtitle: string; targetPath: string; icon: React.ComponentType<{ className?: string }> }
> = {
  screener: {
    title: 'Фундаментальный скринер & 10-K',
    subtitle: 'Демо-превью сравнения компаний по живым мультипликаторам P/E, PEG, Debt/EBITDA и FCF',
    targetPath: '/app/screener',
    icon: Search,
  },
  'market-lab': {
    title: 'Market Lab — График TradingView',
    subtitle: 'Реальный интерактивный график с инструментами рисования слева и индикаторами',
    targetPath: '/app/market-lab',
    icon: CandlestickChart,
  },
  portfolio: {
    title: 'Мой портфель & P&L',
    subtitle: 'Пример портфеля с дневным и общим P&L, долями по тикерам и по секторам',
    targetPath: '/app/portfolio',
    icon: Briefcase,
  },
  options: {
    title: 'Опционы и конструктор стратегий',
    subtitle: 'Пример профиля P&L (Bull Call Spread), греков Black-Scholes и доски контрактов',
    targetPath: '/app/options',
    icon: Sliders,
  },
  journal: {
    title: 'Торговый журнал и аналитика',
    subtitle: 'Пример журнала: KPI, кривая доходности, календарь сделок и разбор ошибок',
    targetPath: '/app/journal',
    icon: BookMarked,
  },
  replay: {
    title: 'Market Replay и кейсы',
    subtitle: 'Пример тренажёра принятия решений на истории без подглядывания в будущее',
    targetPath: '/app/replay',
    icon: PlayCircle,
  },
};

const SCREENER_DEMO = [
  { symbol: 'NVDA', name: 'NVIDIA Corp.', price: '$134.93', pe: '15.2x', peg: '0.16', debt: '0.2x', margin: '75%', fcf: '+$77.3B' },
  { symbol: 'META', name: 'Meta Platforms', price: '$732.04', pe: '24.7x', peg: '1.12', debt: '0.4x', margin: '81%', fcf: '+$48.5B' },
  { symbol: 'MU', name: 'Micron Tech.', price: '$773.92', pe: '7.2x', peg: '0.35', debt: '0.9x', margin: '45%', fcf: '+$6.4B' },
  { symbol: 'AAPL', name: 'Apple Inc.', price: '$341.54', pe: '38.1x', peg: '2.10', debt: '1.1x', margin: '46%', fcf: '+$108.2B' },
  { symbol: 'MSFT', name: 'Microsoft Corp.', price: '$458.91', pe: '34.5x', peg: '1.85', debt: '0.5x', margin: '69%', fcf: '+$74.1B' },
];

const PORTFOLIO_DEMO_POS = [
  { symbol: 'NVDA', sector: 'Technology', shares: 15, entry: 112.0, price: 134.93, value: 2023.95, dayPnl: 48.2, totalPnl: 343.95 },
  { symbol: 'AAPL', sector: 'Technology', shares: 6, entry: 295.0, price: 341.54, value: 2049.24, dayPnl: -12.4, totalPnl: 279.24 },
  { symbol: 'SPY', sector: 'ETF / Индексы', shares: 4, entry: 615.0, price: 728.7, value: 2914.8, dayPnl: 22.1, totalPnl: 454.8 },
];
const PORTFOLIO_PIE_TICKER = [
  { name: 'SPY', value: 2914.8, color: '#10b981' },
  { name: 'AAPL', value: 2049.24, color: '#06b6d4' },
  { name: 'NVDA', value: 2023.95, color: '#8b5cf6' },
];
const PORTFOLIO_PIE_SECTOR = [
  { name: 'Technology', value: 4073.19, color: '#3b82f6' },
  { name: 'ETF / Индексы', value: 2914.8, color: '#f59e0b' },
];

const EQUITY_DEMO = [
  { date: '01 дек', equity: 0 },
  { date: '04 дек', equity: 240 },
  { date: '08 дек', equity: 165 },
  { date: '11 дек', equity: 510 },
  { date: '15 дек', equity: 790 },
  { date: '18 дек', equity: 695 },
  { date: '22 дек', equity: 1140 },
];

const PAYOFF_DEMO = [
  { price: 620, pnl: -620 },
  { price: 640, pnl: -620 },
  { price: 660, pnl: -620 },
  { price: 670, pnl: -20 },
  { price: 680, pnl: 580 },
  { price: 690, pnl: 1180 },
  { price: 700, pnl: 1380 },
  { price: 720, pnl: 1380 },
];

export function ToolPreviewClient({ tool }: { tool: PreviewToolSlug }) {
  const meta = TOOL_META[tool];
  const Icon = meta.icon;
  const [authModalAction, setAuthModalAction] = useState<string | null>(null);

  const requireAuth = (actionLabel: string) => () => {
    setAuthModalAction(actionLabel);
  };

  const loginHref = `/login?redirectTo=${encodeURIComponent(meta.targetPath)}`;
  const registerHref = `/login?tab=register&redirectTo=${encodeURIComponent(meta.targetPath)}`;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Sticky Preview Banner */}
      <div className="sticky top-0 z-40 border-b border-emerald-500/30 bg-slate-950/95 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              На главную
            </Link>
            <Badge className="bg-amber-500/15 text-amber-300 border border-amber-500/30 shrink-0">
              Режим превью
            </Badge>
            <span className="text-xs text-slate-300 hidden md:inline truncate">
              Вы смотрите демо-режим. Для сохранения данных и полного доступа войдите или зарегистрируйтесь.
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle />
            <Link
              href={loginHref}
              className="px-3 py-1.5 rounded-lg border border-slate-700 text-xs text-slate-200 hover:border-slate-500"
            >
              Войти
            </Link>
            <Link
              href={registerHref}
              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
            >
              Регистрация бесплатно
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="h-3.5 w-3.5" />
              Интерактивный предпросмотр инструмента
            </div>
            <h1 className="text-2xl lg:text-3xl font-bold text-white mt-1 flex items-center gap-2.5">
              <Icon className="h-7 w-7 text-emerald-400" />
              {meta.title}
            </h1>
            <p className="text-sm text-slate-400 mt-1">{meta.subtitle}</p>
          </div>

          {/* Tool quick switcher */}
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(TOOL_META) as PreviewToolSlug[]).map((slug) => (
              <Link
                key={slug}
                href={`/preview/${slug}`}
                className={`px-3 py-1.5 rounded-lg text-xs border transition-colors ${
                  slug === tool
                    ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-300 font-semibold'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {TOOL_SHORT_LABEL[slug]}
              </Link>
            ))}
          </div>
        </div>

        {/* === SCREENER PREVIEW === */}
        {tool === 'screener' && (
          <Card className="bg-slate-900/80 border-slate-800">
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
              <CardTitle className="text-base">Сравнение компаний по мультипликаторам</CardTitle>
              <Button size="sm" onClick={requireAuth('добавлять свои тикеры и фильтровать скринер')} className="gap-1.5 text-xs">
                <Plus className="h-3.5 w-3.5" />
                Добавить свой тикер
              </Button>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2 pr-3">Тикер</th>
                    <th className="py-2 pr-3">Компания</th>
                    <th className="py-2 pr-3 text-right">Цена</th>
                    <th className="py-2 pr-3 text-right">P/E</th>
                    <th className="py-2 pr-3 text-right">PEG</th>
                    <th className="py-2 pr-3 text-right">Debt/EBITDA</th>
                    <th className="py-2 pr-3 text-right">Маржа</th>
                    <th className="py-2 text-right">FCF</th>
                  </tr>
                </thead>
                <tbody>
                  {SCREENER_DEMO.map((row) => (
                    <tr
                      key={row.symbol}
                      onClick={requireAuth(`открыть полный разбор отчёта 10-K для ${row.symbol}`)}
                      className="border-b border-slate-800/60 hover:bg-slate-800/40 cursor-pointer"
                    >
                      <td className="py-3 pr-3 font-mono font-bold text-white">{row.symbol}</td>
                      <td className="py-3 pr-3 text-slate-300">{row.name}</td>
                      <td className="py-3 pr-3 text-right font-mono text-emerald-400">{row.price}</td>
                      <td className="py-3 pr-3 text-right font-mono text-white">{row.pe}</td>
                      <td className="py-3 pr-3 text-right font-mono text-sky-300">{row.peg}</td>
                      <td className="py-3 pr-3 text-right font-mono text-slate-300">{row.debt}</td>
                      <td className="py-3 pr-3 text-right font-mono text-slate-300">{row.margin}</td>
                      <td className="py-3 text-right font-mono text-emerald-400">{row.fcf}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        )}

        {/* === MARKET LAB PREVIEW === */}
        {tool === 'market-lab' && (
          <Card className="bg-slate-900/80 border-slate-800">
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
              <CardTitle className="text-base">QQQ · TradingView Advanced Chart (реальный график)</CardTitle>
              <Button size="sm" onClick={requireAuth('сохранять свои уровни, индикаторы и список наблюдения')} className="gap-1.5 text-xs">
                <Plus className="h-3.5 w-3.5" />
                Сохранить уровень
              </Button>
            </CardHeader>
            <CardContent>
              <TradingViewAdvancedChart symbol="QQQ" interval="1d" studies={['STD;SMA', 'STD;RSI']} height={680} />
            </CardContent>
          </Card>
        )}

        {/* === PORTFOLIO PREVIEW === */}
        {tool === 'portfolio' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <Card className="bg-slate-900/80 border-slate-800"><CardContent className="p-4"><div className="text-xs text-slate-400">Стоимость</div><div className="text-xl font-mono font-bold text-white mt-1">$6,987.99</div></CardContent></Card>
              <Card className="bg-slate-900/80 border-slate-800"><CardContent className="p-4"><div className="text-xs text-slate-400">Вложено</div><div className="text-xl font-mono font-bold text-slate-200 mt-1">$5,910.00</div></CardContent></Card>
              <Card className="bg-slate-900/80 border-slate-800"><CardContent className="p-4"><div className="text-xs text-slate-400">Дневной P&amp;L</div><div className="text-xl font-mono font-bold text-emerald-400 mt-1">+$57.90</div></CardContent></Card>
              <Card className="bg-slate-900/80 border-slate-800"><CardContent className="p-4"><div className="text-xs text-slate-400">Общий P&amp;L</div><div className="text-xl font-mono font-bold text-emerald-400 mt-1">+$1,077.99 (+18.2%)</div></CardContent></Card>
            </div>

            <div className="grid lg:grid-cols-2 gap-4">
              <Card className="bg-slate-900/80 border-slate-800">
                <CardHeader className="pb-2 flex flex-row items-center justify-between">
                  <CardTitle className="text-sm">Концентрация по тикерам</CardTitle>
                  <Button size="sm" variant="outline" onClick={requireAuth('добавлять и редактировать позиции своего портфеля')} className="text-xs h-7 gap-1">
                    <Plus className="h-3 w-3" /> Добавить бумагу
                  </Button>
                </CardHeader>
                <CardContent className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={PORTFOLIO_PIE_TICKER} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80}>
                        {PORTFOLIO_PIE_TICKER.map((e) => <Cell key={e.name} fill={e.color} />)}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="bg-slate-900/80 border-slate-800">
                <CardHeader className="pb-2"><CardTitle className="text-sm">Концентрация по секторам</CardTitle></CardHeader>
                <CardContent className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={PORTFOLIO_PIE_SECTOR} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80}>
                        {PORTFOLIO_PIE_SECTOR.map((e) => <Cell key={e.name} fill={e.color} />)}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            <Card className="bg-slate-900/80 border-slate-800">
              <CardContent className="p-4 overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead><tr className="border-b border-slate-800 text-slate-400"><th className="py-2">Тикер</th><th className="py-2">Сектор</th><th className="py-2 text-right">Акций</th><th className="py-2 text-right">Вход</th><th className="py-2 text-right">Цена</th><th className="py-2 text-right">Общий P&amp;L</th></tr></thead>
                  <tbody>
                    {PORTFOLIO_DEMO_POS.map((p) => (
                      <tr key={p.symbol} onClick={requireAuth('редактировать позиции портфеля')} className="border-b border-slate-800/60 hover:bg-slate-800/40 cursor-pointer font-mono">
                        <td className="py-2.5 font-bold text-white">{p.symbol}</td>
                        <td className="py-2.5 font-sans text-slate-400">{p.sector}</td>
                        <td className="py-2.5 text-right">{p.shares}</td>
                        <td className="py-2.5 text-right">${p.entry.toFixed(2)}</td>
                        <td className="py-2.5 text-right">${p.price.toFixed(2)}</td>
                        <td className="py-2.5 text-right text-emerald-400">+${p.totalPnl.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </div>
        )}

        {/* === JOURNAL PREVIEW === */}
        {tool === 'journal' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2 justify-end">
              <Button size="sm" variant="outline" onClick={requireAuth('экспортировать сделки в CSV')} className="gap-1.5 text-xs">
                <Download className="h-3.5 w-3.5" /> Экспорт CSV
              </Button>
              <Button size="sm" onClick={requireAuth('сохранять сделки и вести свой торговый журнал')} className="gap-1.5 text-xs">
                <Plus className="h-3.5 w-3.5" /> Записать сделку
              </Button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <Card className="bg-slate-900/80 border-slate-800"><CardContent className="p-4"><div className="text-xs text-slate-400">Чистый P&amp;L</div><div className="text-xl font-mono font-bold text-emerald-400 mt-1">+$1,140.00</div></CardContent></Card>
              <Card className="bg-slate-900/80 border-slate-800"><CardContent className="p-4"><div className="text-xs text-slate-400">Win Rate</div><div className="text-xl font-mono font-bold text-white mt-1">71.4%</div></CardContent></Card>
              <Card className="bg-slate-900/80 border-slate-800"><CardContent className="p-4"><div className="text-xs text-slate-400">Profit Factor</div><div className="text-xl font-mono font-bold text-sky-400 mt-1">2.45</div></CardContent></Card>
              <Card className="bg-slate-900/80 border-slate-800"><CardContent className="p-4"><div className="text-xs text-slate-400">Средний R:R</div><div className="text-xl font-mono font-bold text-amber-300 mt-1">1.92R</div></CardContent></Card>
            </div>

            <Card className="bg-slate-900/80 border-slate-800">
              <CardHeader className="pb-2"><CardTitle className="text-sm">Кривая доходности (Накопленный P&amp;L)</CardTitle></CardHeader>
              <CardContent className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={EQUITY_DEMO}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="date" stroke="#64748b" tick={{ fontSize: 11 }} />
                    <YAxis stroke="#64748b" tick={{ fontSize: 11 }} tickFormatter={(v) => `$${v}`} />
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px' }} />
                    <ReferenceLine y={0} stroke="#475569" strokeDasharray="3 3" />
                    <Area type="monotone" dataKey="equity" stroke="#10b981" fill="rgba(16,185,129,0.18)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        )}

        {/* === OPTIONS PREVIEW === */}
        {tool === 'options' && (
          <Card className="bg-slate-900/80 border-slate-800">
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-2">
              <CardTitle className="text-base">Профиль P&amp;L: QQQ Bull Call Spread (660 / 680)</CardTitle>
              <Button size="sm" onClick={requireAuth('строить стратегии на реальных опционных цепочках Yahoo Finance')} className="gap-1.5 text-xs">
                <Plus className="h-3.5 w-3.5" /> Выбрать контракт из цепочки
              </Button>
            </CardHeader>
            <CardContent className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={PAYOFF_DEMO}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="price" stroke="#64748b" tick={{ fontSize: 11 }} tickFormatter={(v) => `$${v}`} />
                  <YAxis stroke="#64748b" tick={{ fontSize: 11 }} tickFormatter={(v) => `$${v}`} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px' }} />
                  <ReferenceLine y={0} stroke="#475569" strokeDasharray="3 3" />
                  <Area type="monotone" dataKey="pnl" stroke="#10b981" fill="rgba(16,185,129,0.16)" strokeWidth={2.5} />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {/* === REPLAY PREVIEW === */}
        {tool === 'replay' && (
          <Card className="bg-slate-900/80 border-slate-800">
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-emerald-400" />
                Отработка решений на исторических свечах
              </CardTitle>
              <Button size="sm" onClick={requireAuth('запустить полноценный симулятор Market Replay')} className="gap-1.5 text-xs">
                Открыть тренажёр
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-slate-300">
                Внутри симулятора вы двигаете рынок бар за баром, ставите вход, стоп-лосс и цель — без возможности подглядеть будущее, а после завершения видите полный разбор сделки.
              </p>
              <div className="p-6 rounded-xl bg-slate-950 border border-slate-800 text-center space-y-3">
                <Lock className="h-8 w-8 text-emerald-400 mx-auto" />
                <div className="text-sm font-semibold text-white">Запустите сессию Replay после входа</div>
                <Button size="sm" onClick={requireAuth('проходить симуляции Market Replay и сохранять статистику')}>
                  Войти и попробовать
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </main>

      {/* Registration Prompt Modal */}
      {authModalAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-emerald-500/40 bg-slate-900 p-6 shadow-2xl space-y-4 relative">
            <button
              onClick={() => setAuthModalAction(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
              aria-label="Закрыть"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
              <Lock className="h-5 w-5 text-emerald-400" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-white">Войдите или зарегистрируйтесь</h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Чтобы <span className="text-emerald-300 font-medium">{authModalAction}</span>, создайте бесплатный аккаунт или войдите в существующий.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <Link
                href={registerHref}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors"
              >
                Создать аккаунт
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href={loginHref}
                className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl border border-slate-700 hover:border-slate-500 text-slate-200 text-sm font-medium transition-colors"
              >
                Войти
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
