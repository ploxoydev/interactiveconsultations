'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import {
  TrendingUp,
  Shield,
  Sliders,
  DollarSign,
  Calendar,
  Zap,
  Clock,
  PieChart as PieIcon,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  Bookmark,
  ChevronRight,
  AlertCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { PortfolioAnalyticsPanel } from '@/components/portfolio/portfolio-analytics-panel';
import { RealPortfolioTracker } from '@/components/portfolio/real-portfolio-tracker';

// ============================================================
// Asset Model & Presets
// ============================================================

interface AssetClass {
  id: string;
  name: string;
  ticker: string;
  category: 'equity' | 'dividend' | 'bonds' | 'gold' | 'cash';
  expectedReturn: number; // e.g. 0.12 = 12%
  dividendYield: number; // e.g. 0.015 = 1.5%
  color: string;
  description: string;
}

const ASSETS: AssetClass[] = [
  {
    id: 'growth',
    name: 'Акции роста / Технологии',
    ticker: 'QQQ / AAPL / NVDA',
    category: 'equity',
    expectedReturn: 0.145,
    dividendYield: 0.006,
    color: '#10b981', // emerald
    description: 'Инновационные лидеры (AI, полупроводники, облака). Максимальный потенциал роста капитала.',
  },
  {
    id: 'broad',
    name: 'Широкий рынок США',
    ticker: 'SPY (S&P 500)',
    category: 'equity',
    expectedReturn: 0.105,
    dividendYield: 0.015,
    color: '#06b6d4', // cyan
    description: 'Топ-500 крупнейших корпораций США. Фундамент мирового инвестиционного рынка.',
  },
  {
    id: 'dividend',
    name: 'Дивидендные аристократы',
    ticker: 'SCHD / JNJ / KO',
    category: 'dividend',
    expectedReturn: 0.088,
    dividendYield: 0.036,
    color: '#8b5cf6', // purple
    description: 'Устойчивые компании с непрерывной историей выплаты дивидендов более 25 лет.',
  },
  {
    id: 'kz_bonds',
    name: 'Облигации Казахстана (МФО / KASE)',
    ticker: 'KASE ВДО (22%)',
    category: 'bonds',
    expectedReturn: 0.22, // 22% годовых
    dividendYield: 0.22, // ежемесячные купонные выплаты 22%
    color: '#e11d48', // rose
    description: 'Высокодоходные корпоративные и МФО облигации Казахстана с доходностью 21–23% годовых и ежемесячными купонными выплатами.',
  },
  {
    id: 'bonds',
    name: 'Казначейские облигации США',
    ticker: 'TLT / IEF',
    category: 'bonds',
    expectedReturn: 0.045,
    dividendYield: 0.042,
    color: '#3b82f6', // blue
    description: 'Защитный купонный актив. Снижает просадки при падении фондового рынка.',
  },
  {
    id: 'gold',
    name: 'Физическое золото',
    ticker: 'GLD',
    category: 'gold',
    expectedReturn: 0.068,
    dividendYield: 0.0,
    color: '#f59e0b', // amber
    description: 'Страховка от гиперинфляции, геополитических кризисов и девальвации фиатных валют.',
  },
  {
    id: 'cash',
    name: 'Кэш / Короткие бонды',
    ticker: 'SHY / T-Bills',
    category: 'cash',
    expectedReturn: 0.040,
    dividendYield: 0.040,
    color: '#94a3b8', // slate
    description: 'Ликвидная подушка безопасности для покупок на просадках рынка.',
  },
];

