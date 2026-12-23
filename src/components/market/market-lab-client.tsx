'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  CandlestickChart,
  RefreshCw,
  Plus,
  Trash2,
  AlertTriangle,
  Clock,
  Activity,
  Radio,
  Search,
  Layers,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  LightweightCandlestickChart,
  type ChartPriceLevel,
} from '@/components/market/lightweight-candlestick-chart';
import { TradingViewAdvancedChart } from '@/components/market/tradingview-advanced-chart';
import type { DataProvenance, HistoricalBar, QuoteData } from '@/lib/market/provider';

const STORAGE_LEVELS_KEY = 'alpha_marketlab_levels_v1';
const STORAGE_PREFS_KEY = 'alpha_marketlab_prefs_v1';
const STORAGE_WATCHLIST_KEY = 'alpha_marketlab_watchlist_v1';

const TV_STUDY_OPTIONS = [
  { id: 'STD;SMA', label: 'SMA' },
  { id: 'STD;EMA', label: 'EMA' },
  { id: 'STD;RSI', label: 'RSI' },
  { id: 'STD;MACD', label: 'MACD' },
  { id: 'STD;Bollinger_Bands', label: 'Bollinger' },
  { id: 'STD;Volume', label: 'Объём' },
];

const LEVEL_COLORS = [
  { color: '#10b981', label: 'Поддержка' },
  { color: '#ef4444', label: 'Сопротивление' },
  { color: '#f59e0b', label: 'Цель / TP' },
  { color: '#38bdf8', label: 'Ключевой 1H' },
];

interface MarketLabClientProps {
  activeSessionId?: string | null;
}

const DEFAULT_WATCHLIST = [
  'SPY', 'QQQ', 'NVDA', 'AAPL', 'MSFT', 'META', 'TSLA', 'MU', 'AMD', 'KSPI', 'KAP', 'TLT', 'GLD',
];

const INTERVAL_OPTIONS = [
  { id: '15m', label: '15m' },
  { id: '1h', label: '1H (Час)' },
  { id: '1d', label: '1D (День)' },
  { id: '1wk', label: '1W (Неделя)' },
];

const RANGE_OPTIONS = [
  { id: '1mo', label: '1М' },
  { id: '3mo', label: '3М' },
  { id: '6mo', label: '6М' },
  { id: '1y', label: '1Г' },
  { id: '5y', label: '5Л' },
];

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  delayed: { label: 'Отложенные (Yahoo Finance)', className: 'bg-amber-500/15 text-amber-300 border-amber-500/40' },
  historical: { label: 'Исторические OHLCV', className: 'bg-blue-500/15 text-blue-300 border-blue-500/40' },
  demo: { label: 'Демо-данные (Fallback)', className: 'bg-rose-500/15 text-rose-300 border-rose-500/40' },
  simulated: { label: 'Симуляция', className: 'bg-purple-500/15 text-purple-300 border-purple-500/40' },
  unknown: { label: 'Статус неизвестен', className: 'bg-slate-700 text-slate-300 border-slate-600' },
};

