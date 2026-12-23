'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  BookMarked,
  Plus,
  Trash2,
  AlertTriangle,
  BarChart3,
  Loader2,
  CalendarDays,
  List,
  Eye,
  Camera,
  Download,
  Search,
  Printer,
  MessageSquare,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FileUploadButton } from '@/components/ui/file-upload-button';
import { isImageUrl, getFileDisplayName } from '@/lib/attachments';
import {
  JournalCalendarTab,
  JournalScoutingTab,
  JournalSnapshotsTab,
} from './journal-extra-tabs';
import type {
  JournalAnalyticsSummary,
  JournalDirection,
  JournalEntry,
  JournalInstrument,
} from '@/lib/journal/analytics';

const MISTAKE_TAGS = [
  'Ранний вход (до ретеста 1H)',
  'Нарушен стоп-лосс',
  'Против ADD/VOLD',
  'Усреднение убыточной позиции',
  'Переторговка / тильт',
  'Завышенный объём (риск > 2%)',
  'Выход раньше цели',
];

type JournalTab = 'overview' | 'calendar' | 'trades' | 'scouting' | 'snapshots';

interface TradingJournalClientProps {
  /** When passed by admin, loads a specific client's journal */
  clientId?: string;
  readOnly?: boolean;
  heading?: string;
}