const PRESETS = [
  {
    id: 'moderate',
    name: 'Умеренный инвестор',
    desc: 'Оптимальный баланс роста и защиты (70% акции, 20% бонды, 10% золото)',
    weights: { growth: 35, broad: 35, dividend: 0, kz_bonds: 0, bonds: 20, gold: 10, cash: 0 },
  },
  {
    id: 'kz_cashflow',
    name: 'Купонный рантье (Бонды РК 22%)',
    desc: 'Сверхвысокий ежемесячный пассивный доход (40% облигации KZ 22%, 40% акции США, 20% дивиденды)',
    weights: { kz_bonds: 40, growth: 25, broad: 20, dividend: 15, bonds: 0, gold: 0, cash: 0 },
  },
  {
    id: 'aggressive',
    name: 'Агрессивный рост',
    desc: 'Максимизация капитала на горизонте 10+ лет (90% акции США, 10% кэш)',
    weights: { growth: 55, broad: 35, dividend: 0, kz_bonds: 0, bonds: 0, gold: 0, cash: 10 },
  },
  {
    id: 'dividend_rentier',
    name: 'Дивидендный рантье США',
    desc: 'Генерация пассивного долларового потока (70% дивиденды, 30% бонды)',
    weights: { growth: 0, broad: 15, dividend: 60, kz_bonds: 0, bonds: 25, gold: 0, cash: 0 },
  },
  {
    id: 'all_weather',
    name: 'Всепогодный (Рэй Далио)',
    desc: 'Устойчив к любым экономическим циклам (30% акции, 55% бонды, 15% золото)',
    weights: { growth: 0, broad: 30, dividend: 0, kz_bonds: 0, bonds: 55, gold: 15, cash: 0 },
  },
];