export function MarketLabClient({ activeSessionId }: MarketLabClientProps) {
  const [watchlist, setWatchlist] = useState<string[]>(DEFAULT_WATCHLIST);
  const [selectedSymbol, setSelectedSymbol] = useState('QQQ');
  const [customInput, setCustomInput] = useState('');
  const [chartMode, setChartMode] = useState<'tradingview' | 'lightweight'>('tradingview');
  const [tvStudies, setTvStudies] = useState<string[]>(['STD;SMA', 'STD;RSI']);
  const [interval, setInterval] = useState('1d');
  const [range, setRange] = useState('6mo');
  const [chartType, setChartType] = useState<'candles' | 'area'>('candles');
  const [showVolume, setShowVolume] = useState(true);
  const [showSma20, setShowSma20] = useState(true);
  const [showSma50, setShowSma50] = useState(false);
  const [refreshSeconds, setRefreshSeconds] = useState(60);
  const [prefsLoaded, setPrefsLoaded] = useState(false);

  const [bars, setBars] = useState<HistoricalBar[]>([]);
  const [provenance, setProvenance] = useState<DataProvenance | null>(null);
  const [quotes, setQuotes] = useState<Record<string, QuoteData>>({});
  const [quotesProvenance, setQuotesProvenance] = useState<DataProvenance | null>(null);
  const [loadingChart, setLoadingChart] = useState(true);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);

  // Horizontal price levels persisted per symbol in localStorage
  const [levelsBySymbol, setLevelsBySymbol] = useState<Record<string, ChartPriceLevel[]>>({});
  const levels = levelsBySymbol[selectedSymbol] ?? [];
  const [levelPrice, setLevelPrice] = useState('');
  const [levelLabel, setLevelLabel] = useState('Поддержка / 1H');
  const [levelColor, setLevelColor] = useState('#10b981');

  // Hydrate saved levels, indicators & watchlist from server (/api/market-lab/state) with localStorage fallback
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/market-lab/state', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          const st = data.state;
          if (active && st) {
            if (st.levelsBySymbol && typeof st.levelsBySymbol === 'object') {
              setLevelsBySymbol(st.levelsBySymbol);
            }
            if (Array.isArray(st.watchlist) && st.watchlist.length > 0) {
              setWatchlist(st.watchlist);
            }
            const p = st.prefs || {};
            if (p.chartMode === 'tradingview' || p.chartMode === 'lightweight') setChartMode(p.chartMode);
            if (Array.isArray(p.tvStudies)) setTvStudies(p.tvStudies);
            if (typeof p.interval === 'string') setInterval(p.interval);
            if (typeof p.range === 'string') setRange(p.range);
            if (p.chartType === 'candles' || p.chartType === 'area') setChartType(p.chartType);
            if (typeof p.showVolume === 'boolean') setShowVolume(p.showVolume);
            if (typeof p.showSma20 === 'boolean') setShowSma20(p.showSma20);
            if (typeof p.showSma50 === 'boolean') setShowSma50(p.showSma50);
            if (typeof p.selectedSymbol === 'string') setSelectedSymbol(p.selectedSymbol);
            setPrefsLoaded(true);
            return;
          }
        }
      } catch {
        // fallback to localStorage
      }
      try {
        const savedLevels = localStorage.getItem(STORAGE_LEVELS_KEY);
        if (active && savedLevels) setLevelsBySymbol(JSON.parse(savedLevels));

        const savedWatchlist = localStorage.getItem(STORAGE_WATCHLIST_KEY);
        if (active && savedWatchlist) {
          const parsed = JSON.parse(savedWatchlist);
          if (Array.isArray(parsed) && parsed.length > 0) setWatchlist(parsed);
        }

        const savedPrefs = localStorage.getItem(STORAGE_PREFS_KEY);
        if (active && savedPrefs) {
          const p = JSON.parse(savedPrefs);
          if (p.chartMode === 'tradingview' || p.chartMode === 'lightweight') setChartMode(p.chartMode);
          if (Array.isArray(p.tvStudies)) setTvStudies(p.tvStudies);
          if (typeof p.interval === 'string') setInterval(p.interval);
          if (typeof p.range === 'string') setRange(p.range);
          if (p.chartType === 'candles' || p.chartType === 'area') setChartType(p.chartType);
          if (typeof p.showVolume === 'boolean') setShowVolume(p.showVolume);
          if (typeof p.showSma20 === 'boolean') setShowSma20(p.showSma20);
          if (typeof p.showSma50 === 'boolean') setShowSma50(p.showSma50);
          if (typeof p.selectedSymbol === 'string') setSelectedSymbol(p.selectedSymbol);
        }
      } catch {
        // ignore storage errors
      } finally {
        if (active) setPrefsLoaded(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Persist levels, watchlist & chart prefs to localStorage AND Supabase
  useEffect(() => {
    if (!prefsLoaded) return;
    const prefs = {
      chartMode,
      tvStudies,
      interval,
      range,
      chartType,
      showVolume,
      showSma20,
      showSma50,
      selectedSymbol,
    };
    try {
      localStorage.setItem(STORAGE_LEVELS_KEY, JSON.stringify(levelsBySymbol));
      localStorage.setItem(STORAGE_WATCHLIST_KEY, JSON.stringify(watchlist));
      localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // ignore
    }
    const timer = window.setTimeout(() => {
      void fetch('/api/market-lab/state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ levelsBySymbol, watchlist, prefs }),
      }).catch(() => {});
    }, 600);
    return () => window.clearTimeout(timer);
  }, [levelsBySymbol, watchlist, chartMode, tvStudies, interval, range, chartType, showVolume, showSma20, showSma50, selectedSymbol, prefsLoaded]);

  const fetchQuotes = useCallback(
    async (force = false) => {
      try {
        const res = await fetch(
          `/api/market?symbols=${encodeURIComponent(watchlist.join(','))}&refreshSeconds=${refreshSeconds || 60}${force ? '&refresh=true' : ''}`
        );
        if (!res.ok) return;
        const data = await res.json();
        if (data.quotes) setQuotes(data.quotes);
        if (data.provenance) setQuotesProvenance(data.provenance);
      } catch {
        // ignore network errors cleanly
      }
    },
    [watchlist, refreshSeconds]
  );

  const fetchHistory = useCallback(
    async (force = false) => {
      setLoadingChart(true);
      try {
        const res = await fetch(
          `/api/market/history?symbol=${encodeURIComponent(selectedSymbol)}&range=${range}&interval=${interval}${force ? '&refresh=true' : ''}`
        );
        if (!res.ok) return;
        const data = await res.json();
        setBars(data.bars ?? []);
        setProvenance(data.provenance ?? null);
      } finally {
        setLoadingChart(false);
      }
    },
    [selectedSymbol, range, interval]
  );

  useEffect(() => {
    fetchQuotes(false);
  }, [fetchQuotes]);

  useEffect(() => {
    fetchHistory(false);
  }, [fetchHistory]);

  useEffect(() => {
    if (!refreshSeconds || refreshSeconds <= 0) return;
    const timer = window.setInterval(() => {
      fetchQuotes(false);
    }, refreshSeconds * 1000);
    return () => window.clearInterval(timer);
  }, [refreshSeconds, fetchQuotes]);

  function handleAddTicker(e: React.FormEvent) {
    e.preventDefault();
    const sym = customInput.trim().toUpperCase();
    if (!sym) return;
    if (!watchlist.includes(sym)) {
      setWatchlist((prev) => [sym, ...prev]);
    }
    setSelectedSymbol(sym);
    setCustomInput('');
  }

  function handleAddLevel(e: React.FormEvent) {
    e.preventDefault();
    const p = parseFloat(levelPrice);
    if (!Number.isFinite(p) || p <= 0) return;
    const nextLevel: ChartPriceLevel = {
      id: `lvl-${Date.now()}`,
      price: p,
      label: levelLabel.trim() || `$${p}`,
      color: levelColor,
    };
    setLevelsBySymbol((prev) => ({
      ...prev,
      [selectedSymbol]: [...(prev[selectedSymbol] ?? []), nextLevel],
    }));
    setLevelPrice('');
  }

  function removeLevel(id: string) {
    setLevelsBySymbol((prev) => ({
      ...prev,
      [selectedSymbol]: (prev[selectedSymbol] ?? []).filter((x) => x.id !== id),
    }));
  }

  function toggleTvStudy(studyId: string) {
    setTvStudies((prev) =>
      prev.includes(studyId) ? prev.filter((s) => s !== studyId) : [...prev, studyId]
    );
  }

  async function syncWithLiveSession() {
    if (!activeSessionId) return;
    setSyncMsg(null);
    try {
      const res = await fetch(`/api/sessions/${activeSessionId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspace: {
            chartSymbol: selectedSymbol,
            chartTimeframe: interval,
            chartAnnotations: levels.map((l) => ({
              id: l.id,
              price: l.price,
              label: l.label,
              color: l.color,
              author: 'host',
            })),
          },
        }),
      });
      if (res.ok) {
        setSyncMsg('График и уровни отправлены в живую сессию ✓');
      } else {
        const d = await res.json();
        setSyncMsg(d.error || 'Синхронизация ограничена режимом сессии');
      }
    } catch {
      setSyncMsg('Ошибка сети при синхронизации');
    }
  }

  const activeQuote = quotes[selectedSymbol];
  const lastBar = bars[bars.length - 1];
  const statusMeta = STATUS_BADGE[provenance?.dataStatus ?? quotesProvenance?.dataStatus ?? 'unknown'] ?? STATUS_BADGE.unknown;

  return (
    <div className="space-y-6">
      {/* Header & Provenance Banner */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
            ALPHA INVEST · Interactive Market Lab
          </span>
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-100 mt-1 flex items-center gap-2.5">
            <CandlestickChart className="h-7 w-7 text-emerald-400" />
            Аналитический терминал и графики
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Интерактивные свечные графики Lightweight Charts (Apache-2.0), индикаторы SMA, уровни цены и прозрачность источника данных.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={refreshSeconds}
            onChange={(e) => setRefreshSeconds(Number(e.target.value))}
            aria-label="Интервал автообновления"
            className="rounded-lg bg-slate-900 border border-slate-800 px-3 py-2 text-xs text-slate-200"
          >
            <option value={30}>Автообновление: 30 сек</option>
            <option value={60}>Автообновление: 60 сек (по умолчанию)</option>
            <option value={180}>Автообновление: 3 мин</option>
            <option value={0}>Автообновление: Выкл</option>
          </select>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              fetchQuotes(true);
              fetchHistory(true);
            }}
            className="gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingChart ? 'animate-spin' : ''}`} />
            Обновить сейчас
          </Button>
          {activeSessionId && (
            <Button size="sm" onClick={syncWithLiveSession} className="gap-1.5">
              <Radio className="h-3.5 w-3.5" />
              В живую сессию
            </Button>
          )}
        </div>
      </div>

      {/* Data Provenance Strip */}
      <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <Badge variant="outline" className={statusMeta.className}>
            {statusMeta.label}
          </Badge>
          {provenance?.isStaleFallback && (
            <Badge variant="outline" className="bg-rose-500/15 text-rose-300 border-rose-500/40">
              Кэш-резерв (источник недоступен)
            </Badge>
          )}
          <span className="text-slate-300 font-medium">
            Источник: {provenance?.provider ?? quotesProvenance?.provider ?? 'Yahoo Finance'}
          </span>
          {(provenance?.retrievedAt || quotesProvenance?.retrievedAt) && (
            <span className="text-slate-400 flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-slate-500" />
              Получено: {new Date(provenance?.retrievedAt ?? quotesProvenance!.retrievedAt).toLocaleTimeString('ru-RU')}
              {' · '}Возраст кэша: {provenance?.cacheAgeSeconds ?? quotesProvenance?.cacheAgeSeconds ?? 0}с
            </span>
          )}
        </div>
        <span className="text-[11px] text-slate-500 max-w-2xl">
          {provenance?.disclaimer ?? quotesProvenance?.disclaimer}
        </span>
      </div>

      {provenance?.limitationNote && (
        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
          {provenance.limitationNote}
        </div>
      )}

      {syncMsg && (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300">
          {syncMsg}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Watchlist Sidebar */}
        <div className="lg:col-span-3 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Layers className="h-4 w-4 text-emerald-400" />
                Список наблюдения (Watchlist)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <form onSubmit={handleAddTicker} className="flex gap-1.5">
                <div className="relative flex-1">
                  <Search className="h-3.5 w-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={customInput}
                    onChange={(e) => setCustomInput(e.target.value.toUpperCase())}
                    placeholder="Тикер (напр. NFLX)"
                    className="w-full rounded-lg bg-slate-950 border border-slate-800 pl-8 pr-2 py-1.5 text-xs text-slate-100 uppercase font-mono"
                  />
                </div>
                <Button type="submit" size="sm" variant="outline" className="px-2.5">
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </form>

              <div className="space-y-1 max-h-[420px] overflow-y-auto pr-1">
                {watchlist.map((sym) => {
                  const q = quotes[sym];
                  const isActive = sym === selectedSymbol;
                  const pct = q?.changePct ?? 0;
                  return (
                    <button
                      key={sym}
                      onClick={() => setSelectedSymbol(sym)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-colors border ${
                        isActive
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-white'
                          : 'bg-slate-950/60 border-slate-800/70 text-slate-300 hover:bg-slate-800/70'
                      }`}
                    >
                      <div className="text-left min-w-0">
                        <div className="font-mono font-bold">{sym}</div>
                        <div className="text-[11px] text-slate-500 truncate max-w-[110px]">
                          {q?.name ?? sym}
                        </div>
                      </div>
                      <div className="text-right font-mono">
                        <div>{q?.price ? `$${q.price.toFixed(2)}` : '—'}</div>
                        {q && (
                          <div className={pct >= 0 ? 'text-emerald-400 text-[11px]' : 'text-rose-400 text-[11px]'}>
                            {pct >= 0 ? '+' : ''}{pct.toFixed(2)}%
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-slate-800">
                <Link href="/app/screener" className="text-xs text-emerald-400 hover:underline flex items-center gap-1">
                  Открыть фундаментал {selectedSymbol} в Скринере →
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Interactive Chart & Tools */}
        <div className="lg:col-span-9 space-y-4">
          <Card>
            <CardContent className="p-4 sm:p-5 space-y-4">
              {/* Symbol Header & Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-xl font-mono font-bold text-white">{selectedSymbol}</span>
                    <span className="text-sm text-slate-400">{activeQuote?.name ?? ''}</span>
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-xs font-mono">
                    <span className="text-lg font-bold text-emerald-400">
                      ${(activeQuote?.price ?? lastBar?.close ?? 0).toFixed(2)}
                    </span>
                    {activeQuote && (
                      <span className={activeQuote.changePct >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                        {activeQuote.changePct >= 0 ? '+' : ''}
                        {activeQuote.changePct.toFixed(2)}%
                      </span>
                    )}
                    <span className="text-slate-500 font-sans">
                      Баров: {bars.length} · Валюта: {provenance?.currency ?? 'USD'}
                    </span>
                  </div>
                </div>

                {/* Toolbar */}
                <div className="flex flex-wrap items-center gap-2">
                  {/* Intervals */}
                  <div className="flex bg-slate-950 border border-slate-800 rounded-lg p-0.5">
                    {INTERVAL_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        onClick={() => setInterval(opt.id)}
                        className={`px-2.5 py-1 text-xs rounded-md font-medium ${
                          interval === opt.id
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {/* Range */}
                  <div className="flex bg-slate-950 border border-slate-800 rounded-lg p-0.5">
                    {RANGE_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        onClick={() => setRange(opt.id)}
                        className={`px-2 py-1 text-xs rounded-md font-medium ${
                          range === opt.id
                            ? 'bg-slate-800 text-emerald-300'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Chart Mode Toggle & Indicator Toggles */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  {/* Chart Mode Switcher */}
                  <div className="flex bg-slate-950 border border-slate-800 rounded-lg p-0.5 mr-1">
                    <button
                      onClick={() => setChartMode('tradingview')}
                      className={`px-2.5 py-1 text-xs rounded-md font-semibold transition-colors ${
                        chartMode === 'tradingview'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      TradingView (рисование)
                    </button>
                    <button
                      onClick={() => setChartMode('lightweight')}
                      className={`px-2.5 py-1 text-xs rounded-md font-semibold transition-colors ${
                        chartMode === 'lightweight'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Свечи + Уровни
                    </button>
                  </div>

                  {chartMode === 'tradingview' ? (
                    <>
                      {TV_STUDY_OPTIONS.map((st) => {
                        const active = tvStudies.includes(st.id);
                        return (
                          <button
                            key={st.id}
                            onClick={() => toggleTvStudy(st.id)}
                            className={`px-2.5 py-1 rounded-lg border ${
                              active
                                ? 'bg-sky-500/15 border-sky-500/40 text-sky-300'
                                : 'bg-slate-950 border-slate-800 text-slate-400'
                            }`}
                          >
                            {st.label}
                          </button>
                        );
                      })}
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => setChartType((t) => (t === 'candles' ? 'area' : 'candles'))}
                        className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 hover:border-slate-700"
                      >
                        Вид: {chartType === 'candles' ? 'Свечи' : 'Линия / Область'}
                      </button>
                      <button
                        onClick={() => setShowVolume((v) => !v)}
                        className={`px-2.5 py-1 rounded-lg border ${
                          showVolume ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300' : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        Объём
                      </button>
                      <button
                        onClick={() => setShowSma20((v) => !v)}
                        className={`px-2.5 py-1 rounded-lg border ${
                          showSma20 ? 'bg-sky-500/15 border-sky-500/40 text-sky-300' : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        SMA 20
                      </button>
                      <button
                        onClick={() => setShowSma50((v) => !v)}
                        className={`px-2.5 py-1 rounded-lg border ${
                          showSma50 ? 'bg-amber-500/15 border-amber-500/40 text-amber-300' : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        SMA 50
                      </button>
                    </>
                  )}
                </div>
                <span className="text-slate-500 flex items-center gap-1">
                  <Activity className="h-3.5 w-3.5" />
                  {chartMode === 'tradingview'
                    ? 'Панель рисования слева · индикаторы и уровни сохраняются'
                    : 'Клик по графику подставит цену в поле уровня · сохраняется'}
                </span>
              </div>

              {/* Active Chart Canvas */}
              {chartMode === 'tradingview' ? (
                <TradingViewAdvancedChart
                  symbol={selectedSymbol}
                  interval={interval}
                  studies={tvStudies}
                  height={660}
                />
              ) : loadingChart && bars.length === 0 ? (
                <div className="h-[440px] rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center text-sm text-slate-400">
                  Загрузка рыночных свечей {selectedSymbol}...
                </div>
              ) : (
                <LightweightCandlestickChart
                  bars={bars}
                  interval={interval}
                  chartType={chartType}
                  showVolume={showVolume}
                  showSma20={showSma20}
                  showSma50={showSma50}
                  levels={levels}
                  onCrosshairPriceClick={(p) => setLevelPrice(String(p))}
                />
              )}

              {/* Persistent Horizontal Levels Builder (per ticker) */}
              <div className="pt-2 border-t border-slate-800 space-y-3">
                <form onSubmit={handleAddLevel} className="flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    step="0.01"
                    value={levelPrice}
                    onChange={(e) => setLevelPrice(e.target.value)}
                    placeholder="Цена уровня ($)"
                    className="w-36 rounded-lg bg-slate-950 border border-slate-800 px-3 py-1.5 text-xs text-slate-100"
                  />
                  <input
                    value={levelLabel}
                    onChange={(e) => setLevelLabel(e.target.value)}
                    placeholder="Комментарий уровня"
                    className="flex-1 min-w-[160px] rounded-lg bg-slate-950 border border-slate-800 px-3 py-1.5 text-xs text-slate-100"
                  />
                  <select
                    value={levelColor}
                    onChange={(e) => {
                      const next = e.target.value;
                      setLevelColor(next);
                      const preset = LEVEL_COLORS.find((c) => c.color === next);
                      if (preset) setLevelLabel(`${preset.label} / 1H`);
                    }}
                    className="rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-1.5 text-xs text-slate-200"
                  >
                    {LEVEL_COLORS.map((c) => (
                      <option key={c.color} value={c.color}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <Button type="submit" size="sm" className="gap-1">
                    <Plus className="h-3.5 w-3.5" />
                    Сохранить уровень
                  </Button>
                </form>

                {levels.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {levels.map((lvl) => (
                      <span
                        key={lvl.id}
                        className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-slate-950 border border-slate-800 text-xs"
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: lvl.color }}
                        />
                        <span className="font-mono font-bold text-slate-100">${lvl.price.toFixed(2)}</span>
                        <span className="text-slate-300">{lvl.label}</span>
                        <button
                          onClick={() => removeLevel(lvl.id)}
                          className="text-slate-500 hover:text-rose-400"
                          title="Удалить уровень"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
