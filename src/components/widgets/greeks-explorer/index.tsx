'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Activity } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLiveSession } from '@/components/session/session-context';
import { useMirroredWidgetState } from '@/components/session/mirror-context';

// Black-Scholes Greeks calculator (simplified)
function blackScholes(S: number, K: number, T: number, r: number, sigma: number) {
  if (T <= 0 || sigma <= 0) return { callPrice: Math.max(0, S - K), putPrice: Math.max(0, K - S), delta: S > K ? 1 : 0, gamma: 0, theta: 0, vega: 0 };

  const d1 = (Math.log(S / K) + (r + sigma * sigma / 2) * T) / (sigma * Math.sqrt(T));
  const d2 = d1 - sigma * Math.sqrt(T);
  const nd1 = normCDF(d1);
  const nd2 = normCDF(d2);
  const nPd1 = normPDF(d1);

  const callPrice = S * nd1 - K * Math.exp(-r * T) * nd2;
  const putPrice = K * Math.exp(-r * T) * (1 - nd2) - S * (1 - nd1);
  const delta = nd1;
  const gamma = nPd1 / (S * sigma * Math.sqrt(T));
  const theta = -(S * nPd1 * sigma) / (2 * Math.sqrt(T)) - r * K * Math.exp(-r * T) * nd2;
  const vega = S * nPd1 * Math.sqrt(T);

  return { callPrice, putPrice, delta, gamma, theta: theta / 365, vega: vega / 100 };
}

function normCDF(x: number): number {
  const a1 = 0.254829592, a2 = -0.284496736, a3 = 1.421413741, a4 = -1.453152027, a5 = 1.061405429, p = 0.3275911;
  const sign = x < 0 ? -1 : 1;
  x = Math.abs(x) / Math.SQRT2;
  const t = 1 / (1 + p * x);
  const y = 1 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);
  return 0.5 * (1 + sign * y);
}

function normPDF(x: number): number {
  return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
}

