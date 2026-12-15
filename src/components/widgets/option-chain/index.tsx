'use client';

/**
 * Option Chain Widget — Real-world interactive option chain table
 * inspired by Thinkorswim and Webull (as seen in presentation Slide 8).
 * Features:
 * - Left: CALLS (Bid, Ask, Delta, Vol, OI, IV)
 * - Center: Strikes (with ATM highlighted, ITM/OTM shading)
 * - Right: PUTS (Bid, Ask, Delta, Vol, OI, IV)
 * - Expirations: 0 DTE, 1 DTE, 3 DTE
 * - 0.30 Delta daytrading target indicator
 * - Trade calculator modal when clicking any option
 */
import React, { useState, useMemo, useEffect } from 'react';
import { Table, Zap, DollarSign, Calculator, HelpCircle, Check, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLiveSession } from '@/components/session/session-context';
import { useMirroredWidgetState } from '@/components/session/mirror-context';

interface StrikeData {
  strike: number;
  call: {
    bid: number;
    ask: number;
    delta: number;
    gamma: number;
    theta: number;
    volume: number;
    oi: number;
    iv: number;
  };
  put: {
    bid: number;
    ask: number;
    delta: number;
    gamma: number;
    theta: number;
    volume: number;
    oi: number;
    iv: number;
  };
}

