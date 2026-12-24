'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import {
  Layers,
  Plus,
  Trash2,
  RefreshCw,
  AlertTriangle,
  Info,
  Calculator,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { calculateBlackScholes } from '@/lib/options/black-scholes';
import {
  STRATEGY_PRESETS,
  evaluateStrategyPayoff,
  type QuoteSourceLabel,
  type StrategyLeg,
  type StrategyPresetId,
} from '@/lib/options/strategies';

const PRESET_TICKERS = ['QQQ', 'SPY', 'NVDA', 'AAPL', 'MSFT', 'TSLA', 'META'];

const SOURCE_BADGE: Record<QuoteSourceLabel, { label: string; className: string }> = {
  market_quote: { label: 'Котировка Cboe', className: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' },
  manual: { label: 'Введено вручную', className: 'bg-blue-500/15 text-blue-300 border-blue-500/40' },
  theoretical: { label: 'Модель BS', className: 'bg-purple-500/15 text-purple-300 border-purple-500/40' },
};

interface ChainOptionRow {
  contractSymbol: string;
  strike: number;
  mid: number;
  bid: number;
  ask: number;
  lastPrice?: number;
  iv: number | null;
}

interface ChainPayload {
  available: boolean;
  underlyingPrice?: number;
  expirationDate?: string | null;
  expirationTimestamp?: number;
  expirationDates?: { timestamp: number; date: string; dte: number }[];
  dte?: number;
  calls?: ChainOptionRow[];
  puts?: ChainOptionRow[];
  reason?: string;
  provenance?: { provider?: string; dataStatus?: string; retrievedAt?: string };
}

function findClosestContract(rows: ChainOptionRow[] | undefined, targetStrike: number): ChainOptionRow | null {
  if (!rows || rows.length === 0) return null;
  let best = rows[0];
  let bestDiff = Math.abs(best.strike - targetStrike);
  for (const r of rows) {
    const diff = Math.abs(r.strike - targetStrike);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = r;
    }
  }
  return best;
}

function matchLegWithChain(leg: StrategyLeg, chain: ChainPayload | null | undefined): StrategyLeg {
  if (!chain?.available || leg.instrument === 'stock') return leg;
  const rows = leg.instrument === 'call' ? chain.calls : chain.puts;
  const match = findClosestContract(rows, leg.strike);
  if (!match) return leg;

  const prem = match.mid > 0 ? match.mid : (match.lastPrice ?? 0);
  if (prem <= 0) return leg;

  return {
    ...leg,
    strike: match.strike,
    dte: typeof chain.dte === 'number' && chain.dte >= 0 ? chain.dte : leg.dte,
    iv: typeof match.iv === 'number' && match.iv > 0 ? match.iv : leg.iv,
    premium: Number(prem.toFixed(2)),
    source: 'market_quote',
  };
}

