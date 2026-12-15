'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  BookMarked,
  Plus,
  Trash2,
  AlertTriangle,
  BarChart3,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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

export function TradingJournalClient() {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [analytics, setAnalytics] = useState<JournalAnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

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
  const [saving, setSaving] = useState(false);

  const loadJournal = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/journal');
      if (res.ok) {
        const data = await res.json();
        setEntries(data.entries ?? []);
        setAnalytics(data.analytics ?? null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadJournal();
  }, [loadJournal]);

  function toggleMistake(tag: string) {
    setSelectedMistakes((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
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
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/journal/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await loadJournal();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
            ALPHA INVEST · Trading &amp; Mistake Journal
          </span>
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-100 mt-1 flex items-center gap-2.5">
            <BookMarked className="h-7 w-7 text-emerald-400" />
            Журнал сделок и анализа ошибок
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Фиксируйте реальные или учебные сделки по акциям, ETF и опционам, отмечайте сетап и повторяющиеся ошибки — статистика считается только по вашим записям.
          </p>
        </div>

        <Button onClick={() => setShowForm((v) => !v)} className="gap-1.5">
          <Plus className="h-4 w-4" />
          {showForm ? 'Скрыть форму' : 'Записать сделку'}
        </Button>
      </div>

      {/* Add Trade Form */}
      {showForm && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Новая запись в журнал сделок</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveEntry} className="space-y-4 text-xs">
              <div className="grid sm:grid-cols-4 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Дата сделки</label>
                  <input
                    type="date"
                    value={tradeDate}
                    onChange={(e) => setTradeDate(e.target.value)}
                    required
                    className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Тикер</label>
                  <input
                    value={symbol}
                    onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                    required
                    className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-white font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Инструмент</label>
                  <select
                    value={instrument}
                    onChange={(e) => setInstrument(e.target.value as JournalInstrument)}
                    className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-white"
                  >
                    <option value="stock">Акция</option>
                    <option value="etf">ETF</option>
                    <option value="option">Опцион</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Направление</label>
                  <select
                    value={direction}
                    onChange={(e) => setDirection(e.target.value as JournalDirection)}
                    className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-white"
                  >
                    <option value="long">Long</option>
                    <option value="short">Short</option>
                  </select>
                </div>
              </div>

              {instrument === 'option' && (
                <div className="grid sm:grid-cols-3 gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div>
                    <label className="text-slate-400 block mb-1">Тип опциона</label>
                    <select
                      value={optionType}
                      onChange={(e) => setOptionType(e.target.value as 'call' | 'put')}
                      className="w-full rounded-lg bg-slate-900 border border-slate-800 px-3 py-1.5 text-white"
                    >
                      <option value="call">Call</option>
                      <option value="put">Put</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Страйк ($)</label>
                    <input
                      type="number"
                      step="0.5"
                      value={strike}
                      onChange={(e) => setStrike(e.target.value)}
                      className="w-full rounded-lg bg-slate-900 border border-slate-800 px-3 py-1.5 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Экспирация</label>
                    <input
                      type="date"
                      value={expiration}
                      onChange={(e) => setExpiration(e.target.value)}
                      className="w-full rounded-lg bg-slate-900 border border-slate-800 px-3 py-1.5 text-white"
                    />
                  </div>
                </div>
              )}

              <div className="grid sm:grid-cols-5 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Цена входа ($)</label>
                  <input type="number" step="0.01" value={entryPrice} onChange={(e) => setEntryPrice(e.target.value)} className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-white font-mono" />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Цена выхода ($)</label>
                  <input type="number" step="0.01" value={exitPrice} onChange={(e) => setExitPrice(e.target.value)} className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-white font-mono" />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Размер (шт / контр.)</label>
                  <input type="number" step="1" value={positionSize} onChange={(e) => setPositionSize(e.target.value)} className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-white font-mono" />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Плановый риск ($)</label>
                  <input type="number" step="1" value={riskUsd} onChange={(e) => setRiskUsd(e.target.value)} className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-white font-mono" />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Итоговый P&amp;L ($)</label>
                  <input type="number" step="1" value={resultUsd} onChange={(e) => setResultUsd(e.target.value)} className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-emerald-300 font-mono font-bold" />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Стратегия</label>
                  <input value={strategy} onChange={(e) => setStrategy(e.target.value)} className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-white" />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Сетап</label>
                  <input value={setup} onChange={(e) => setSetup(e.target.value)} className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-white" />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Рыночный фон</label>
                  <input value={marketConditions} onChange={(e) => setMarketConditions(e.target.value)} className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-white" />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <textarea rows={2} value={entryReasoning} onChange={(e) => setEntryReasoning(e.target.value)} placeholder="Обоснование входа (уровень 1H, индикаторы, объём)..." className="w-full rounded-lg bg-slate-950 border border-slate-800 p-2.5 text-white" />
                <textarea rows={2} value={exitReasoning} onChange={(e) => setExitReasoning(e.target.value)} placeholder="Обоснование выхода..." className="w-full rounded-lg bg-slate-950 border border-slate-800 p-2.5 text-white" />
              </div>

              <div>
                <label className="text-slate-400 block mb-1.5">Допущенные ошибки (для статистики):</label>
                <div className="flex flex-wrap gap-1.5">
                  {MISTAKE_TAGS.map((tag) => (
                    <button
                      type="button"
                      key={tag}
                      onClick={() => toggleMistake(tag)}
                      className={`px-2.5 py-1 rounded-lg border transition-colors ${
                        selectedMistakes.includes(tag)
                          ? 'bg-rose-500/20 border-rose-500/50 text-rose-200'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>

              <textarea rows={2} value={lessonsLearned} onChange={(e) => setLessonsLearned(e.target.value)} placeholder="Главный вывод / урок из сделки..." className="w-full rounded-lg bg-slate-950 border border-slate-800 p-2.5 text-white" />

              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setShowForm(false)}>Отмена</Button>
                <Button type="submit" disabled={saving}>{saving ? 'Сохранение...' : 'Сохранить сделку'}</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Real Analytics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 text-xs font-mono">
        <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
          <div className="text-[11px] text-slate-400 font-sans">Сделок в журнале</div>
          <div className="text-lg font-bold text-white mt-0.5">{analytics?.totalTrades ?? 0}</div>
        </div>
        <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
          <div className="text-[11px] text-slate-400 font-sans">Win Rate</div>
          <div className="text-lg font-bold text-emerald-400 mt-0.5">
            {analytics?.winRatePct !== null && analytics?.winRatePct !== undefined ? `${analytics.winRatePct}%` : '—'}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
          <div className="text-[11px] text-slate-400 font-sans">Profit Factor</div>
          <div className="text-lg font-bold text-sky-400 mt-0.5">
            {analytics?.profitFactor !== null && analytics?.profitFactor !== undefined ? analytics.profitFactor : '—'}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
          <div className="text-[11px] text-slate-400 font-sans">Средняя прибыль</div>
          <div className="text-lg font-bold text-emerald-400 mt-0.5">
            {analytics?.averageGainUsd !== null && analytics?.averageGainUsd !== undefined ? `+$${analytics.averageGainUsd}` : '—'}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
          <div className="text-[11px] text-slate-400 font-sans">Средний убыток</div>
          <div className="text-lg font-bold text-rose-400 mt-0.5">
            {analytics?.averageLossUsd !== null && analytics?.averageLossUsd !== undefined ? `$${analytics.averageLossUsd}` : '—'}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
          <div className="text-[11px] text-slate-400 font-sans">Итоговый P&amp;L</div>
          <div className={`text-lg font-bold mt-0.5 ${(analytics?.totalNetPnlUsd ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {(analytics?.totalNetPnlUsd ?? 0) >= 0 ? '+' : ''}${(analytics?.totalNetPnlUsd ?? 0).toFixed(2)}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
          Загрузка журнала...
        </div>
      ) : entries.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-slate-400">
            Ваш торговый журнал пока пуст. Мы не генерируем вымышленную историю — нажмите «Записать сделку», чтобы начать реальную статистику.
          </CardContent>
        </Card>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Entries List */}
          <div className="lg:col-span-8 space-y-3">
            {entries.map((e) => (
              <Card key={e.id}>
                <CardContent className="p-4 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-sm text-white">{e.symbol}</span>
                      <Badge variant="outline">{e.instrument.toUpperCase()} · {e.direction.toUpperCase()}</Badge>
                      {e.optionContract && (
                        <Badge variant="outline" className="text-purple-300 border-purple-500/40">
                          {e.optionContract.optionType.toUpperCase()} ${e.optionContract.strike} · {e.optionContract.expiration}
                        </Badge>
                      )}
                      <span className="text-slate-500 font-mono">{e.tradeDate}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`font-mono font-bold text-sm ${e.resultUsd >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {e.resultUsd >= 0 ? '+' : ''}${e.resultUsd.toFixed(2)}
                      </span>
                      <button onClick={() => handleDelete(e.id)} className="text-slate-500 hover:text-rose-400">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="text-slate-400">
                    Сетап: <span className="text-slate-200">{e.setup || '—'}</span> · Вход ${e.entryPrice} → Выход ${e.exitPrice} · Объём: {e.positionSize}
                  </div>
                  {e.entryReasoning && <p className="text-slate-300">Логика: {e.entryReasoning}</p>}
                  {e.mistakes.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {e.mistakes.map((m) => (
                        <Badge key={m} variant="outline" className="text-[11px] bg-rose-500/10 text-rose-300 border-rose-500/30">
                          {m}
                        </Badge>
                      ))}
                    </div>
                  )}
                  {e.lessonsLearned && (
                    <p className="text-emerald-300/90 bg-emerald-950/20 border border-emerald-500/20 rounded-lg p-2">
                      Урок: {e.lessonsLearned}
                    </p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Mistake & Setup Breakdown */}
          <div className="lg:col-span-4 space-y-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-rose-400" />
                  Повторяющиеся ошибки
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {!analytics?.repeatedMistakes.length ? (
                  <p className="text-slate-500">Ошибок пока не зафиксировано.</p>
                ) : (
                  analytics.repeatedMistakes.map((m) => (
                    <div key={m.mistake} className="flex justify-between items-center p-2 rounded bg-slate-950 border border-slate-800">
                      <span className="text-slate-200">{m.mistake}</span>
                      <span className="font-mono text-rose-400">{m.count}× (${m.totalLossUsd})</span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-emerald-400" />
                  По сетапам и дням недели
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {analytics?.bySetup.map((g) => (
                  <div key={g.key} className="flex justify-between p-2 rounded bg-slate-950 border border-slate-800">
                    <span className="text-slate-200 truncate mr-2">{g.key} ({g.trades})</span>
                    <span className="font-mono text-emerald-400">{g.winRatePct}% · ${g.netPnlUsd}</span>
                  </div>
                ))}
                <div className="pt-2 border-t border-slate-800 space-y-1">
                  {analytics?.byWeekday.map((d) => (
                    <div key={d.key} className="flex justify-between text-slate-400 font-mono">
                      <span>{d.key} ({d.trades} сд.)</span>
                      <span>${d.netPnlUsd}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
