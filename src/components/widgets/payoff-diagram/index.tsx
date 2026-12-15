'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLiveSession } from '@/components/session/session-context';
import { useMirroredWidgetState } from '@/components/session/mirror-context';

type OptionType = 'call' | 'put';
type Strategy = 'long_call' | 'long_put' | 'covered_call' | 'protective_put';

const STRATEGIES: { id: Strategy; name: string; desc: string }[] = [
  { id: 'long_call', name: 'Покупка Call', desc: 'Право купить по страйку. Прибыль неограничена, убыток = премия.' },
  { id: 'long_put', name: 'Покупка Put', desc: 'Право продать по страйку. Прибыль при падении, убыток = премия.' },
  { id: 'covered_call', name: 'Covered Call', desc: 'Акция + продажа Call. Доход от премии, рост ограничен страйком.' },
  { id: 'protective_put', name: 'Protective Put', desc: 'Акция + покупка Put. Страховка от падения.' },
];

export default function PayoffDiagramWidget() {
  const { emitWidgetState } = useLiveSession();
  const mirrored = useMirroredWidgetState('payoff-diagram');
  const emitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [strategy, setStrategy] = useState<Strategy>('long_call');
  const [strike, setStrike] = useState(100);
  const [premium, setPremium] = useState(5);
  const [stockPrice, setStockPrice] = useState(100);

  useEffect(() => {
    if (!mirrored) return;
    if (typeof mirrored.strategy === 'string') setStrategy(mirrored.strategy as Strategy);
    if (typeof mirrored.strike === 'number') setStrike(mirrored.strike);
    if (typeof mirrored.premium === 'number') setPremium(mirrored.premium);
    if (typeof mirrored.stockPrice === 'number') setStockPrice(mirrored.stockPrice);
  }, [mirrored]);

  useEffect(() => {
    if (emitTimerRef.current) clearTimeout(emitTimerRef.current);
    emitTimerRef.current = setTimeout(() => {
      emitWidgetState('payoff-diagram', { strategy, strike, premium, stockPrice });
    }, 180);
    return () => {
      if (emitTimerRef.current) clearTimeout(emitTimerRef.current);
    };
  }, [strategy, strike, premium, stockPrice, emitWidgetState]);

  const payoffData = useMemo(() => {
    const points: { price: number; payoff: number }[] = [];
    for (let p = 50; p <= 150; p += 1) {
      let payoff = 0;
      switch (strategy) {
        case 'long_call':
          payoff = Math.max(0, p - strike) - premium;
          break;
        case 'long_put':
          payoff = Math.max(0, strike - p) - premium;
          break;
        case 'covered_call':
          payoff = (p - stockPrice) + premium - Math.max(0, p - strike);
          break;
        case 'protective_put':
          payoff = (p - stockPrice) - premium + Math.max(0, strike - p);
          break;
      }
      points.push({ price: p, payoff });
    }
    return points;
  }, [strategy, strike, premium, stockPrice]);

  const maxPayoff = Math.max(...payoffData.map(p => p.payoff));
  const minPayoff = Math.min(...payoffData.map(p => p.payoff));
  const range = maxPayoff - minPayoff || 1;
  const zeroY = ((maxPayoff) / range) * 100;
  const breakeven = strategy === 'long_call' ? strike + premium :
    strategy === 'long_put' ? strike - premium :
    strategy === 'covered_call' ? stockPrice - premium :
    stockPrice + premium - strike;

  const currentPayoff = payoffData.find(p => p.price === Math.round(stockPrice))?.payoff ?? 0;

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <TrendingUp className="h-5 w-5 text-emerald-400" />
        <h3 className="text-lg font-bold text-slate-100">Payoff опциона</h3>
      </div>

      {/* Strategy selector */}
      <div className="grid grid-cols-2 gap-2">
        {STRATEGIES.map(s => (
          <button key={s.id} onClick={() => setStrategy(s.id)}
            className={cn('text-left rounded-lg border p-2.5 text-xs transition-all',
              strategy === s.id ? 'border-emerald-500/50 bg-emerald-500/10' : 'border-slate-700 bg-slate-800/50 hover:border-slate-600'
            )}>
            <p className="font-medium text-slate-200">{s.name}</p>
            <p className="text-slate-500 mt-0.5">{s.desc}</p>
          </button>
        ))}
      </div>

      {/* Controls */}
      <div className="grid grid-cols-3 gap-3">
        <div className="space-y-1">
          <label className="text-xs text-slate-500">Страйк ($)</label>
          <input type="number" value={strike} onChange={e => setStrike(Number(e.target.value))}
            className="w-full bg-slate-800/50 border border-slate-700 rounded-lg p-2 text-sm text-slate-200 font-mono tabular-nums focus:outline-none focus:border-emerald-500/50" />
        </div>
        <div className="space-y-1">
          <label className="text-xs text-slate-500">Премия ($)</label>
          <input type="number" value={premium} onChange={e => setPremium(Number(e.target.value))}
            step={0.5} min={0.5}
            className="w-full bg-slate-800/50 border border-slate-700 rounded-lg p-2 text-sm text-slate-200 font-mono tabular-nums focus:outline-none focus:border-emerald-500/50" />
        </div>
        <div className="space-y-1">
          <label className="text-xs text-slate-500">Цена акции ($)</label>
          <input type="number" value={stockPrice} onChange={e => setStockPrice(Number(e.target.value))}
            className="w-full bg-slate-800/50 border border-slate-700 rounded-lg p-2 text-sm text-slate-200 font-mono tabular-nums focus:outline-none focus:border-emerald-500/50" />
        </div>
      </div>

      {/* Chart */}
      <div className="relative h-40 rounded-lg bg-slate-900/50 p-2">
        {/* Zero line */}
        <div className="absolute left-8 right-2 border-t border-dashed border-slate-600"
          style={{ top: `${zeroY}%` }}>
          <span className="absolute -top-3 -left-7 text-xs text-slate-600 font-mono">$0</span>
        </div>
        {/* Payoff curve */}
        <svg viewBox="0 0 100 100" className="w-full h-full" preserveAspectRatio="none">
          <polyline
            fill="none"
            stroke="url(#payoffGrad)"
            strokeWidth="0.8"
            points={payoffData.map((p, i) => {
              const x = (i / (payoffData.length - 1)) * 100;
              const y = ((maxPayoff - p.payoff) / range) * 100;
              return `${x},${y}`;
            }).join(' ')}
          />
          {/* Fill above/below zero */}
          <defs>
            <linearGradient id="payoffGrad" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor="#f43f5e" />
              <stop offset="50%" stopColor="#94a3b8" />
              <stop offset="100%" stopColor="#10b981" />
            </linearGradient>
          </defs>
        </svg>
        {/* Breakeven label */}
        <div className="absolute bottom-1 text-xs text-slate-500 font-mono"
          style={{ left: `${((breakeven - 50) / 100) * 100}%` }}>
          BE: ${breakeven.toFixed(0)}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-lg bg-slate-800/30 border border-slate-700/50 p-2.5 text-center">
          <p className="text-xs text-slate-500">Max прибыль</p>
          <p className="text-sm font-bold text-emerald-400 font-mono tabular-nums">
            {maxPayoff > 40 ? '∞' : `$${maxPayoff.toFixed(0)}`}
          </p>
        </div>
        <div className="rounded-lg bg-slate-800/30 border border-slate-700/50 p-2.5 text-center">
          <p className="text-xs text-slate-500">Max убыток</p>
          <p className="text-sm font-bold text-rose-400 font-mono tabular-nums">${Math.abs(minPayoff).toFixed(0)}</p>
        </div>
        <div className="rounded-lg bg-slate-800/30 border border-slate-700/50 p-2.5 text-center">
          <p className="text-xs text-slate-500">Безубыток</p>
          <p className="text-sm font-bold text-slate-300 font-mono tabular-nums">${breakeven.toFixed(0)}</p>
        </div>
      </div>

      <p className="text-xs text-slate-600 italic">Упрощённая модель. Не учитывает комиссии и временной распад.</p>
    </div>
  );
}