export function OptionsPlaygroundClient() {
  const [symbol, setSymbol] = useState('QQQ');
  const [customSymbol, setCustomSymbol] = useState('');
  const [spotPrice, setSpotPrice] = useState(500);
  const [spotInput, setSpotInput] = useState(500);
  const [spotSource, setSpotSource] = useState<'delayed' | 'manual' | 'demo'>('demo');

  const [presetId, setPresetId] = useState<StrategyPresetId>('bull_call_spread');
  const [legs, setLegs] = useState<StrategyLeg[]>(() =>
    STRATEGY_PRESETS.find((p) => p.id === 'bull_call_spread')!.buildLegs(500)
  );

  // Scenario adjustments
  const [daysForward, setDaysForward] = useState(0);
  const [ivShiftPct, setIvShiftPct] = useState(0);
  const [ratePct, setRatePct] = useState(4.5);

  // Yahoo options chain
  const [loadingMarket, setLoadingMarket] = useState(false);
  const [selectedExpTs, setSelectedExpTs] = useState<number | null>(null);
  const [chainInfo, setChainInfo] = useState<ChainPayload | null>(null);

  const loadUnderlyingAndChain = async (targetSym: string, expTs?: number | null) => {
    setLoadingMarket(true);
    try {
      const chainUrl = expTs
        ? `/api/options/chain?symbol=${encodeURIComponent(targetSym)}&date=${expTs}`
        : `/api/options/chain?symbol=${encodeURIComponent(targetSym)}`;
      const [mktRes, chainRes] = await Promise.all([
        expTs ? Promise.resolve(null) : fetch(`/api/market?symbols=${encodeURIComponent(targetSym)}`),
        fetch(chainUrl),
      ]);

      let nextSpot = spotInput;
      let builtPresetLegs: StrategyLeg[] | null = null;

      if (mktRes && mktRes.ok) {
        const mktData = await mktRes.json();
        const q = mktData.quotes?.[targetSym];
        if (q?.price > 0) {
          nextSpot = Number(q.price.toFixed(2));
          setSpotPrice(nextSpot);
          setSpotInput(nextSpot);
          setSpotSource(q.dataStatus === 'delayed' ? 'delayed' : 'demo');
          const preset = STRATEGY_PRESETS.find((p) => p.id === presetId)!;
          builtPresetLegs = preset.buildLegs(nextSpot);
        }
      }

      if (chainRes.ok) {
        const cd: ChainPayload = await chainRes.json();
        setChainInfo(cd);
        if (cd.expirationTimestamp) {
          setSelectedExpTs(cd.expirationTimestamp);
        }
        if (cd.underlyingPrice && cd.underlyingPrice > 0 && !expTs) {
          nextSpot = Number(cd.underlyingPrice.toFixed(2));
          setSpotPrice(nextSpot);
          setSpotInput(nextSpot);
          setSpotSource('delayed');
          if (!builtPresetLegs) {
            const preset = STRATEGY_PRESETS.find((p) => p.id === presetId)!;
            builtPresetLegs = preset.buildLegs(nextSpot);
          }
        }

        if (cd.available) {
          if (builtPresetLegs) {
            setLegs(builtPresetLegs.map((l) => matchLegWithChain(l, cd)));
          } else {
            setLegs((prev) => prev.map((l) => matchLegWithChain(l, cd)));
          }
        } else if (builtPresetLegs) {
          setLegs(builtPresetLegs);
        }
      } else if (builtPresetLegs) {
        setLegs(builtPresetLegs);
      }
    } catch {
      // keep manual setup
    } finally {
      setLoadingMarket(false);
    }
  };

  useEffect(() => {
    loadUnderlyingAndChain('QQQ');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function applyPreset(nextId: StrategyPresetId, baseSpot = spotInput) {
    setPresetId(nextId);
    const preset = STRATEGY_PRESETS.find((p) => p.id === nextId);
    if (preset) {
      const built = preset.buildLegs(baseSpot);
      setLegs(chainInfo?.available ? built.map((l) => matchLegWithChain(l, chainInfo)) : built);
      setDaysForward(0);
      setIvShiftPct(0);
    }
  }

  function syncAllLegsFromChain() {
    if (!chainInfo?.available) return;
    setLegs((prev) => prev.map((leg) => matchLegWithChain(leg, chainInfo)));
  }

  function syncSingleLegFromChain(id: string) {
    if (!chainInfo?.available) return;
    setLegs((prev) => prev.map((leg) => (leg.id === id ? matchLegWithChain(leg, chainInfo) : leg)));
  }

  function updateLeg(id: string, patch: Partial<StrategyLeg>) {
    setLegs((prev) =>
      prev.map((leg) => (leg.id === id ? { ...leg, ...patch } : leg))
    );
  }

  function recalculateLegBs(id: string) {
    setLegs((prev) =>
      prev.map((leg) => {
        if (leg.id !== id || leg.instrument === 'stock') return leg;
        const bs = calculateBlackScholes({
          type: leg.instrument,
          spot: spotInput,
          strike: leg.strike,
          timeYears: leg.dte / 365,
          rate: ratePct / 100,
          volatility: leg.iv,
        });
        return {
          ...leg,
          premium: Number(bs.price.toFixed(2)),
          source: 'theoretical',
        };
      })
    );
  }

  function addCustomLeg() {
    const k = Math.round(spotInput);
    const theo = Number(
      calculateBlackScholes({
        type: 'call',
        spot: spotInput,
        strike: k,
        timeYears: 30 / 365,
        rate: ratePct / 100,
        volatility: 0.3,
      }).price.toFixed(2)
    );
    setLegs((prev) => [
      ...prev,
      {
        id: `leg-${Date.now()}`,
        instrument: 'call',
        side: 'long',
        strike: k,
        dte: 30,
        iv: 0.3,
        premium: theo,
        quantity: 1,
        source: 'theoretical',
      },
    ]);
  }

  function addChainContract(type: 'call' | 'put', row: ChainOptionRow) {
    const dte = chainInfo?.dte ?? 30;
    const iv = row.iv ?? 0.3;
    const prem =
      row.mid > 0
        ? row.mid
        : Number(
            calculateBlackScholes({
              type,
              spot: spotInput,
              strike: row.strike,
              timeYears: dte / 365,
              rate: ratePct / 100,
              volatility: iv,
            }).price.toFixed(2)
          );
    setLegs((prev) => [
      ...prev,
      {
        id: `leg-${Date.now()}`,
        instrument: type,
        side: 'long',
        strike: row.strike,
        dte,
        iv,
        premium: prem,
        quantity: 1,
        source: row.mid > 0 ? 'market_quote' : 'theoretical',
      },
    ]);
  }

  const maxDte = useMemo(
    () => Math.max(1, ...legs.map((l) => l.dte)),
    [legs]
  );

  const analysis = useMemo(
    () =>
      evaluateStrategyPayoff(legs, spotInput, {
        riskFreeRate: ratePct / 100,
        daysForward,
        ivShiftDecimal: ivShiftPct / 100,
      }),
    [legs, spotInput, ratePct, daysForward, ivShiftPct]
  );

  const activePresetMeta = STRATEGY_PRESETS.find((p) => p.id === presetId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
            ALPHA INVEST · Options Strategy Playground
          </span>
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-100 mt-1 flex items-center gap-2.5">
            <Layers className="h-7 w-7 text-emerald-400" />
            Конструктор опционных стратегий и Greeks (Black-Scholes)
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Моделируйте многоногие стратегии (спреды, Iron Condor, Butterfly, Covered Call), анализируйте профиль прибыли на экспирации и до неё, и проверяйте чувствительность к волатильности и времени.
          </p>
        </div>
      </div>

      {/* Black-Scholes & Provenance Disclosure */}
      <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-start gap-2.5">
        <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <span className="font-semibold">Ограничение модели Black-Scholes (прозрачный расчёт):</span>{' '}
          Модель рассчитана для <strong>европейских опционов</strong> без досрочного исполнения и с постоянной волатильностью. Опционы на акции США (American-style) могут быть исполнены досрочно (особенно перед дивидендной отсечкой или при глубоком ITM). Котировки Yahoo помечены как отложенные, ручной ввод и теоретические цены модели разделены явно.
        </div>
      </div>

      {/* Underlying & Preset Selector Bar */}
      <Card>
        <CardContent className="p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {PRESET_TICKERS.map((sym) => (
                <button
                  key={sym}
                  onClick={() => {
                    setSymbol(sym);
                    loadUnderlyingAndChain(sym);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold border transition-colors ${
                    symbol === sym
                      ? 'bg-emerald-600 border-emerald-500 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {sym}
                </button>
              ))}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const s = customSymbol.trim().toUpperCase();
                  if (!s) return;
                  setSymbol(s);
                  setCustomSymbol('');
                  loadUnderlyingAndChain(s);
                }}
                className="flex gap-1.5 ml-1"
              >
                <input
                  value={customSymbol}
                  onChange={(e) => setCustomSymbol(e.target.value.toUpperCase())}
                  placeholder="Тикер..."
                  className="w-24 rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-1.5 text-xs text-white font-mono uppercase"
                />
                <Button type="submit" size="sm" variant="outline" className="text-xs">
                  Загрузить
                </Button>
              </form>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-400">Цена БА ({symbol}):</span>
              <input
                type="number"
                step="0.5"
                value={spotInput}
                onChange={(e) => {
                  setSpotInput(Math.max(1, Number(e.target.value) || 1));
                  setSpotSource('manual');
                }}
                className="w-24 rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs font-mono font-bold text-emerald-300"
              />
              <Badge variant="outline" className="text-[11px]">
                {spotSource === 'delayed'
                  ? `Yahoo ($${spotPrice})`
                  : spotSource === 'manual'
                    ? 'Сценарная цена'
                    : 'Базовая цена'}
              </Badge>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => loadUnderlyingAndChain(symbol)}
                disabled={loadingMarket}
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingMarket ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </div>

          {/* 12 Strategy Presets */}
          <div className="pt-3 border-t border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400 font-semibold">Пресеты стратегий (12 шаблонов):</span>
              {activePresetMeta && (
                <span className="text-emerald-400">{activePresetMeta.outlook}</span>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {STRATEGY_PRESETS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => applyPreset(p.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs border transition-colors ${
                    presetId === p.id
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300 font-semibold'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Grid: Payoff Chart + Greeks & Scenario */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Payoff Chart & Scenario Sliders */}
        <div className="lg:col-span-8 space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center justify-between">
                <span>Payoff-диаграмма P&amp;L (на экспирации и теоретическая Black-Scholes)</span>
                <span className="text-xs font-mono font-normal text-slate-400">
                  Точки безубытка: {analysis.breakevens.length ? analysis.breakevens.map((b) => `$${b}`).join(', ') : '—'}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="h-[340px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={analysis.curve} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                    <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
                    <XAxis
                      dataKey="price"
                      stroke="#64748b"
                      tick={{ fontSize: 11 }}
                      tickFormatter={(v) => `$${v}`}
                    />
                    <YAxis
                      stroke="#64748b"
                      tick={{ fontSize: 11 }}
                      tickFormatter={(v) => `$${v}`}
                    />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px' }}
                      labelFormatter={(v) => `Цена ${symbol}: $${v}`}
                    />
                    <ReferenceLine y={0} stroke="#475569" strokeWidth={1.5} />
                    <ReferenceLine
                      x={analysis.curve.reduce((best, pt) =>
                        Math.abs(pt.price - spotInput) < Math.abs(best.price - spotInput) ? pt : best
                      ).price}
                      stroke="#f59e0b"
                      strokeDasharray="4 4"
                    />
                    <Line
                      type="monotone"
                      dataKey="expirationPnl"
                      name="P&L на экспирации ($)"
                      stroke="#10b981"
                      strokeWidth={2.5}
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="theoreticalPnl"
                      name="Теоретический P&L (T-now BS, $)"
                      stroke="#38bdf8"
                      strokeWidth={2}
                      strokeDasharray="5 5"
                      dot={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>

              {/* Scenario Simulation Sliders */}
              <div className="grid sm:grid-cols-3 gap-3 pt-2 border-t border-slate-800 text-xs">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Прошло времени:</span>
                    <span className="font-mono font-bold text-sky-400">{daysForward} дн.</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={maxDte}
                    step={1}
                    value={daysForward}
                    onChange={(e) => setDaysForward(Number(e.target.value))}
                    className="w-full accent-sky-500"
                  />
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Сдвиг IV:</span>
                    <span className="font-mono font-bold text-purple-400">
                      {ivShiftPct >= 0 ? `+${ivShiftPct}%` : `${ivShiftPct}%`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-20}
                    max={40}
                    step={1}
                    value={ivShiftPct}
                    onChange={(e) => setIvShiftPct(Number(e.target.value))}
                    className="w-full accent-purple-500"
                  />
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Безрисковая ставка r:</span>
                    <span className="font-mono font-bold text-emerald-400">{ratePct}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={10}
                    step={0.25}
                    value={ratePct}
                    onChange={(e) => setRatePct(Number(e.target.value))}
                    className="w-full accent-emerald-500"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Greeks & Strategy Metrics */}
        <div className="lg:col-span-4 space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Calculator className="h-4 w-4 text-emerald-400" />
                Риск-профиль стратегии (на 1 лот = 100 акций)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex justify-between p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                <span className="text-slate-400">Стоимость входа (Debit / Credit):</span>
                <span className={`font-mono font-bold ${analysis.netCostUsd >= 0 ? 'text-amber-300' : 'text-emerald-400'}`}>
                  {analysis.netCostUsd >= 0
                    ? `-$${analysis.netCostUsd.toFixed(0)} (Дебет)`
                    : `+$${Math.abs(analysis.netCostUsd).toFixed(0)} (Кредит)`}
                </span>
              </div>
              <div className="flex justify-between p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                <span className="text-slate-400">Макс. прибыль:</span>
                <span className="font-mono font-bold text-emerald-400">
                  {analysis.maxProfitUsd === null ? 'Неограничена' : `+$${analysis.maxProfitUsd.toFixed(0)}`}
                </span>
              </div>
              <div className="flex justify-between p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                <span className="text-slate-400">Макс. убыток:</span>
                <span className="font-mono font-bold text-rose-400">
                  {analysis.maxLossUsd === null ? 'Неограничен' : `$${analysis.maxLossUsd.toFixed(0)}`}
                </span>
              </div>
              <div className="flex justify-between p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                <span className="text-slate-400">Соотношение Risk / Reward:</span>
                <span className="font-mono font-bold text-slate-200">
                  {analysis.riskRewardRatio !== null ? `${analysis.riskRewardRatio}x` : '—'}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-purple-400" />
                Совокупные Греки (Black-Scholes)
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-2.5 text-xs font-mono">
              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                <div className="text-[11px] text-slate-400 font-sans">Delta ($ на +$1 БА)</div>
                <div className="text-sm font-bold text-white mt-0.5">{analysis.greeks.delta}</div>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                <div className="text-[11px] text-slate-400 font-sans">Gamma</div>
                <div className="text-sm font-bold text-sky-400 mt-0.5">{analysis.greeks.gamma}</div>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                <div className="text-[11px] text-slate-400 font-sans">Theta ($ / день)</div>
                <div className={`text-sm font-bold mt-0.5 ${analysis.greeks.thetaPerDay >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {analysis.greeks.thetaPerDay >= 0 ? '+' : ''}${analysis.greeks.thetaPerDay}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                <div className="text-[11px] text-slate-400 font-sans">Vega ($ на +1% IV)</div>
                <div className="text-sm font-bold text-purple-400 mt-0.5">${analysis.greeks.vegaPerPct}</div>
              </div>
              <div className="col-span-2 p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex justify-between items-center">
                <span className="text-[11px] text-slate-400 font-sans">Rho ($ на +1% ставки r):</span>
                <span className="text-sm font-bold text-slate-200">${analysis.greeks.rhoPerPct}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Multi-Leg Editor Table */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <CardTitle className="text-base">Конструктор контрактов («ноги» стратегии)</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            {chainInfo?.available && (
              <Button
                size="sm"
                variant="outline"
                onClick={syncAllLegsFromChain}
                className="gap-1.5 border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/10"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Подтянуть премии из Cboe
              </Button>
            )}
            <Button size="sm" variant="outline" onClick={addCustomLeg} className="gap-1.5">
              <Plus className="h-3.5 w-3.5" />
              Добавить ногу
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-3">Сторона</th>
                  <th className="py-2 pr-3">Тип</th>
                  <th className="py-2 pr-3">Страйк ($)</th>
                  <th className="py-2 pr-3">DTE (дни)</th>
                  <th className="py-2 pr-3">IV (%)</th>
                  <th className="py-2 pr-3">Премия ($)</th>
                  <th className="py-2 pr-3">Контракты</th>
                  <th className="py-2 pr-3">Источник цены</th>
                  <th className="py-2 text-right">Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {legs.map((leg) => (
                  <tr key={leg.id}>
                    <td className="py-2 pr-3">
                      <select
                        value={leg.side}
                        onChange={(e) => updateLeg(leg.id, { side: e.target.value as 'long' | 'short' })}
                        className="rounded bg-slate-950 border border-slate-800 px-2 py-1 text-xs text-white"
                      >
                        <option value="long">Long (Купля)</option>
                        <option value="short">Short (Продажа)</option>
                      </select>
                    </td>
                    <td className="py-2 pr-3">
                      <select
                        value={leg.instrument}
                        onChange={(e) =>
                          updateLeg(leg.id, { instrument: e.target.value as 'call' | 'put' | 'stock' })
                        }
                        className="rounded bg-slate-950 border border-slate-800 px-2 py-1 text-xs text-white"
                      >
                        <option value="call">Call</option>
                        <option value="put">Put</option>
                        <option value="stock">Акция (100 шт)</option>
                      </select>
                    </td>
                    <td className="py-2 pr-3">
                      <input
                        type="number"
                        step="1"
                        disabled={leg.instrument === 'stock'}
                        value={leg.strike}
                        onChange={(e) => updateLeg(leg.id, { strike: Number(e.target.value) || 1 })}
                        className="w-20 rounded bg-slate-950 border border-slate-800 px-2 py-1 font-mono text-white disabled:opacity-40"
                      />
                    </td>
                    <td className="py-2 pr-3">
                      <input
                        type="number"
                        min={0}
                        max={730}
                        disabled={leg.instrument === 'stock'}
                        value={leg.dte}
                        onChange={(e) => updateLeg(leg.id, { dte: Math.max(0, Number(e.target.value) || 0) })}
                        className="w-16 rounded bg-slate-950 border border-slate-800 px-2 py-1 font-mono text-white disabled:opacity-40"
                      />
                    </td>
                    <td className="py-2 pr-3">
                      <input
                        type="number"
                        min={1}
                        max={250}
                        disabled={leg.instrument === 'stock'}
                        value={Math.round(leg.iv * 100)}
                        onChange={(e) =>
                          updateLeg(leg.id, { iv: Math.max(0.01, (Number(e.target.value) || 1) / 100) })
                        }
                        className="w-16 rounded bg-slate-950 border border-slate-800 px-2 py-1 font-mono text-white disabled:opacity-40"
                      />
                    </td>
                    <td className="py-2 pr-3">
                      <input
                        type="number"
                        step="0.05"
                        value={leg.premium}
                        onChange={(e) =>
                          updateLeg(leg.id, {
                            premium: Math.max(0, Number(e.target.value) || 0),
                            source: 'manual',
                          })
                        }
                        className="w-20 rounded bg-slate-950 border border-slate-800 px-2 py-1 font-mono text-emerald-300"
                      />
                    </td>
                    <td className="py-2 pr-3">
                      <input
                        type="number"
                        min={1}
                        max={50}
                        value={leg.quantity}
                        onChange={(e) => updateLeg(leg.id, { quantity: Math.max(1, Number(e.target.value) || 1) })}
                        className="w-16 rounded bg-slate-950 border border-slate-800 px-2 py-1 font-mono text-white"
                      />
                    </td>
                    <td className="py-2 pr-3">
                      <Badge variant="outline" className={SOURCE_BADGE[leg.source].className}>
                        {leg.source === 'market_quote' && chainInfo?.provenance?.provider?.includes('Yahoo')
                          ? 'Котировка Yahoo'
                          : SOURCE_BADGE[leg.source].label}
                      </Badge>
                    </td>
                    <td className="py-2 text-right space-x-1.5 whitespace-nowrap">
                      {leg.instrument !== 'stock' && chainInfo?.available && (
                        <button
                          onClick={() => syncSingleLegFromChain(leg.id)}
                          title="Подтянуть реальную премию (Mid) и IV из Cboe"
                          className="px-2 py-1 rounded bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 border border-emerald-500/30"
                        >
                          Cboe
                        </button>
                      )}
                      {leg.instrument !== 'stock' && (
                        <button
                          onClick={() => recalculateLegBs(leg.id)}
                          title="Рассчитать теоретическую цену по Black-Scholes"
                          className="px-2 py-1 rounded bg-purple-500/15 text-purple-300 hover:bg-purple-500/25 border border-purple-500/30"
                        >
                          BS
                        </button>
                      )}
                      {legs.length > 1 && (
                        <button
                          onClick={() => setLegs((prev) => prev.filter((l) => l.id !== leg.id))}
                          className="p-1 text-slate-500 hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5 inline" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Optional Live Yahoo Chain Picker */}
      {chainInfo && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <Info className="h-4 w-4 text-emerald-400" />
                Доска контрактов ({symbol}) — {chainInfo.provenance?.provider || 'Delayed Options'}
              </span>
              <div className="flex items-center gap-2">
                {chainInfo.available && chainInfo.expirationDates && chainInfo.expirationDates.length > 0 && (
                  <select
                    value={selectedExpTs ?? chainInfo.expirationTimestamp ?? ''}
                    onChange={(e) => {
                      const ts = Number(e.target.value);
                      if (Number.isFinite(ts) && ts > 0) {
                        setSelectedExpTs(ts);
                        void loadUnderlyingAndChain(symbol, ts);
                      }
                    }}
                    className="rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-1 text-xs font-mono text-slate-200 font-normal"
                  >
                    {chainInfo.expirationDates.map((exp) => (
                      <option key={exp.timestamp} value={exp.timestamp}>
                        {exp.date} ({exp.dte} DTE)
                      </option>
                    ))}
                  </select>
                )}
                {chainInfo.available && chainInfo.expirationDate && (
                  <span className="text-xs font-mono text-emerald-400 font-normal hidden sm:inline">
                    Delayed · {chainInfo.dte} DTE
                  </span>
                )}
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!chainInfo.available ? (
              <p className="text-xs text-slate-400">{chainInfo.reason}</p>
            ) : (
              <div className="grid md:grid-cols-2 gap-4 text-xs">
                <div>
                  <div className="font-semibold text-emerald-400 mb-1.5">CALL-контракты (клик добавляет в стратегию)</div>
                  <div className="space-y-1 max-h-60 overflow-y-auto pr-1">
                    {(chainInfo.calls || []).map((c) => (
                      <button
                        key={c.contractSymbol}
                        onClick={() => addChainContract('call', c)}
                        className="w-full grid grid-cols-4 items-center gap-1 px-3 py-1.5 rounded bg-slate-950 border border-slate-800 hover:border-emerald-500/40 font-mono text-left"
                      >
                        <span className="text-white font-bold">${c.strike}</span>
                        <span className="text-emerald-300">Mid ${c.mid}</span>
                        <span className="text-slate-500 text-[10px]">{c.bid}/{c.ask}</span>
                        <span className="text-slate-400 text-right">IV {c.iv ? `${(c.iv * 100).toFixed(0)}%` : '—'}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="font-semibold text-rose-400 mb-1.5">PUT-контракты (клик добавляет в стратегию)</div>
                  <div className="space-y-1 max-h-60 overflow-y-auto pr-1">
                    {(chainInfo.puts || []).map((p) => (
                      <button
                        key={p.contractSymbol}
                        onClick={() => addChainContract('put', p)}
                        className="w-full grid grid-cols-4 items-center gap-1 px-3 py-1.5 rounded bg-slate-950 border border-slate-800 hover:border-rose-500/40 font-mono text-left"
                      >
                        <span className="text-white font-bold">${p.strike}</span>
                        <span className="text-rose-300">Mid ${p.mid}</span>
                        <span className="text-slate-500 text-[10px]">{p.bid}/{p.ask}</span>
                        <span className="text-slate-400 text-right">IV {p.iv ? `${(p.iv * 100).toFixed(0)}%` : '—'}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