export default function GreeksExplorerWidget() {
  const { emitWidgetState } = useLiveSession();
  const mirrored = useMirroredWidgetState('greeks-explorer');
  const emitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [stockPrice, setStockPrice] = useState(100);
  const [strike, setStrike] = useState(100);
  const [daysToExpiry, setDaysToExpiry] = useState(30);
  const [volatility, setVolatility] = useState(25);
  const [riskFreeRate] = useState(5);

  // Sync incoming client state when viewed inside Consultant HostPanel
  useEffect(() => {
    if (!mirrored) return;
    if (typeof mirrored.stockPrice === 'number') setStockPrice(mirrored.stockPrice);
    if (typeof mirrored.strike === 'number') setStrike(mirrored.strike);
    if (typeof mirrored.daysToExpiry === 'number') setDaysToExpiry(mirrored.daysToExpiry);
    if (typeof mirrored.volatility === 'number') setVolatility(mirrored.volatility);
  }, [mirrored]);

  useEffect(() => {
    if (emitTimerRef.current) clearTimeout(emitTimerRef.current);
    emitTimerRef.current = setTimeout(() => {
      emitWidgetState('greeks-explorer', {
        stockPrice,
        strike,
        daysToExpiry,
        volatility,
      });
    }, 180);
    return () => {
      if (emitTimerRef.current) clearTimeout(emitTimerRef.current);
    };
  }, [stockPrice, strike, daysToExpiry, volatility, emitWidgetState]);

  const T = daysToExpiry / 365;
  const sigma = volatility / 100;
  const r = riskFreeRate / 100;

  const bs = useMemo(() => blackScholes(stockPrice, strike, T, r, sigma), [stockPrice, strike, T, r, sigma]);

  // Surface data: how call price changes with S and sigma
  const surface = useMemo(() => {
    const rows: { s: number; vol: number; price: number }[] = [];
    for (let s = 70; s <= 130; s += 5) {
      for (let v = 10; v <= 50; v += 5) {
        const result = blackScholes(s, strike, T, r, v / 100);
        rows.push({ s, vol: v, price: result.callPrice });
      }
    }
    return rows;
  }, [strike, T, r]);

  const maxSurfPrice = Math.max(...surface.map(r => r.price), 1);

  const greeks = [
    { name: 'Delta (Δ)', value: bs.delta.toFixed(3), desc: 'Изменение цены опциона при движении акции на $1', color: 'text-emerald-400' },
    { name: 'Gamma (Γ)', value: bs.gamma.toFixed(4), desc: 'Скорость изменения Delta', color: 'text-blue-400' },
    { name: 'Theta (Θ)', value: bs.theta.toFixed(3), desc: 'Потеря стоимости за 1 день (временной распад)', color: 'text-rose-400' },
    { name: 'Vega (ν)', value: bs.vega.toFixed(3), desc: 'Чувствительность к изменению волатильности на 1%', color: 'text-purple-400' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <Activity className="h-5 w-5 text-purple-400" />
        <h3 className="text-lg font-bold text-slate-100">Греки опциона</h3>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <div className="flex justify-between">
            <label className="text-xs text-slate-500">Цена акции</label>
            <span className="text-xs text-emerald-400 font-mono tabular-nums">${stockPrice}</span>
          </div>
          <input type="range" min={70} max={130} value={stockPrice} onChange={e => setStockPrice(Number(e.target.value))}
            className="w-full h-1.5 accent-emerald-500" />
        </div>
        <div className="space-y-1">
          <div className="flex justify-between">
            <label className="text-xs text-slate-500">Страйк</label>
            <span className="text-xs text-emerald-400 font-mono tabular-nums">${strike}</span>
          </div>
          <input type="range" min={70} max={130} value={strike} onChange={e => setStrike(Number(e.target.value))}
            className="w-full h-1.5 accent-emerald-500" />
        </div>
        <div className="space-y-1">
          <div className="flex justify-between">
            <label className="text-xs text-slate-500">Дней до экспирации</label>
            <span className="text-xs text-emerald-400 font-mono tabular-nums">{daysToExpiry}д</span>
          </div>
          <input type="range" min={1} max={365} value={daysToExpiry} onChange={e => setDaysToExpiry(Number(e.target.value))}
            className="w-full h-1.5 accent-emerald-500" />
        </div>
        <div className="space-y-1">
          <div className="flex justify-between">
            <label className="text-xs text-slate-500">Волатильность (IV)</label>
            <span className="text-xs text-emerald-400 font-mono tabular-nums">{volatility}%</span>
          </div>
          <input type="range" min={5} max={80} value={volatility} onChange={e => setVolatility(Number(e.target.value))}
            className="w-full h-1.5 accent-purple-500" />
        </div>
      </div>

      {/* Prices */}
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-lg bg-emerald-500/5 border border-emerald-500/20 p-3 text-center">
          <p className="text-xs text-slate-500">Call цена</p>
          <p className="text-xl font-bold text-emerald-400 font-mono tabular-nums">${bs.callPrice.toFixed(2)}</p>
        </div>
        <div className="rounded-lg bg-rose-500/5 border border-rose-500/20 p-3 text-center">
          <p className="text-xs text-slate-500">Put цена</p>
          <p className="text-xl font-bold text-rose-400 font-mono tabular-nums">${bs.putPrice.toFixed(2)}</p>
        </div>
      </div>

      {/* Greeks */}
      <div className="grid grid-cols-2 gap-2">
        {greeks.map(g => (
          <div key={g.name} className="rounded-lg bg-slate-800/30 border border-slate-700/50 p-2.5">
            <div className="flex justify-between items-baseline">
              <span className="text-xs text-slate-400">{g.name}</span>
              <span className={cn('text-sm font-bold font-mono tabular-nums', g.color)}>{g.value}</span>
            </div>
            <p className="text-[10px] text-slate-600 mt-0.5">{g.desc}</p>
          </div>
        ))}
      </div>

      {/* Heatmap: price vs volatility */}
      <div>
        <h4 className="text-sm font-semibold text-slate-300 mb-2">Heatmap: цена Call (акция × волатильность)</h4>
        <div className="grid gap-px" style={{ gridTemplateColumns: `repeat(9, 1fr)` }}>
          {surface.map((cell, i) => {
            const intensity = cell.price / maxSurfPrice;
            return (
              <div key={i}
                className="aspect-square rounded-sm text-[8px] flex items-center justify-center text-slate-300"
                style={{ backgroundColor: `rgba(16, 185, 129, ${intensity * 0.8})` }}
                title={`S=$${cell.s}, IV=${cell.vol}%, Call=$${cell.price.toFixed(2)}`}>
                {i < 9 && <span className="text-slate-500">{cell.vol}%</span>}
              </div>
            );
          })}
        </div>
        <div className="flex justify-between text-xs text-slate-600 mt-1">
          <span>$70</span><span>Цена акции →</span><span>$130</span>
        </div>
      </div>

      <p className="text-xs text-slate-600 italic">Black-Scholes модель. Упрощение для образовательных целей.</p>
    </div>
  );
}