const TICKER_DATA: Record<string, { currentPrice: number; strikes: StrikeData[] }> = {
  NVDA: {
    currentPrice: 152.64,
    strikes: [
      {
        strike: 145,
        call: { bid: 10.25, ask: 10.45, delta: 0.82, gamma: 0.03, theta: -0.25, volume: 14200, oi: 28500, iv: 86.5 },
        put: { bid: 1.75, ask: 1.78, delta: -0.18, gamma: 0.03, theta: -0.35, volume: 24500, oi: 48900, iv: 87.2 },
      },
      {
        strike: 148,
        call: { bid: 7.30, ask: 7.40, delta: 0.72, gamma: 0.04, theta: -0.38, volume: 18900, oi: 34200, iv: 84.2 },
        put: { bid: 2.56, ask: 2.60, delta: -0.28, gamma: 0.04, theta: -0.45, volume: 38200, oi: 61200, iv: 85.1 }, // PUT ~0.30 target!
      },
      {
        strike: 150,
        call: { bid: 6.00, ask: 6.10, delta: 0.62, gamma: 0.06, theta: -0.52, volume: 45200, oi: 78500, iv: 83.0 },
        put: { bid: 3.25, ask: 3.32, delta: -0.38, gamma: 0.06, theta: -0.58, volume: 54100, oi: 89400, iv: 83.8 },
      },
      {
        strike: 152.5, // ATM!
        call: { bid: 4.60, ask: 4.70, delta: 0.50, gamma: 0.09, theta: -0.75, volume: 89400, oi: 124000, iv: 82.0 },
        put: { bid: 4.35, ask: 4.45, delta: -0.50, gamma: 0.09, theta: -0.75, volume: 91200, oi: 118500, iv: 82.5 },
      },
      {
        strike: 155,
        call: { bid: 3.45, ask: 3.52, delta: 0.38, gamma: 0.07, theta: -0.62, volume: 68400, oi: 94200, iv: 81.3 }, // CALL ~0.38 target!
        put: { bid: 5.70, ask: 5.80, delta: -0.62, gamma: 0.07, theta: -0.58, volume: 42100, oi: 67800, iv: 81.8 },
      },
      {
        strike: 157.5,
        call: { bid: 2.52, ask: 2.58, delta: 0.28, gamma: 0.05, theta: -0.48, volume: 51200, oi: 82400, iv: 80.8 },
        put: { bid: 7.25, ask: 7.35, delta: -0.72, gamma: 0.05, theta: -0.44, volume: 28400, oi: 45200, iv: 81.2 },
      },
      {
        strike: 160,
        call: { bid: 1.78, ask: 1.82, delta: 0.20, gamma: 0.04, theta: -0.38, volume: 41200, oi: 76500, iv: 80.4 },
        put: { bid: 9.00, ask: 9.15, delta: -0.80, gamma: 0.04, theta: -0.32, volume: 18400, oi: 32100, iv: 80.9 },
      },
    ],
  },
  QQQ: {
    currentPrice: 495.0,
    strikes: [
      {
        strike: 485,
        call: { bid: 10.45, ask: 10.60, delta: 0.88, gamma: 0.02, theta: -0.15, volume: 1420, oi: 5120, iv: 23.5 },
        put: { bid: 0.32, ask: 0.35, delta: -0.11, gamma: 0.03, theta: -0.18, volume: 8400, oi: 18200, iv: 26.1 },
      },
      {
        strike: 488,
        call: { bid: 7.80, ask: 7.95, delta: 0.78, gamma: 0.04, theta: -0.22, volume: 3200, oi: 8900, iv: 22.8 },
        put: { bid: 0.58, ask: 0.62, delta: -0.18, gamma: 0.04, theta: -0.26, volume: 11200, oi: 24500, iv: 25.4 },
      },
      {
        strike: 490,
        call: { bid: 6.10, ask: 6.25, delta: 0.68, gamma: 0.05, theta: -0.31, volume: 8900, oi: 14300, iv: 22.1 },
        put: { bid: 0.88, ask: 0.92, delta: -0.25, gamma: 0.05, theta: -0.34, volume: 19400, oi: 32100, iv: 24.8 },
      },
      {
        strike: 492,
        call: { bid: 4.45, ask: 4.60, delta: 0.58, gamma: 0.07, theta: -0.42, volume: 15400, oi: 21000, iv: 21.6 },
        put: { bid: 1.35, ask: 1.40, delta: -0.32, gamma: 0.06, theta: -0.45, volume: 27800, oi: 41200, iv: 24.2 }, // PUT ~0.30 Delta target!
      },
      {
        strike: 495, // ATM!
        call: { bid: 2.65, ask: 2.75, delta: 0.50, gamma: 0.09, theta: -0.58, volume: 48200, oi: 64100, iv: 21.2 },
        put: { bid: 2.55, ask: 2.65, delta: -0.50, gamma: 0.09, theta: -0.58, volume: 49100, oi: 62500, iv: 23.6 },
      },
      {
        strike: 498,
        call: { bid: 1.30, ask: 1.36, delta: 0.33, gamma: 0.07, theta: -0.48, volume: 38200, oi: 51200, iv: 21.8 }, // CALL ~0.30 Delta target!
        put: { bid: 4.35, ask: 4.50, delta: -0.62, gamma: 0.06, theta: -0.44, volume: 16200, oi: 22800, iv: 24.5 },
      },
      {
        strike: 500,
        call: { bid: 0.75, ask: 0.80, delta: 0.22, gamma: 0.05, theta: -0.38, volume: 29400, oi: 42100, iv: 22.4 },
        put: { bid: 6.10, ask: 6.30, delta: -0.72, gamma: 0.05, theta: -0.32, volume: 9200, oi: 14500, iv: 25.1 },
      },
      {
        strike: 502,
        call: { bid: 0.42, ask: 0.46, delta: 0.14, gamma: 0.04, theta: -0.28, volume: 18400, oi: 28900, iv: 23.2 },
        put: { bid: 7.90, ask: 8.10, delta: -0.81, gamma: 0.04, theta: -0.23, volume: 4200, oi: 9400, iv: 25.9 },
      },
      {
        strike: 505,
        call: { bid: 0.18, ask: 0.21, delta: 0.07, gamma: 0.02, theta: -0.18, volume: 9800, oi: 19400, iv: 24.5 },
        put: { bid: 10.60, ask: 10.85, delta: -0.89, gamma: 0.02, theta: -0.15, volume: 1900, oi: 6100, iv: 27.2 },
      },
    ],
  },
  SPY: {
    currentPrice: 585.0,
    strikes: [
      {
        strike: 575,
        call: { bid: 10.60, ask: 10.80, delta: 0.87, gamma: 0.02, theta: -0.18, volume: 2400, oi: 9800, iv: 19.5 },
        put: { bid: 0.45, ask: 0.49, delta: -0.12, gamma: 0.02, theta: -0.21, volume: 12400, oi: 34100, iv: 22.1 },
      },
      {
        strike: 580,
        call: { bid: 6.20, ask: 6.35, delta: 0.70, gamma: 0.04, theta: -0.38, volume: 14200, oi: 28900, iv: 18.2 },
        put: { bid: 1.10, ask: 1.15, delta: -0.28, gamma: 0.04, theta: -0.42, volume: 38200, oi: 59200, iv: 20.8 },
      },
      {
        strike: 582,
        call: { bid: 4.60, ask: 4.75, delta: 0.60, gamma: 0.06, theta: -0.49, volume: 24100, oi: 39800, iv: 17.8 },
        put: { bid: 1.60, ask: 1.66, delta: -0.34, gamma: 0.06, theta: -0.51, volume: 49200, oi: 71200, iv: 20.2 }, // PUT ~0.30 Delta target!
      },
      {
        strike: 585, // ATM
        call: { bid: 2.70, ask: 2.80, delta: 0.50, gamma: 0.08, theta: -0.65, volume: 84200, oi: 112000, iv: 17.5 },
        put: { bid: 2.65, ask: 2.75, delta: -0.50, gamma: 0.08, theta: -0.65, volume: 88400, oi: 118000, iv: 19.8 },
      },
      {
        strike: 588,
        call: { bid: 1.35, ask: 1.42, delta: 0.32, gamma: 0.06, theta: -0.52, volume: 59200, oi: 81400, iv: 18.1 }, // CALL ~0.30 Delta target!
        put: { bid: 4.40, ask: 4.55, delta: -0.63, gamma: 0.05, theta: -0.47, volume: 29400, oi: 44200, iv: 20.6 },
      },
      {
        strike: 590,
        call: { bid: 0.78, ask: 0.84, delta: 0.22, gamma: 0.04, theta: -0.41, volume: 42100, oi: 68400, iv: 18.8 },
        put: { bid: 6.10, ask: 6.30, delta: -0.73, gamma: 0.04, theta: -0.36, volume: 16800, oi: 28900, iv: 21.4 },
      },
      {
        strike: 595,
        call: { bid: 0.18, ask: 0.22, delta: 0.08, gamma: 0.02, theta: -0.22, volume: 18200, oi: 42100, iv: 20.5 },
        put: { bid: 10.70, ask: 10.95, delta: -0.88, gamma: 0.02, theta: -0.19, volume: 3800, oi: 12400, iv: 23.2 },
      },
    ],
  },
};