export function TradingJournalClient({
  clientId,
  readOnly = false,
  heading,
}: TradingJournalClientProps = {}) {
  const [activeTab, setActiveTab] = useState<JournalTab>('overview');
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [analytics, setAnalytics] = useState<JournalAnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [filterInstrument, setFilterInstrument] = useState<'all' | JournalInstrument>('all');

  // Form states
  const [tradeDate, setTradeDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [symbol, setSymbol] = useState('QQQ');
  const [instrument, setInstrument] = useState<JournalInstrument>('option');
  const [direction, setDirection] = useState<JournalDirection>('long');
  const [entryPrice, setEntryPrice] = useState('2.50');
  const [exitPrice, setExitPrice] = useState('3.40');
  const [positionSize, setPositionSize] = useState('2');
  const [riskUsd, setRiskUsd] = useState('150');
  const [resultUsd, setResultUsd] = useState('180');
  const [strategy, setStrategy] = useState('0–1 DTE Ретест 1H');
  const [setup, setSetup] = useState('Ретест уровня фитилём');
  const [marketConditions, setMarketConditions] = useState('Трендовый день ADD > +1000');
  const [entryReasoning, setEntryReasoning] = useState('');
  const [exitReasoning, setExitReasoning] = useState('');
  const [selectedMistakes, setSelectedMistakes] = useState<string[]>([]);
  const [lessonsLearned, setLessonsLearned] = useState('');
  const [optionType, setOptionType] = useState<'call' | 'put'>('call');
  const [strike, setStrike] = useState('500');
  const [expiration, setExpiration] = useState(() => new Date().toISOString().split('T')[0]);
  const [screenshotUrl, setScreenshotUrl] = useState('');
  const [saving, setSaving] = useState(false);

  // Consultant comment drafts (admin viewing client journal)
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [savingCommentId, setSavingCommentId] = useState<string | null>(null);

  const loadJournal = useCallback(async () => {
    setLoading(true);
    try {
      const url = clientId ? `/api/journal?clientId=${encodeURIComponent(clientId)}` : '/api/journal';
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setEntries(data.entries ?? []);
        setAnalytics(data.analytics ?? null);
      }
    } finally {
      setLoading(false);
    }
  }, [clientId]);

  useEffect(() => {
    loadJournal();
  }, [loadJournal]);

  function toggleMistake(tag: string) {
    setSelectedMistakes((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  }

  function autoCalcResult() {
    const en = Number(entryPrice) || 0;
    const ex = Number(exitPrice) || 0;
    const qty = Number(positionSize) || 1;
    const mult = instrument === 'option' ? 100 : 1;
    const diff = direction === 'long' ? ex - en : en - ex;
    setResultUsd((diff * qty * mult).toFixed(2));
  }

  async function handleSaveEntry(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/journal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tradeDate,
          symbol: symbol.trim().toUpperCase(),
          instrument,
          direction,
          entryPrice: Number(entryPrice) || 0,
          exitPrice: Number(exitPrice) || 0,
          positionSize: Number(positionSize) || 1,
          riskUsd: Number(riskUsd) || 0,
          resultUsd: Number(resultUsd) || 0,
          strategy,
          setup,
          marketConditions,
          entryReasoning,
          exitReasoning,
          mistakes: selectedMistakes,
          lessonsLearned,
          optionContract:
            instrument === 'option'
              ? { optionType, strike: Number(strike) || 100, expiration }
              : null,
          screenshotUrl: screenshotUrl.trim() || null,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setEntries((prev) => [data.entry, ...prev]);
        setAnalytics(data.analytics);
        setShowForm(false);
        setEntryReasoning('');
        setExitReasoning('');
        setSelectedMistakes([]);
        setLessonsLearned('');
        setScreenshotUrl('');
        setActiveTab('trades');
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/journal/${id}`, { method: 'DELETE' });
    if (res.ok) {
      const data = await res.json();
      setEntries((prev) => prev.filter((e) => e.id !== id));
      if (data.analytics) setAnalytics(data.analytics);
    }
  }

  async function handleSaveComment(id: string) {
    const text = (commentDrafts[id] ?? '').trim();
    setSavingCommentId(id);
    try {
      const res = await fetch(`/api/journal/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ consultantComment: text }),
      });
      if (res.ok) {
        setEntries((prev) =>
          prev.map((e) => (e.id === id ? { ...e, consultantComment: text } : e))
        );
      }
    } finally {
      setSavingCommentId(null);
    }
  }

  function exportCsv() {
    const headers = ['Дата', 'Тикер', 'Инструмент', 'Направление', 'Вход', 'Выход', 'Объём', 'Риск $', 'Результат $', 'Стратегия', 'Сетап'];
    const rows = entries.map((e) => [
      e.tradeDate, e.symbol, e.instrument, e.direction, e.entryPrice, e.exitPrice,
      e.positionSize, e.riskUsd, e.resultUsd, `"${(e.strategy || '').replace(/"/g, '""')}"`,
      `"${(e.setup || '').replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trading-journal-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const equityCurve = useMemo(() => {
    const asc = [...entries].sort((a, b) => a.tradeDate.localeCompare(b.tradeDate) || a.createdAt.localeCompare(b.createdAt));
    let running = 0;
    return asc.map((e, i) => {
      running += e.resultUsd;
      return {
        idx: i + 1,
        date: e.tradeDate,
        symbol: e.symbol,
        equity: Number(running.toFixed(2)),
      };
    });
  }, [entries]);

  const filteredEntries = useMemo(() => {
    return entries.filter((e) => {
      const matchSearch =
        !searchTerm.trim() ||
        e.symbol.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (e.setup || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (e.strategy || '').toLowerCase().includes(searchTerm.toLowerCase());
      const matchInst = filterInstrument === 'all' || e.instrument === filterInstrument;
      return matchSearch && matchInst;
    });
  }, [entries, searchTerm, filterInstrument]);

  const storageScope = clientId || 'self';

  const tabs: { id: JournalTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Обзор и P&L', icon: BarChart3 },
    { id: 'calendar', label: 'Календарь', icon: CalendarDays },
    { id: 'trades', label: `Сделки (${entries.length})`, icon: List },
    { id: 'scouting', label: 'Идеи (Скаутинг)', icon: Eye },
    { id: 'snapshots', label: 'Снимки капитала', icon: Camera },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
            ALPHA INVEST · Торговый журнал (в стиле TradingJournal)
          </span>
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-100 mt-1 flex items-center gap-2.5">
            <BookMarked className="h-7 w-7 text-emerald-400" />
            {heading || 'Торговый журнал и аналитика'}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Календарь сделок, кривая доходности, скаутинг идей, снимки капитала (Mark-to-Market) и разбор ошибок.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 print:hidden">
          {entries.length > 0 && (
            <>
              <Button variant="outline" size="sm" onClick={() => window.print()} className="gap-1.5 text-xs">
                <Printer className="h-3.5 w-3.5" />
                Отчёт PDF
              </Button>
              <Button variant="outline" size="sm" onClick={exportCsv} className="gap-1.5 text-xs">
                <Download className="h-3.5 w-3.5" />
                Экспорт CSV
              </Button>
            </>
          )}
          {!readOnly && (
            <Button size="sm" onClick={() => setShowForm((v) => !v)} className="gap-1.5">
              <Plus className="h-4 w-4" />
              {showForm ? 'Скрыть форму' : 'Записать сделку'}
            </Button>
          )}
        </div>
      </div>

      {/* Add Trade Form */}
      {!readOnly && showForm && (
        <Card className="border-emerald-500/30 bg-slate-900/90">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Новая запись о сделке</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveEntry} className="space-y-4 text-xs">
              <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <label className="space-y-1">
                  <span className="text-slate-400">Дата сделки</span>
                  <input type="date" value={tradeDate} onChange={(e) => setTradeDate(e.target.value)} required className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-white" />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400">Тикер</span>
                  <input value={symbol} onChange={(e) => setSymbol(e.target.value.toUpperCase())} required className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-white font-mono uppercase" />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400">Инструмент</span>
                  <select value={instrument} onChange={(e) => setInstrument(e.target.value as JournalInstrument)} className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-white">
                    <option value="stock">Акция</option>
                    <option value="etf">ETF</option>
                    <option value="option">Опцион</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400">Направление</span>
                  <select value={direction} onChange={(e) => setDirection(e.target.value as JournalDirection)} className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-white">
                    <option value="long">Лонг (Покупка)</option>
                    <option value="short">Шорт (Продажа)</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400">Объём (шт. / контр.)</span>
                  <input type="number" step="any" value={positionSize} onChange={(e) => setPositionSize(e.target.value)} required className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-white font-mono" />
                </label>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <label className="space-y-1">
                  <span className="text-slate-400">Цена входа ($)</span>
                  <input type="number" step="0.01" value={entryPrice} onChange={(e) => setEntryPrice(e.target.value)} className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-white font-mono" />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400">Цена выхода ($)</span>
                  <input type="number" step="0.01" value={exitPrice} onChange={(e) => setExitPrice(e.target.value)} className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-white font-mono" />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400">Плановый риск ($)</span>
                  <input type="number" step="0.01" value={riskUsd} onChange={(e) => setRiskUsd(e.target.value)} className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-white font-mono" />
                </label>
                <label className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Факт P&amp;L ($)</span>
                    <button type="button" onClick={autoCalcResult} className="text-emerald-400 hover:underline">Авторасчёт</button>
                  </div>
                  <input type="number" step="0.01" value={resultUsd} onChange={(e) => setResultUsd(e.target.value)} required className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-white font-mono" />
                </label>
              </div>

              {instrument === 'option' && (
                <div className="grid sm:grid-cols-3 gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                  <label className="space-y-1">
                    <span className="text-slate-400">Тип опциона</span>
                    <select value={optionType} onChange={(e) => setOptionType(e.target.value as 'call' | 'put')} className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-1.5 text-white">
                      <option value="call">Call</option>
                      <option value="put">Put</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-slate-400">Страйк ($)</span>
                    <input type="number" step="0.5" value={strike} onChange={(e) => setStrike(e.target.value)} className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-1.5 text-white font-mono" />
                  </label>
                  <label className="space-y-1">
                    <span className="text-slate-400">Экспирация</span>
                    <input type="date" value={expiration} onChange={(e) => setExpiration(e.target.value)} className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-1.5 text-white" />
                  </label>
                </div>
              )}

              <div className="grid sm:grid-cols-3 gap-3">
                <input value={strategy} onChange={(e) => setStrategy(e.target.value)} placeholder="Стратегия" className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-white" />
                <input value={setup} onChange={(e) => setSetup(e.target.value)} placeholder="Сетап" className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-white" />
                <input value={marketConditions} onChange={(e) => setMarketConditions(e.target.value)} placeholder="Рыночный контекст" className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-white" />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <textarea value={entryReasoning} onChange={(e) => setEntryReasoning(e.target.value)} rows={2} placeholder="Почему вошёл в сделку?" className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-white" />
                <textarea value={exitReasoning} onChange={(e) => setExitReasoning(e.target.value)} rows={2} placeholder="Почему вышел / выводы и урок?" className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-white" />
              </div>

              <div className="space-y-1.5">
                <span className="text-slate-400">Ошибки (если были):</span>
                <div className="flex flex-wrap gap-1.5">
                  {MISTAKE_TAGS.map((tag) => {
                    const active = selectedMistakes.includes(tag);
                    return (
                      <button
                        type="button"
                        key={tag}
                        onClick={() => toggleMistake(tag)}
                        className={`px-2.5 py-1 rounded-full text-[11px] border ${
                          active ? 'bg-rose-500/20 border-rose-500/40 text-rose-300' : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-slate-400">Скриншот графика / входа (необязательно):</span>
                <FileUploadButton
                  value={screenshotUrl}
                  onUploadComplete={(url) => setScreenshotUrl(url)}
                  onClear={() => setScreenshotUrl('')}
                  label="Прикрепить скриншот сделки (PNG / JPG / PDF)"
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowForm(false)}>Отмена</Button>
                <Button type="submit" size="sm" disabled={saving}>
                  {saving ? 'Сохранение...' : 'Сохранить сделку'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Navigation Tabs (Russian) */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                active
                  ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-300'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-slate-400 py-8">
          <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
          Загрузка журнала...
        </div>
      ) : activeTab === 'calendar' ? (
        <JournalCalendarTab entries={entries} />
      ) : activeTab === 'scouting' ? (
        <JournalScoutingTab
          storageScope={storageScope}
          onPromoteToTrade={(idea) => {
            setSymbol(idea.symbol);
            setDirection(idea.direction);
            if (idea.entry) setEntryPrice(idea.entry);
            setSetup(idea.setup);
            setShowForm(true);
            setActiveTab('trades');
          }}
        />
      ) : activeTab === 'snapshots' ? (
        <JournalSnapshotsTab storageScope={storageScope} />
      ) : activeTab === 'trades' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="h-3.5 w-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Поиск по тикеру, сетапу или стратегии..."
                className="w-full rounded-lg bg-slate-900 border border-slate-800 pl-8 pr-3 py-2 text-xs text-slate-100"
              />
            </div>
            <select
              value={filterInstrument}
              onChange={(e) => setFilterInstrument(e.target.value as 'all' | JournalInstrument)}
              className="rounded-lg bg-slate-900 border border-slate-800 px-3 py-2 text-xs text-slate-200"
            >
              <option value="all">Все инструменты</option>
              <option value="stock">Акции</option>
              <option value="etf">ETF</option>
              <option value="option">Опционы</option>
            </select>
          </div>

          {filteredEntries.length === 0 ? (
            <p className="text-sm text-slate-500 py-6">Сделок пока нет.</p>
          ) : (
            <div className="space-y-2.5">
              {filteredEntries.map((entry) => (
                <Card key={entry.id} className="bg-slate-900/80 border-slate-800">
                  <CardContent className="p-4 space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-slate-400">{entry.tradeDate}</span>
                        <span className="text-sm font-mono font-bold text-white">{entry.symbol}</span>
                        <Badge variant="outline" className="text-[10px] uppercase">{entry.instrument}</Badge>
                        <Badge variant={entry.direction === 'long' ? 'default' : 'secondary'} className="text-[10px]">
                          {entry.direction === 'long' ? 'Лонг' : 'Шорт'}
                        </Badge>
                        {entry.setup && <span className="text-slate-400">{entry.setup}</span>}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`font-mono text-sm font-bold ${entry.resultUsd >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {entry.resultUsd >= 0 ? '+' : '-'}${Math.abs(entry.resultUsd).toFixed(2)}
                        </span>
                        {!readOnly && (
                          <button onClick={() => handleDelete(entry.id)} className="text-slate-500 hover:text-rose-400" title="Удалить">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-4 text-slate-400 font-mono">
                      <span>Вход: ${entry.entryPrice}</span>
                      <span>Выход: ${entry.exitPrice}</span>
                      <span>Объём: {entry.positionSize}</span>
                      {entry.riskUsd > 0 && <span>Риск: ${entry.riskUsd} ({(entry.resultUsd / entry.riskUsd).toFixed(2)}R)</span>}
                    </div>
                    {(entry.entryReasoning || entry.exitReasoning) && (
                      <p className="text-slate-300 leading-relaxed">
                        {entry.entryReasoning} {entry.exitReasoning}
                      </p>
                    )}
                    {entry.mistakes.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {entry.mistakes.map((m) => (
                          <span key={m} className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-300 text-[10px]">
                            {m}
                          </span>
                        ))}
                      </div>
                    )}
                    {entry.screenshotUrl && (
                      <div className="space-y-1 pt-1">
                        <a
                          href={entry.screenshotUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-emerald-400 hover:underline text-[11px]"
                        >
                          Скриншот: {getFileDisplayName(entry.screenshotUrl)}
                        </a>
                        {isImageUrl(entry.screenshotUrl) && (
                          <div className="rounded-lg overflow-hidden border border-slate-800 max-h-56 bg-slate-950">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={entry.screenshotUrl} alt="Скриншот сделки" className="max-h-56 w-auto object-contain" />
                          </div>
                        )}
                      </div>
                    )}
                    {entry.consultantComment && !readOnly && (
                      <div className="p-2.5 rounded-lg bg-emerald-950/30 border border-emerald-500/30 text-[11px] text-emerald-100">
                        <div className="font-semibold text-emerald-300 flex items-center gap-1 mb-0.5">
                          <MessageSquare className="h-3 w-3" />
                          Комментарий консультанта:
                        </div>
                        <p className="whitespace-pre-wrap">{entry.consultantComment}</p>
                      </div>
                    )}
                    {readOnly && (
                      <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center gap-2 print:hidden">
                        <input
                          value={commentDrafts[entry.id] ?? entry.consultantComment ?? ''}
                          onChange={(e) =>
                            setCommentDrafts((prev) => ({ ...prev, [entry.id]: e.target.value }))
                          }
                          placeholder="Комментарий консультанта к сделке..."
                          className="flex-1 min-w-[200px] rounded-lg bg-slate-950 border border-slate-800 px-3 py-1.5 text-xs text-slate-100"
                        />
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={savingCommentId === entry.id}
                          onClick={() => void handleSaveComment(entry.id)}
                          className="h-7 text-[11px]"
                        >
                          {savingCommentId === entry.id ? 'Сохранение...' : 'Сохранить'}
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* OVERVIEW TAB */
        <div className="space-y-6">
          {/* KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <Card className="bg-slate-900/80 border-slate-800">
              <CardContent className="p-4">
                <div className="text-[11px] text-slate-400">Чистый P&amp;L</div>
                <div className={`text-xl font-mono font-bold mt-1 ${(analytics?.totalNetPnlUsd ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {(analytics?.totalNetPnlUsd ?? 0) >= 0 ? '+' : '-'}${Math.abs(analytics?.totalNetPnlUsd ?? 0).toFixed(2)}
                </div>
              </CardContent>
            </Card>
            <Card className="bg-slate-900/80 border-slate-800">
              <CardContent className="p-4">
                <div className="text-[11px] text-slate-400">Винрейт (Win Rate)</div>
                <div className="text-xl font-mono font-bold text-white mt-1">
                  {analytics?.winRatePct != null ? `${analytics.winRatePct}%` : '—'}
                </div>
              </CardContent>
            </Card>
            <Card className="bg-slate-900/80 border-slate-800">
              <CardContent className="p-4">
                <div className="text-[11px] text-slate-400">Profit Factor</div>
                <div className="text-xl font-mono font-bold text-sky-400 mt-1">
                  {analytics?.profitFactor != null ? analytics.profitFactor.toFixed(2) : '—'}
                </div>
              </CardContent>
            </Card>
            <Card className="bg-slate-900/80 border-slate-800">
              <CardContent className="p-4">
                <div className="text-[11px] text-slate-400">Средний R:R</div>
                <div className="text-xl font-mono font-bold text-amber-300 mt-1">
                  {analytics?.averageRiskReward != null ? `${analytics.averageRiskReward.toFixed(2)}R` : '—'}
                </div>
              </CardContent>
            </Card>
            <Card className="bg-slate-900/80 border-slate-800">
              <CardContent className="p-4">
                <div className="text-[11px] text-slate-400">Всего сделок</div>
                <div className="text-xl font-mono font-bold text-white mt-1">
                  {analytics?.totalTrades ?? 0}
                  <span className="text-xs text-slate-500 ml-1.5">
                    ({analytics?.wins ?? 0}W / {analytics?.losses ?? 0}L)
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Equity Curve */}
          {equityCurve.length > 0 && (
            <Card className="bg-slate-900/80 border-slate-800">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Кривая доходности (Накопленный P&amp;L)</CardTitle>
              </CardHeader>
              <CardContent className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={equityCurve}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="date" stroke="#64748b" tick={{ fontSize: 11 }} />
                    <YAxis stroke="#64748b" tick={{ fontSize: 11 }} tickFormatter={(v) => `$${v}`} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px' }}
                      formatter={(v: number) => `${v >= 0 ? '+' : '-'}$${Math.abs(v).toFixed(2)}`}
                    />
                    <ReferenceLine y={0} stroke="#475569" strokeDasharray="3 3" />
                    <Area type="monotone" dataKey="equity" name="P&L" stroke="#10b981" fill="rgba(16,185,129,0.18)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          {/* Breakdowns */}
          {analytics && analytics.totalTrades > 0 && (
            <div className="grid md:grid-cols-2 gap-4">
              <Card className="bg-slate-900/80 border-slate-800">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Статистика по сетапам</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-xs">
                  {analytics.bySetup.map((g) => (
                    <div key={g.key} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                      <span className="text-slate-200 truncate">{g.key}</span>
                      <div className="flex items-center gap-3 font-mono shrink-0">
                        <span className="text-slate-400">{g.trades} сд. · {g.winRatePct}%</span>
                        <span className={g.netPnlUsd >= 0 ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                          {g.netPnlUsd >= 0 ? '+' : '-'}${Math.abs(g.netPnlUsd).toFixed(0)}
                        </span>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card className="bg-slate-900/80 border-slate-800">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-rose-400" />
                    Повторяющиеся ошибки
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-xs">
                  {analytics.repeatedMistakes.length === 0 ? (
                    <p className="text-slate-500">Ошибки не отмечены — отличная дисциплина!</p>
                  ) : (
                    analytics.repeatedMistakes.map((m) => (
                      <div key={m.mistake} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-950 border border-rose-500/20">
                        <span className="text-rose-200 truncate">{m.mistake}</span>
                        <span className="font-mono text-rose-400 shrink-0">{m.count}×</span>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
