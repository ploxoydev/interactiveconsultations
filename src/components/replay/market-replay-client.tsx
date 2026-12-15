'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  TrendingUp,
  TrendingDown,
  XCircle,
  History,
  CheckCircle2,
  AlertTriangle,
  Plus,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LightweightCandlestickChart } from '@/components/market/lightweight-candlestick-chart';
import type { ReplaySessionClientView } from '@/lib/replay/store';

const SYMBOLS = ['QQQ', 'SPY', 'NVDA', 'AAPL', 'TSLA', 'MSFT', 'AMD', 'KSPI'];

export function MarketReplayClient() {
  const [symbol, setSymbol] = useState('QQQ');
  const [interval, setIntervalOpt] = useState('1d');
  const [range, setRange] = useState('1y');
  const [startDate, setStartDate] = useState('');
  const [quantity, setQuantity] = useState(10);

  const [session, setSession] = useState<ReplaySessionClientView | null>(null);
  const [savedSessions, setSavedSessions] = useState<ReplaySessionClientView[]>([]);
  const [limitationNote, setLimitationNote] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(900);
  const timerRef = useRef<number | null>(null);

  const loadList = useCallback(async () => {
    try {
      const res = await fetch('/api/replay');
      if (res.ok) {
        const data = await res.json();
        setSavedSessions(data.sessions ?? []);
        if (!session && data.sessions?.length > 0) {
          setSession(data.sessions[0]);
        }
      }
    } catch {
      // ignore
    }
  }, [session]);

  useEffect(() => {
    loadList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function startNewReplay(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setPlaying(false);
    setLoading(true);
    setErrorMsg(null);
    setLimitationNote(null);
    try {
      const res = await fetch('/api/replay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          symbol,
          interval,
          range,
          startDate: startDate || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Не удалось создать симуляцию');
        return;
      }
      setSession(data.session);
      setLimitationNote(data.limitationNote ?? null);
      setSavedSessions((prev) => [data.session, ...prev]);
    } catch {
      setErrorMsg('Ошибка сети при загрузке истории');
    } finally {
      setLoading(false);
    }
  }

  const doAction = useCallback(
    async (payload: Record<string, unknown>) => {
      if (!session) return;
      try {
        const res = await fetch(`/api/replay/${session.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) return;
        const data = await res.json();
        if (data.session) {
          setSession(data.session);
          setSavedSessions((prev) =>
            prev.map((s) => (s.id === data.session.id ? data.session : s))
          );
          if (!data.session.hasMore) setPlaying(false);
        }
      } catch {
        setPlaying(false);
      }
    },
    [session]
  );

  // Playback loop
  useEffect(() => {
    if (!playing || !session?.hasMore) {
      if (timerRef.current) window.clearInterval(timerRef.current);
      return;
    }
    timerRef.current = window.setInterval(() => {
      doAction({ action: 'step', delta: 1 });
    }, speedMs);

    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [playing, speedMs, session?.hasMore, doAction]);

  const currentBar = session?.visibleBars[session.visibleBars.length - 1];
  const openTrades = (session?.trades ?? []).filter((t) => t.exitPrice === null);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
            ALPHA INVEST · Internal Market Replay
          </span>
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-100 mt-1 flex items-center gap-2.5">
            <History className="h-7 w-7 text-emerald-400" />
            Симулятор исторического рынка (Market Replay)
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Тренируйте вход в позицию без знания будущего: будущие свечи скрыты на сервере и открываются строго по мере вашего шага.
          </p>
        </div>
        <Badge variant="outline" className="bg-purple-500/15 text-purple-300 border-purple-500/40">
          Симуляция (без реальных сделок)
        </Badge>
      </div>

      {/* Session Setup Controls */}
      <Card>
        <CardContent className="p-4 sm:p-5">
          <form onSubmit={startNewReplay} className="flex flex-wrap items-end gap-3 text-xs">
            <div>
              <label className="text-slate-400 block mb-1">Тикер</label>
              <select
                value={symbol}
                onChange={(e) => setSymbol(e.target.value)}
                className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white font-mono"
              >
                {SYMBOLS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Таймфрейм</label>
              <select
                value={interval}
                onChange={(e) => setIntervalOpt(e.target.value)}
                className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
              >
                <option value="1d">1D (Дневной)</option>
                <option value="1h">1H (Часовой)</option>
                <option value="15m">15m (До 60 дней)</option>
              </select>
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Глубина истории</label>
              <select
                value={range}
                onChange={(e) => setRange(e.target.value)}
                className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
              >
                <option value="3mo">3 месяца</option>
                <option value="6mo">6 месяцев</option>
                <option value="1y">1 год</option>
                <option value="2y">2 года</option>
              </select>
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Дата старта (необязательно)</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
              />
            </div>
            <Button type="submit" size="sm" disabled={loading} className="gap-1.5">
              <Plus className="h-3.5 w-3.5" />
              {loading ? 'Загрузка баров...' : 'Запустить новый Replay'}
            </Button>
          </form>
          {errorMsg && <p className="text-xs text-rose-400 mt-2">{errorMsg}</p>}
          {limitationNote && (
            <div className="mt-3 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
              {limitationNote}
            </div>
          )}
        </CardContent>
      </Card>

      {session ? (
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Chart & Playback Bar */}
          <div className="lg:col-span-9 space-y-4">
            <Card>
              <CardContent className="p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-mono font-bold text-white">{session.symbol}</span>
                      <Badge variant="outline" className="text-[11px]">{session.interval}</Badge>
                      <Badge variant="outline" className="text-[11px] text-amber-300 border-amber-500/30">
                        Открыто {session.visibleCount} из {session.totalBars} баров
                      </Badge>
                    </div>
                    {currentBar && (
                      <div className="text-xs font-mono text-slate-400 mt-1">
                        Текущая свеча: <span className="text-white font-bold">{currentBar.date}</span> · Close:{' '}
                        <span className="text-emerald-400 font-bold">${currentBar.close.toFixed(2)}</span>
                      </div>
                    )}
                  </div>

                  {/* Playback Controls */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={session.visibleCount <= session.minVisibleCount}
                      onClick={() => doAction({ action: 'step', delta: -1 })}
                      title="Шаг назад (-1 бар)"
                    >
                      <SkipBack className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      disabled={!session.hasMore}
                      onClick={() => setPlaying((p) => !p)}
                      className="gap-1.5"
                    >
                      {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      {playing ? 'Пауза' : 'Пуск'}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!session.hasMore}
                      onClick={() => doAction({ action: 'step', delta: 1 })}
                    >
                      +1
                      <SkipForward className="h-3.5 w-3.5 ml-1" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!session.hasMore}
                      onClick={() => doAction({ action: 'step', delta: 5 })}
                    >
                      +5
                    </Button>
                    <select
                      value={speedMs}
                      onChange={(e) => setSpeedMs(Number(e.target.value))}
                      className="rounded-lg bg-slate-950 border border-slate-800 px-2 py-1.5 text-xs text-slate-200"
                    >
                      <option value={1500}>0.5x</option>
                      <option value={900}>1x</option>
                      <option value={450}>2x</option>
                      <option value={220}>4x</option>
                    </select>
                  </div>
                </div>

                {/* Visible-only Candle Chart */}
                <LightweightCandlestickChart
                  bars={session.visibleBars}
                  interval={session.interval}
                  chartType="candles"
                  showVolume={true}
                  showSma20={true}
                  showSma50={false}
                  levels={[]}
                />

                {/* Virtual Trade Execution Strip */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-slate-400">Объём (акций):</span>
                    <input
                      type="number"
                      min={1}
                      max={1000}
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                      className="w-20 rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-1.5 text-xs font-mono text-white"
                    />
                    <Button
                      size="sm"
                      onClick={() => doAction({ action: 'open_long', quantity })}
                      className="gap-1 bg-emerald-600 hover:bg-emerald-500 text-white"
                    >
                      <TrendingUp className="h-3.5 w-3.5" />
                      Виртуальный Long
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => doAction({ action: 'open_short', quantity })}
                      className="gap-1 border-rose-500/40 text-rose-300 hover:bg-rose-500/15"
                    >
                      <TrendingDown className="h-3.5 w-3.5" />
                      Виртуальный Short
                    </Button>
                    {openTrades.length > 0 && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => doAction({ action: 'close_all' })}
                        className="gap-1"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Закрыть все ({openTrades.length})
                      </Button>
                    )}
                  </div>

                  {session.status === 'active' && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setPlaying(false);
                        doAction({ action: 'finish' });
                      }}
                      className="gap-1 text-emerald-400"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Завершить разбор
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Simulated P&L & Saved Sessions */}
          <div className="lg:col-span-3 space-y-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Результаты симуляции (гипотетич.)</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 text-xs font-mono">
                <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex justify-between">
                  <span className="font-sans text-slate-400">Реализ. P&amp;L:</span>
                  <span className={session.realizedPnlUsd >= 0 ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                    {session.realizedPnlUsd >= 0 ? '+' : ''}${session.realizedPnlUsd.toFixed(2)}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex justify-between">
                  <span className="font-sans text-slate-400">Нереализ. P&amp;L:</span>
                  <span className={session.unrealizedPnlUsd >= 0 ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                    {session.unrealizedPnlUsd >= 0 ? '+' : ''}${session.unrealizedPnlUsd.toFixed(2)}
                  </span>
                </div>

                <div className="pt-2 space-y-1.5 max-h-56 overflow-y-auto font-sans">
                  {session.trades.length === 0 ? (
                    <p className="text-slate-500">Виртуальных сделок в этой сессии пока нет.</p>
                  ) : (
                    session.trades.map((t) => (
                      <div key={t.id} className="p-2 rounded bg-slate-950 border border-slate-800 space-y-0.5">
                        <div className="flex justify-between font-mono">
                          <span className={t.direction === 'long' ? 'text-emerald-400' : 'text-rose-400'}>
                            {t.direction.toUpperCase()} ×{t.quantity}
                          </span>
                          <span>@${t.entryPrice.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-[11px] text-slate-400">
                          <span>{t.entryDate}</span>
                          <span>
                            {t.realizedPnlUsd !== null
                              ? `${t.realizedPnlUsd >= 0 ? '+' : ''}$${t.realizedPnlUsd.toFixed(2)}`
                              : 'Открыта'}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Сохранённые Replay-сессии ({savedSessions.length})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1.5 max-h-52 overflow-y-auto text-xs">
                {savedSessions.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => {
                      setPlaying(false);
                      setSession(s);
                    }}
                    className={`w-full text-left p-2.5 rounded-lg border transition-colors ${
                      s.id === session.id
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex justify-between font-mono font-bold">
                      <span>{s.symbol} ({s.interval})</span>
                      <span className={s.realizedPnlUsd >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                        {s.realizedPnlUsd >= 0 ? '+' : ''}${s.realizedPnlUsd}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {s.visibleCount}/{s.totalBars} баров · {s.status === 'finished' ? 'Завершена' : 'Активна'}
                    </div>
                  </button>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      ) : (
        <Card>
          <CardContent className="p-8 text-center text-sm text-slate-400">
            Выберите тикер и нажмите «Запустить новый Replay», чтобы начать тренировку без подглядывания в будущее.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