export default function PortfolioTimeMachinePage() {
  const [activeTab, setActiveTab] = useState<'tracker' | 'builder'>('tracker');
  // Input settings
  const [initialCapital, setInitialCapital] = useState<number>(10000);
  const [monthlyContribution, setMonthlyContribution] = useState<number>(500);
  const [assetsList, setAssetsList] = useState<AssetClass[]>(ASSETS);
  const [weights, setWeights] = useState<Record<string, number>>(PRESETS[1].weights);
  const [targetYears, setTargetYears] = useState<number>(10);
  const [savedSuccess, setSavedSuccess] = useState(false);

  // New custom ticker modal / form state
  const [showAddCustomModal, setShowAddCustomModal] = useState(false);
  const [newTicker, setNewTicker] = useState('');
  const [newTickerName, setNewTickerName] = useState('');
  const [newExpectedReturn, setNewExpectedReturn] = useState(15);
  const [newDivYield, setNewDivYield] = useState(2);

  const handleAddCustomAsset = () => {
    const sym = newTicker.trim().toUpperCase();
    if (!sym) return;

    const id = `custom_${sym.toLowerCase()}`;
    const newAsset: AssetClass = {
      id,
      name: newTickerName.trim() || `Актив ${sym}`,
      ticker: sym,
      category: 'equity',
      expectedReturn: newExpectedReturn / 100,
      dividendYield: newDivYield / 100,
      color: '#a855f7', // purple accent
      description: `Пользовательский актив ${sym} с ожидаемой доходностью ${newExpectedReturn}% годовых.`,
    };

    setAssetsList((prev) => [...prev, newAsset]);
    setWeights((prev) => ({ ...prev, [id]: 10 }));
    setNewTicker('');
    setNewTickerName('');
    setShowAddCustomModal(false);
  };

  // Load saved portfolio from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('alpha_saved_portfolio');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.initialCapital) setInitialCapital(parsed.initialCapital);
        if (parsed.monthlyContribution !== undefined) setMonthlyContribution(parsed.monthlyContribution);
        if (parsed.weights) setWeights(parsed.weights);
        if (parsed.targetYears) setTargetYears(parsed.targetYears);
      }
    } catch {
      // ignore
    }
  }, []);

  // Save to localStorage
  const handleSavePortfolio = () => {
    try {
      const data = { initialCapital, monthlyContribution, weights, targetYears, updatedAt: new Date().toISOString() };
      localStorage.setItem('alpha_saved_portfolio', JSON.stringify(data));
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2500);
    } catch {
      // ignore
    }
  };

  // Total weight check
  const totalWeight = useMemo(() => {
    return Object.values(weights).reduce((a, b) => a + b, 0);
  }, [weights]);

  // Weighted portfolio expected return & dividend yield
  const portfolioMetrics = useMemo(() => {
    let ret = 0;
    let div = 0;
    const factor = totalWeight > 0 ? 100 / totalWeight : 1;

    for (const asset of assetsList) {
      const w = ((weights[asset.id] || 0) * factor) / 100;
      ret += w * asset.expectedReturn;
      div += w * asset.dividendYield;
    }

    return {
      expectedReturn: ret,
      dividendYield: div,
    };
  }, [weights, totalWeight]);

  // Time machine simulation calculation (Year by Year)
  const simulationData = useMemo(() => {
    const years = Math.max(1, targetYears);
    const r = portfolioMetrics.expectedReturn;
    const divYield = portfolioMetrics.dividendYield;

    let balance = initialCapital;
    let totalInvested = initialCapital;
    const yearlyBreakdown = [];

    for (let yr = 1; yr <= years; yr++) {
      // 12 monthly contributions with compound growth
      for (let m = 1; m <= 12; m++) {
        balance = balance * (1 + r / 12) + monthlyContribution;
        totalInvested += monthlyContribution;
      }

      const annualDividends = balance * divYield;
      const monthlyDividends = annualDividends / 12;

      // Alternative: Just bank deposit at 3.0%
      const depositBalance =
        initialCapital * Math.pow(1 + 0.03, yr) +
        monthlyContribution * ((Math.pow(1 + 0.03 / 12, yr * 12) - 1) / (0.03 / 12));

      yearlyBreakdown.push({
        year: yr,
        totalInvested: Math.round(totalInvested),
        balance: Math.round(balance),
        gain: Math.round(balance - totalInvested),
        monthlyDividends: Math.round(monthlyDividends),
        annualDividends: Math.round(annualDividends),
        depositBalance: Math.round(depositBalance),
      });
    }

    const final = yearlyBreakdown[yearlyBreakdown.length - 1];

    // Optimistic & Conservative Scenarios
    const rOptimistic = r + 0.025;
    const rConservative = Math.max(0.02, r - 0.03);

    let optBal = initialCapital;
    let conBal = initialCapital;
    for (let m = 1; m <= years * 12; m++) {
      optBal = optBal * (1 + rOptimistic / 12) + monthlyContribution;
      conBal = conBal * (1 + rConservative / 12) + monthlyContribution;
    }

    return {
      yearlyBreakdown,
      finalBalance: final.balance,
      finalInvested: final.totalInvested,
      finalGain: final.gain,
      finalMonthlyDividends: final.monthlyDividends,
      finalDepositBalance: final.depositBalance,
      optimisticBalance: Math.round(optBal),
      conservativeBalance: Math.round(conBal),
    };
  }, [initialCapital, monthlyContribution, portfolioMetrics, targetYears]);

  const updateWeight = (id: string, val: number) => {
    setWeights((prev) => ({
      ...prev,
      [id]: Math.max(0, Math.min(100, val)),
    }));
  };

  const applyPreset = (presetWeights: Record<string, number>) => {
    setWeights(presetWeights);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1.5">
            <Link href="/app" className="hover:text-slate-300">Кабинет инвестора</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-emerald-400">Мой портфель & Машина времени</span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-bold text-white tracking-tight">
            Интерактивный конструктор портфеля & Проекция в будущее
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Соберите структуру активов, задайте капитал и перемещайте ползунок времени, чтобы увидеть рост сложного процента, пассивный дивидендный поток и капитал через 1–20+ лет.
          </p>
        </div>

        <Button
          onClick={handleSavePortfolio}
          className={cn(
            'flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-xl transition-all shadow-md',
            savedSuccess
              ? 'bg-emerald-500 text-white shadow-emerald-500/30'
              : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-950/40'
          )}
        >
          {savedSuccess ? <CheckCircle2 className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
          {savedSuccess ? 'Портфель сохранён!' : 'Сохранить мой портфель'}
        </Button>
      </div>

      {/* Mode Switcher: Real Portfolio Tracker vs Interactive Builder */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-4">
        <button
          onClick={() => setActiveTab('tracker')}
          className={cn(
            'px-4 py-2 rounded-xl text-xs font-semibold transition-all border',
            activeTab === 'tracker'
              ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-300'
              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
          )}
        >
          Мой реальный портфель (P&amp;L и доли)
        </button>
        <button
          onClick={() => setActiveTab('builder')}
          className={cn(
            'px-4 py-2 rounded-xl text-xs font-semibold transition-all border',
            activeTab === 'builder'
              ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-300'
              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
          )}
        >
          Конструктор &amp; Машина времени
        </button>
      </div>

      {activeTab === 'tracker' ? (
        <RealPortfolioTracker />
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column (5 cols): Portfolio Setup & Allocation */}
        <div className="lg:col-span-5 space-y-6">
          {/* Capital & DCA Inputs */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-xl">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-emerald-400" />
              1. Финансовые вводные
            </h2>

            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1.5 font-medium">
                  Стартовый капитал ($)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 font-mono text-sm">$</span>
                  <input
                    type="number"
                    value={initialCapital}
                    onChange={(e) => setInitialCapital(Math.max(0, Number(e.target.value)))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-4 py-2.5 text-sm font-mono font-bold text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="flex gap-2 mt-2">
                  {[2000, 5000, 10000, 50000].map((amt) => (
                    <button
                      key={amt}
                      onClick={() => setInitialCapital(amt)}
                      className="px-2.5 py-1 text-[11px] font-mono rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700/60"
                    >
                      ${(amt / 1000).toFixed(0)}k
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1.5 font-medium">
                  Ежемесячные пополнения DCA ($ / месяц)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 font-mono text-sm">$</span>
                  <input
                    type="number"
                    value={monthlyContribution}
                    onChange={(e) => setMonthlyContribution(Math.max(0, Number(e.target.value)))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-4 py-2.5 text-sm font-mono font-bold text-emerald-400 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="flex gap-2 mt-2">
                  {[100, 300, 500, 1000].map((amt) => (
                    <button
                      key={amt}
                      onClick={() => setMonthlyContribution(amt)}
                      className="px-2.5 py-1 text-[11px] font-mono rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700/60"
                    >
                      ${amt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Preset Buttons */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-3 shadow-xl">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <Zap className="h-4 w-4 text-emerald-400" />
              Готовые стратегии (в 1 клик)
            </h2>
            <div className="grid grid-cols-2 gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => applyPreset(p.weights)}
                  className="p-3 text-left rounded-xl bg-slate-950/70 border border-slate-800 hover:border-emerald-500/40 hover:bg-slate-900 transition-all group"
                >
                  <span className="text-xs font-bold text-white group-hover:text-emerald-300 block">
                    {p.name}
                  </span>
                  <span className="text-[10px] text-slate-500 line-clamp-1 mt-0.5">
                    {p.desc}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Asset Allocation Sliders */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <PieIcon className="h-4 w-4 text-emerald-400" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  2. Распределение долей (%)
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowAddCustomModal((prev) => !prev)}
                  className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 px-2 py-0.5 rounded-lg border border-emerald-500/30 transition-colors"
                >
                  + Свой тикер
                </button>
                <span
                  className={cn(
                    'text-xs font-mono font-bold px-2 py-0.5 rounded-full',
                    totalWeight === 100
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-rose-500/20 text-rose-400'
                  )}
                >
                  {totalWeight}%
                </span>
              </div>
            </div>

            {/* Custom Asset Input Form */}
            {showAddCustomModal && (
              <div className="p-3.5 rounded-xl bg-slate-950 border border-emerald-500/40 space-y-3">
                <span className="text-xs font-bold text-white block">Добавить свой актив / тикер</span>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Тикер (напр. KSPI, PLTR)</label>
                    <input
                      type="text"
                      placeholder="KSPI"
                      value={newTicker}
                      onChange={(e) => setNewTicker(e.target.value.toUpperCase())}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white uppercase font-mono font-bold focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Название компании</label>
                    <input
                      type="text"
                      placeholder="Kaspi.kz"
                      value={newTickerName}
                      onChange={(e) => setNewTickerName(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Ожид. доходность (%/год)</label>
                    <input
                      type="number"
                      value={newExpectedReturn}
                      onChange={(e) => setNewExpectedReturn(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Дивиденды (%/год)</label>
                    <input
                      type="number"
                      value={newDivYield}
                      onChange={(e) => setNewDivYield(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    onClick={() => setShowAddCustomModal(false)}
                    className="text-xs text-slate-400 hover:text-white px-2.5 py-1"
                  >
                    Отмена
                  </button>
                  <button
                    onClick={handleAddCustomAsset}
                    disabled={!newTicker.trim()}
                    className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-semibold px-3 py-1 rounded-lg transition-colors"
                  >
                    Включить в портфель
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-4">
              {assetsList.map((asset) => {
                const w = weights[asset.id] || 0;

                return (
                  <div key={asset.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: asset.color }}
                        />
                        <span className="font-semibold text-slate-200">{asset.name}</span>
                        <span className="text-[10px] font-mono text-slate-500">({asset.ticker})</span>
                      </div>
                      <span className="font-mono font-bold text-white text-xs">{w}%</span>
                    </div>

                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={w}
                      onChange={(e) => updateWeight(asset.id, Number(e.target.value))}
                      className="w-full accent-emerald-500 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
                    />
                  </div>
                );
              })}
            </div>

            {/* Expected Yield Summary */}
            <div className="pt-3 border-t border-slate-800 grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                <span className="text-[11px] text-slate-500 block">Ожид. доходность</span>
                <span className="text-sm font-mono font-bold text-emerald-400">
                  +{(portfolioMetrics.expectedReturn * 100).toFixed(1)}% / год
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                <span className="text-[11px] text-slate-500 block">Дивидендный доход</span>
                <span className="text-sm font-mono font-bold text-purple-400">
                  +{(portfolioMetrics.dividendYield * 100).toFixed(1)}% / год
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (7 cols): The Interactive Time Machine */}
        <div className="lg:col-span-7 space-y-6">
          {/* THE TIME SLIDER TRIGGER */}
          <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/30 border border-emerald-500/40 rounded-3xl p-6 shadow-2xl relative overflow-hidden">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center">
                  <Clock className="h-4 w-4 text-emerald-400" />
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-400 block">
                    Машина времени в будущее
                  </span>
                  <h3 className="text-lg font-bold text-white">
                    Промотка времени: горизонт {targetYears} {targetYears === 1 ? 'год' : targetYears < 5 ? 'года' : 'лет'}
                  </h3>
                </div>
              </div>
              <span className="text-2xl font-mono font-black text-emerald-400 bg-emerald-500/10 px-3.5 py-1 rounded-2xl border border-emerald-500/30">
                +{targetYears} {targetYears === 1 ? 'ГОД' : 'ЛЕТ'}
              </span>
            </div>

            {/* Big Interactive Slider */}
            <div className="space-y-3 my-5">
              <input
                type="range"
                min={1}
                max={30}
                value={targetYears}
                onChange={(e) => setTargetYears(Number(e.target.value))}
                className="w-full accent-emerald-400 cursor-pointer h-3 bg-slate-800 rounded-full"
              />

              {/* Fast-jump Buttons */}
              <div className="flex items-center justify-between gap-1 overflow-x-auto pb-1">
                {[1, 2, 3, 5, 10, 15, 20, 25, 30].map((yr) => (
                  <button
                    key={yr}
                    onClick={() => setTargetYears(yr)}
                    className={cn(
                      'px-3 py-1.5 rounded-xl font-mono text-xs font-bold transition-all shrink-0',
                      targetYears === yr
                        ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/30 scale-105'
                        : 'bg-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-700'
                    )}
                  >
                    {yr} {yr === 1 ? 'г' : 'л'}
                  </button>
                ))}
              </div>
            </div>

            {/* Results Snapshot */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-800/80">
              <div className="bg-slate-950/70 p-4 rounded-2xl border border-slate-800/80">
                <span className="text-[11px] text-slate-400 block mb-0.5">Итоговый капитал</span>
                <span className="text-2xl font-mono font-extrabold text-white">
                  ${simulationData.finalBalance.toLocaleString()}
                </span>
                <span className="block text-[10px] text-emerald-400 mt-1 font-semibold">
                  +${simulationData.finalGain.toLocaleString()} чистая прибыль
                </span>
              </div>

              <div className="bg-slate-950/70 p-4 rounded-2xl border border-slate-800/80">
                <span className="text-[11px] text-slate-400 block mb-0.5">Пассивный доход</span>
                <span className="text-2xl font-mono font-extrabold text-purple-400">
                  ${simulationData.finalMonthlyDividends.toLocaleString()}
                </span>
                <span className="block text-[10px] text-slate-400 mt-1">
                  в месяц чистыми (${simulationData.yearlyBreakdown[simulationData.yearlyBreakdown.length - 1].annualDividends.toLocaleString()}/год)
                </span>
              </div>

              <div className="bg-slate-950/70 p-4 rounded-2xl border border-slate-800/80">
                <span className="text-[11px] text-slate-400 block mb-0.5">Внесено вами</span>
                <span className="text-2xl font-mono font-extrabold text-slate-300">
                  ${simulationData.finalInvested.toLocaleString()}
                </span>
                <span className="block text-[10px] text-slate-400 mt-1">
                  Старт + пополнения
                </span>
              </div>
            </div>
          </div>

          {/* Visual Compound Growth Breakdown */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-emerald-400" />
              Анатомия капитала: Взносы vs Магия сложного процента
            </h3>

            {/* Ratio Progress Bar */}
            <div className="space-y-1.5">
              <div className="h-4 w-full bg-slate-800 rounded-full overflow-hidden flex">
                <div
                  className="h-full bg-blue-500 transition-all duration-300"
                  style={{
                    width: `${Math.min(100, Math.round((simulationData.finalInvested / simulationData.finalBalance) * 100))}%`,
                  }}
                  title="Внесено вами"
                />
                <div
                  className="h-full bg-emerald-400 shadow-[0_0_12px_#34d399] transition-all duration-300"
                  style={{
                    width: `${Math.max(0, 100 - Math.min(100, Math.round((simulationData.finalInvested / simulationData.finalBalance) * 100)))}%`,
                  }}
                  title="Заработано сложным процентом"
                />
              </div>

              <div className="flex justify-between text-xs pt-1">
                <span className="flex items-center gap-1.5 text-blue-400 font-semibold">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                  Внесено вами: ${simulationData.finalInvested.toLocaleString()} (
                  {Math.round((simulationData.finalInvested / simulationData.finalBalance) * 100)}%)
                </span>
                <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                  Прирост от сложного процента: +${simulationData.finalGain.toLocaleString()} (
                  {100 - Math.round((simulationData.finalInvested / simulationData.finalBalance) * 100)}%)
                </span>
              </div>
            </div>

            {/* Scenarios Comparison */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-slate-800/80">
              <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">
                  Консервативный рынок
                </span>
                <span className="text-base font-mono font-bold text-slate-300">
                  ${simulationData.conservativeBalance.toLocaleString()}
                </span>
                <span className="text-[10px] text-slate-500 block mt-0.5">
                  С поправкой на затяжные кризисы
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-950/20 border border-emerald-500/40">
                <span className="text-[10px] text-emerald-400 uppercase font-bold block">
                  Базовый прогноз
                </span>
                <span className="text-base font-mono font-bold text-emerald-300">
                  ${simulationData.finalBalance.toLocaleString()}
                </span>
                <span className="text-[10px] text-emerald-400/80 block mt-0.5">
                  Средняя историческая норма
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">
                  Обычный депозит (3%)
                </span>
                <span className="text-base font-mono font-bold text-rose-300">
                  ${simulationData.finalDepositBalance.toLocaleString()}
                </span>
                <span className="text-[10px] text-rose-400 block mt-0.5">
                  Теряет ${Math.max(0, simulationData.finalBalance - simulationData.finalDepositBalance).toLocaleString()} прибыли
                </span>
              </div>
            </div>
          </div>

          {/* Practical Milestone Table */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 shadow-xl">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3">
              Ключевые вехи накопления капитала
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 font-mono text-[11px]">
                    <th className="pb-2">Год</th>
                    <th className="pb-2 text-right">Вложено</th>
                    <th className="pb-2 text-right">Капитал</th>
                    <th className="pb-2 text-right">Прибыль (%)</th>
                    <th className="pb-2 text-right">Дивиденды в мес.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono">
                  {simulationData.yearlyBreakdown
                    .filter((_, idx) => {
                      if (targetYears <= 5) return true;
                      if (targetYears <= 15) return idx % 2 === 1 || idx === targetYears - 1;
                      return idx % 5 === 4 || idx === targetYears - 1;
                    })
                    .map((row) => (
                      <tr key={row.year} className="hover:bg-slate-800/40">
                        <td className="py-2.5 font-bold text-slate-200">{row.year} год</td>
                        <td className="py-2.5 text-right text-slate-400">${row.totalInvested.toLocaleString()}</td>
                        <td className="py-2.5 text-right font-bold text-emerald-400">${row.balance.toLocaleString()}</td>
                        <td className="py-2.5 text-right text-slate-300">
                          +{Math.round((row.gain / (row.totalInvested || 1)) * 100)}%
                        </td>
                        <td className="py-2.5 text-right text-purple-400 font-semibold">
                          ${row.monthlyDividends.toLocaleString()} / мес
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
      )}

      {/* Phase 3: Real Historical Backtest, Correlations, Saved Versions & Live Session Sync */}
      <PortfolioAnalyticsPanel
        assetsList={assetsList}
        weights={weights}
        expectedReturnPct={portfolioMetrics.expectedReturn}
        onRestoreVersion={(restoredWeights) => setWeights(restoredWeights)}
      />
    </div>
  );
}