export default function OptionChainWidget() {
  const [selectedTicker, setSelectedTicker] = useState<'NVDA' | 'QQQ' | 'SPY'>('NVDA');
  const [dte, setDte] = useState<'0' | '1' | '3'>('0');
  const [marketMode, setMarketMode] = useState<'high_gamma' | 'normal'>('high_gamma');
  const [selectedContract, setSelectedContract] = useState<{
    type: 'CALL' | 'PUT';
    strike: number;
    bid: number;
    ask: number;
    delta: number;
    gamma: number;
    theta: number;
  } | null>(null);

  const { emitWidgetState } = useLiveSession();
  const mirrored = useMirroredWidgetState('option-chain');
  const data = TICKER_DATA[selectedTicker];

  useEffect(() => {
    if (!mirrored) return;
    if (mirrored.ticker === 'NVDA' || mirrored.ticker === 'QQQ' || mirrored.ticker === 'SPY') {
      setSelectedTicker(mirrored.ticker);
    }
    if (mirrored.dte === '0' || mirrored.dte === '1' || mirrored.dte === '3') {
      setDte(mirrored.dte);
    }
    if (mirrored.marketMode === 'high_gamma' || mirrored.marketMode === 'normal') {
      setMarketMode(mirrored.marketMode);
    }
    if (mirrored.selectedContract !== undefined) {
      setSelectedContract((mirrored.selectedContract as typeof selectedContract) ?? null);
    }
  }, [mirrored]);

  useEffect(() => {
    emitWidgetState('option-chain', {
      ticker: selectedTicker,
      dte,
      marketMode,
      selectedContract,
    });
  }, [selectedTicker, dte, marketMode, selectedContract, emitWidgetState]);

  return (
    <div className="space-y-4">
      {/* Top Controls: Ticker + DTE */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 p-3.5 rounded-xl">
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Table className="h-4 w-4 text-emerald-400" />
            Базовый актив:
          </span>
          <div className="flex items-center gap-1">
            {(['NVDA', 'QQQ', 'SPY'] as const).map((t) => (
              <button
                key={t}
                onClick={() => {
                  setSelectedTicker(t);
                  setSelectedContract(null);
                }}
                className={cn(
                  'px-3 py-1 rounded-lg text-xs font-bold transition-all',
                  selectedTicker === t
                    ? 'bg-emerald-500 text-white shadow-md shadow-emerald-900/40 ring-1 ring-emerald-400'
                    : 'bg-slate-800 text-slate-400 hover:text-white'
                )}
              >
                {t} (${TICKER_DATA[t].currentPrice.toFixed(2)})
              </button>
            ))}
          </div>
        </div>

        {/* DTE Selector */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-slate-400">Экспирация:</span>
          <div className="flex items-center gap-1">
            {[
              { id: '0', label: '0 DTE (Сегодня)' },
              { id: '1', label: '1 DTE (Завтра)' },
              { id: '3', label: '3 DTE (Пятница)' },
            ].map((d) => (
              <button
                key={d.id}
                onClick={() => setDte(d.id as any)}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-xs font-medium transition-all',
                  dte === d.id
                    ? 'bg-purple-600 text-white font-semibold'
                    : 'bg-slate-800 text-slate-400 hover:text-white'
                )}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Webull-style Legend & Advice */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
        <div className="bg-slate-900/60 border border-slate-800/80 p-2.5 rounded-lg flex items-center gap-2">
          <div className="w-3 h-3 rounded bg-blue-500/30 border border-blue-400/80 shrink-0" />
          <span className="text-slate-300">
            <strong>Зона ITM (В деньгах):</strong> подсвечена синим. Выше цены для Call, ниже цены для Put.
          </span>
        </div>
        <div className="bg-slate-900/60 border border-slate-800/80 p-2.5 rounded-lg flex items-center gap-2">
          <div className="w-3 h-3 rounded bg-emerald-500/30 border border-emerald-500/80 shrink-0" />
          <span className="text-slate-300">
            <strong>Дельта 0.30–0.50:</strong> оптимальный страйк для интрадей торговли (высокая отдача).
          </span>
        </div>
        <div className="bg-slate-900/60 border border-slate-800/80 p-2.5 rounded-lg flex items-center gap-2">
          <Zap className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
          <span className="text-slate-300">
            Кликните на <strong>Ask</strong> любого Call/Put для расчёта взрывной Гаммы.
          </span>
        </div>
      </div>

      {/* Option Chain Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950 shadow-xl">
        <table className="w-full text-xs font-mono tabular-nums text-right">
          <thead>
            {/* Super Header */}
            <tr className="border-b border-slate-800 bg-slate-900/90 text-[11px] font-sans font-bold">
              <th colSpan={6} className="py-2.5 px-3 text-center text-emerald-400 bg-emerald-950/20 border-r border-slate-800">
                CALLS (Игра на повышение / Long)
              </th>
              <th className="py-2.5 px-3 text-center text-white bg-slate-800/80 border-r border-slate-800 font-mono">
                СТРАЙК
              </th>
              <th colSpan={6} className="py-2.5 px-3 text-center text-rose-400 bg-rose-950/20">
                PUTS (Игра на понижение / Short)
              </th>
            </tr>
            {/* Columns Header */}
            <tr className="border-b border-slate-800 bg-slate-900/50 text-[10px] text-slate-400">
              <th className="py-2 px-1 sm:px-2 text-left">IV</th>
              <th className="py-2 px-1 sm:px-2">OI</th>
              <th className="py-2 px-1 sm:px-2">Vol</th>
              <th className="py-2 px-1 sm:px-2 text-emerald-400 font-semibold">Δ Delta</th>
              <th className="py-2 px-1 sm:px-2 text-slate-200">Bid</th>
              <th className="py-2 px-1 sm:px-2 text-slate-200 border-r border-slate-800">Ask</th>
              <th className="py-2 px-2 sm:px-3 text-center text-white bg-slate-900 font-bold border-r border-slate-800">
                Strike
              </th>
              <th className="py-2 px-1 sm:px-2 text-slate-200">Bid</th>
              <th className="py-2 px-1 sm:px-2 text-slate-200">Ask</th>
              <th className="py-2 px-1 sm:px-2 text-rose-400 font-semibold">Δ Delta</th>
              <th className="py-2 px-1 sm:px-2">Vol</th>
              <th className="py-2 px-1 sm:px-2">OI</th>
              <th className="py-2 px-1 sm:px-2 text-right">IV</th>
            </tr>
          </thead>
          <tbody>
            {data.strikes.map((row, idx) => {
              const isATM = Math.abs(row.strike - data.currentPrice) <= (selectedTicker === 'NVDA' ? 1.5 : 2.5);
              const isCallITM = row.strike <= data.currentPrice;
              const isPutITM = row.strike >= data.currentPrice;

              // Author's rule: Optimal strike for intraday is Delta 0.30 to 0.50!
              const isTargetCallDelta = row.call.delta >= 0.30 && row.call.delta <= 0.52;
              const isTargetPutDelta = Math.abs(row.put.delta) >= 0.30 && Math.abs(row.put.delta) <= 0.52;

              const isCallSelected = selectedContract?.type === 'CALL' && selectedContract.strike === row.strike;
              const isPutSelected = selectedContract?.type === 'PUT' && selectedContract.strike === row.strike;

              // Check if we need to show the Webull current price divider before this row
              const prevRow = data.strikes[idx - 1];
              const showDivider = prevRow && prevRow.strike < data.currentPrice && row.strike >= data.currentPrice;

              return (
                <React.Fragment key={row.strike}>
                  {showDivider && (
                    <tr className="bg-slate-900 border-y-2 border-cyan-500/80 text-[11px] font-sans font-bold">
                      <td colSpan={6} className="py-1 px-3 text-left text-cyan-400 bg-blue-950/60 border-r border-cyan-500/40">
                        <span className="flex items-center gap-1.5">
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-600 text-white font-black">▲ ITM</span>
                          <span>Коллы В ДЕНЬГАХ (Выше рынка)</span>
                        </span>
                      </td>
                      <td className="py-1 px-3 text-center text-cyan-300 bg-cyan-950/80 font-mono font-black border-r border-cyan-500/40 whitespace-nowrap">
                        {selectedTicker}: ${data.currentPrice.toFixed(2)}
                      </td>
                      <td colSpan={6} className="py-1 px-3 text-right text-purple-400 bg-blue-950/60">
                        <span className="flex items-center justify-end gap-1.5">
                          <span>Путы В ДЕНЬГАХ (Ниже рынка)</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-600 text-white font-black">ITM ▼</span>
                        </span>
                      </td>
                    </tr>
                  )}
                  <tr
                    className={cn(
                      'border-b border-slate-850 hover:bg-slate-900/70 transition-colors',
                      isATM && 'bg-amber-500/10'
                    )}
                  >
                    {/* CALLS Side */}
                    <td className={cn('py-1.5 px-1 sm:px-2 text-left text-slate-500', isCallITM && 'bg-blue-950/40')}>
                      {row.call.iv}%
                    </td>
                    <td className={cn('py-1.5 px-1 sm:px-2 text-slate-400', isCallITM && 'bg-blue-950/40')}>
                      {row.call.oi.toLocaleString()}
                    </td>
                    <td className={cn('py-1.5 px-1 sm:px-2 text-slate-400', isCallITM && 'bg-blue-950/40')}>
                      {row.call.volume.toLocaleString()}
                    </td>
                    <td
                      className={cn(
                        'py-1.5 px-1 sm:px-2 font-semibold',
                        isCallITM && 'bg-blue-950/40',
                        isTargetCallDelta ? 'text-emerald-300 font-bold bg-emerald-500/20' : 'text-emerald-400/80'
                      )}
                    >
                      {isTargetCallDelta && '★ '}{row.call.delta.toFixed(2)}
                    </td>
                    <td className={cn('py-1.5 px-1 sm:px-2 text-slate-300', isCallITM && 'bg-blue-950/40')}>
                      ${row.call.bid.toFixed(2)}
                    </td>
                    <td
                      onClick={() =>
                        setSelectedContract({
                          type: 'CALL',
                          strike: row.strike,
                          bid: row.call.bid,
                          ask: row.call.ask,
                          delta: row.call.delta,
                          gamma: row.call.gamma,
                          theta: row.call.theta,
                        })
                      }
                      className={cn(
                        'py-1.5 px-1 sm:px-2 cursor-pointer font-bold border-r border-slate-800 transition-all',
                        isCallSelected
                          ? 'bg-emerald-500 text-white'
                          : isCallITM
                            ? 'bg-blue-950/60 text-emerald-300 hover:bg-emerald-500/30'
                            : 'text-emerald-400 hover:bg-emerald-500/20'
                      )}
                    >
                      ${row.call.ask.toFixed(2)}
                    </td>

                    {/* CENTER: Strike */}
                    <td
                      className={cn(
                        'py-1.5 px-2 sm:px-3 text-center font-bold text-sm border-r border-slate-800 select-none',
                        isATM
                          ? 'bg-amber-500/30 text-amber-300 ring-2 ring-amber-400/50'
                          : 'bg-slate-900 text-slate-200'
                      )}
                    >
                      <div className="flex items-center justify-center gap-1">
                        <span>{row.strike}</span>
                        {isATM && (
                          <span className="text-[9px] px-1 py-0.2 rounded bg-amber-500 text-slate-950 font-black">
                            ATM
                          </span>
                        )}
                      </div>
                    </td>

                    {/* PUTS Side */}
                    <td className={cn('py-1.5 px-1 sm:px-2 text-slate-300', isPutITM && 'bg-blue-950/40')}>
                      ${row.put.bid.toFixed(2)}
                    </td>
                    <td
                      onClick={() =>
                        setSelectedContract({
                          type: 'PUT',
                          strike: row.strike,
                          bid: row.put.bid,
                          ask: row.put.ask,
                          delta: row.put.delta,
                          gamma: row.put.gamma,
                          theta: row.put.theta,
                        })
                      }
                      className={cn(
                        'py-1.5 px-1 sm:px-2 cursor-pointer font-bold transition-all',
                        isPutSelected
                          ? 'bg-rose-500 text-white'
                          : isPutITM
                            ? 'bg-blue-950/60 text-rose-300 hover:bg-rose-500/30'
                            : 'text-rose-400 hover:bg-rose-500/20'
                      )}
                    >
                      ${row.put.ask.toFixed(2)}
                    </td>
                    <td
                      className={cn(
                        'py-1.5 px-1 sm:px-2 font-semibold',
                        isPutITM && 'bg-blue-950/40',
                        isTargetPutDelta ? 'text-rose-300 font-bold bg-rose-500/20' : 'text-rose-400/80'
                      )}
                    >
                      {isTargetPutDelta && '★ '}{row.put.delta.toFixed(2)}
                    </td>
                    <td className={cn('py-1.5 px-1 sm:px-2 text-slate-400', isPutITM && 'bg-blue-950/40')}>
                      {row.put.volume.toLocaleString()}
                    </td>
                    <td className={cn('py-1.5 px-1 sm:px-2 text-slate-400', isPutITM && 'bg-blue-950/40')}>
                      {row.put.oi.toLocaleString()}
                    </td>
                    <td className={cn('py-1.5 px-1 sm:px-2 text-right text-slate-500', isPutITM && 'bg-blue-950/40')}>
                      {row.put.iv}%
                    </td>
                  </tr>
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Selected Contract Trade Simulator */}
      {selectedContract ? (
        <div
          className={cn(
            'p-4 rounded-xl border backdrop-blur-md space-y-3 shadow-xl transition-all',
            selectedContract.type === 'CALL'
              ? 'border-emerald-500/40 bg-emerald-950/20'
              : 'border-rose-500/40 bg-rose-950/20'
          )}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  'px-2 py-0.5 rounded text-xs font-black uppercase tracking-wider',
                  selectedContract.type === 'CALL'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-rose-500 text-white'
                )}
              >
                {selectedContract.type} ${selectedContract.strike}
              </span>
              <span className="text-sm font-bold text-white">
                {selectedTicker} {dte} DTE · Премия: ${selectedContract.ask.toFixed(2)}
              </span>
            </div>
            <button
              onClick={() => setSelectedContract(null)}
              className="text-xs text-slate-400 hover:text-white"
            >
              ✕ Сбросить выбор
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="bg-slate-900/80 p-2.5 rounded-lg border border-slate-800">
              <span className="text-slate-400 block text-[11px]">Стоимость 1 контракта (100 шт):</span>
              <strong className="text-sm font-bold text-white font-mono">
                ${(selectedContract.ask * 100).toFixed(0)}
              </strong>
            </div>
            <div className="bg-slate-900/80 p-2.5 rounded-lg border border-slate-800">
              <span className="text-slate-400 block text-[11px]">Максимальный риск (убыток):</span>
              <strong className="text-sm font-bold text-rose-400 font-mono">
                -${(selectedContract.ask * 100).toFixed(0)} (100% премии)
              </strong>
            </div>
            <div className="bg-slate-900/80 p-2.5 rounded-lg border border-slate-800">
              <span className="text-slate-400 block text-[11px]">Точка безубытка при экспирации:</span>
              <strong className="text-sm font-bold text-cyan-300 font-mono">
                $
                {selectedContract.type === 'CALL'
                  ? (selectedContract.strike + selectedContract.ask).toFixed(2)
                  : (selectedContract.strike - selectedContract.ask).toFixed(2)}
              </strong>
            </div>
            <div className="bg-slate-900/80 p-2.5 rounded-lg border border-slate-800">
              <span className="text-slate-400 block text-[11px]">Дельта / Тета распад:</span>
              <span className="text-xs font-mono text-slate-200">
                Δ: <strong>{selectedContract.delta.toFixed(2)}</strong> | Θ: <strong>{selectedContract.theta.toFixed(2)}$/день</strong>
              </span>
            </div>
          </div>

          {/* Quick Scenario Calculation */}
          <div className="bg-slate-950/70 p-3.5 rounded-lg border border-slate-800/80 text-xs text-slate-300 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
              <div className="font-semibold text-white flex items-center gap-1.5">
                <Calculator className="h-4 w-4 text-emerald-400" />
                Расчёт прибыли при импульсе БА на $2.00 (Эффект Гаммы 0–1 DTE):
              </div>
              {/* Volatility mode switch */}
              <div className="flex items-center gap-1 bg-slate-900 p-0.5 rounded-lg border border-slate-800">
                <button
                  onClick={() => setMarketMode('high_gamma')}
                  className={cn(
                    'px-2 py-0.5 rounded text-[11px] font-semibold transition-all',
                    marketMode === 'high_gamma'
                      ? 'bg-amber-500 text-slate-950 font-bold shadow'
                      : 'text-slate-400 hover:text-white'
                  )}
                >
                  ⚡ Волатильный день (High Gamma)
                </button>
                <button
                  onClick={() => setMarketMode('normal')}
                  className={cn(
                    'px-2 py-0.5 rounded text-[11px] font-semibold transition-all',
                    marketMode === 'normal'
                      ? 'bg-slate-700 text-white font-bold'
                      : 'text-slate-400 hover:text-white'
                  )}
                >
                  🌤 Спокойный день
                </button>
              </div>
            </div>

            {/* Calculations depending on marketMode */}
            {marketMode === 'high_gamma' ? (
              <div className="space-y-1.5">
                <p className="text-[11px] leading-relaxed">
                  В импульсный день на <strong>0–1 DTE</strong> из-за колоссальной <strong>Гаммы (γ={selectedContract.gamma.toFixed(2)})</strong> дельта опциона стремительно взлетает вглубь ITM (от 0.35–0.50 к 0.85–0.95). Прибыль исчисляется сотнями процентов:
                </p>
                <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-between">
                  <div>
                    <span className="text-slate-400 text-[11px] block">Рост стоимости контракта (100 шт):</span>
                    <strong className="text-sm font-bold text-emerald-400 font-mono">
                      +${Math.round(selectedContract.ask * 100 * (1.8 + selectedContract.gamma * 8))} (+{Math.round((1.8 + selectedContract.gamma * 8) * 100)}%)
                    </strong>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-400 text-[11px] block">Итоговая премия:</span>
                    <strong className="text-sm font-bold text-white font-mono">
                      ${(selectedContract.ask * (1 + 1.8 + selectedContract.gamma * 8)).toFixed(2)}
                    </strong>
                  </div>
                </div>
                <p className="text-[10px] text-amber-300">
                  🔥 Результат из практики: на 0 DTE в трендовые дни доходность достигает сотен процентов (+210% на QQQ, +346% на TSLA за считанные десятки минут).
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">
                <p className="text-[11px] leading-relaxed">
                  В спокойный день без резкого взрыва волатильности опцион прибавляет по стандартной линейной Дельте:
                </p>
                <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between">
                  <div>
                    <span className="text-slate-400 text-[11px] block">Прирост на контракт:</span>
                    <strong className="text-sm font-bold text-emerald-400 font-mono">
                      +${Math.round(Math.abs(selectedContract.delta) * 200)} (+{Math.round((Math.abs(selectedContract.delta) * 2.0 / selectedContract.ask) * 100)}%)
                    </strong>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-400 text-[11px] block">Итоговая премия:</span>
                    <strong className="text-sm font-bold text-white font-mono">
                      ${(selectedContract.ask + Math.abs(selectedContract.delta) * 2.0).toFixed(2)}
                    </strong>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="text-center py-3 px-4 rounded-xl border border-dashed border-slate-800 text-xs text-slate-500">
          👆 Выберите любой контракт в таблице выше (кликните по цене Ask), чтобы рассчитать стоимость, риск и прибыль.
        </div>
      )}
    </div>
  );
}
