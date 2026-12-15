'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import { BarChart3 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLiveSession } from '@/components/session/session-context';
import { useMirroredWidgetState } from '@/components/session/mirror-context';

// 2D Order Book visualization (3D via R3F planned for Phase 7)
// Shows bid/ask depth in a horizontal bar chart

interface OrderLevel {
  price: number;
  size: number;
  total: number; // cumulative
}

function generateMockOrderBook(midPrice: number, seed: number = 42): { bids: OrderLevel[]; asks: OrderLevel[] } {
  let state = seed;
  function rand() { state = (state * 1103515245 + 12345) & 0x7fffffff; return state / 0x7fffffff; }

  const levels = 15;
  const spread = midPrice * 0.001; // 0.1% spread
  const bids: OrderLevel[] = [];
  const asks: OrderLevel[] = [];

  let bidTotal = 0;
  for (let i = 0; i < levels; i++) {
    const price = midPrice - spread / 2 - i * midPrice * 0.001;
    const size = Math.round(50 + rand() * 500 + i * 30);
    bidTotal += size;
    bids.push({ price: Math.round(price * 100) / 100, size, total: bidTotal });
  }

  let askTotal = 0;
  for (let i = 0; i < levels; i++) {
    const price = midPrice + spread / 2 + i * midPrice * 0.001;
    const size = Math.round(50 + rand() * 500 + i * 20);
    askTotal += size;
    asks.push({ price: Math.round(price * 100) / 100, size, total: askTotal });
  }

  return { bids, asks };
}

const ASSETS = [
  { symbol: 'SPY', name: 'S&P 500 ETF', price: 580.25 },
  { symbol: 'AAPL', name: 'Apple', price: 232.50 },
  { symbol: 'NVDA', name: 'NVIDIA', price: 148.75 },
  { symbol: 'QQQ', name: 'NASDAQ 100', price: 505.30 },
];

export default function OrderBookWidget() {
  const { emitWidgetState } = useLiveSession();
  const mirrored = useMirroredWidgetState('order-book');
  const [selectedAsset, setSelectedAsset] = useState(ASSETS[0]);

  useEffect(() => {
    if (mirrored?.symbol) {
      const found = ASSETS.find((a) => a.symbol === mirrored.symbol);
      if (found) setSelectedAsset(found);
    }
  }, [mirrored]);

  useEffect(() => {
    emitWidgetState('order-book', { symbol: selectedAsset.symbol, price: selectedAsset.price });
  }, [selectedAsset, emitWidgetState]);

  const book = useMemo(() => {
    return generateMockOrderBook(selectedAsset.price, selectedAsset.symbol.charCodeAt(0));
  }, [selectedAsset]);

  const maxTotal = Math.max(book.bids[book.bids.length - 1]?.total ?? 1, book.asks[book.asks.length - 1]?.total ?? 1);

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <BarChart3 className="h-5 w-5 text-emerald-400" />
        <h3 className="text-lg font-bold text-slate-100">Стакан ордеров</h3>
      </div>

      <p className="text-sm text-slate-400">
        Стакан показывает спрос (bids, зелёный) и предложение (asks, красный). Глубина = сколько акций хотят купить/продать на каждом уровне цены.
      </p>

      {/* Asset selector */}
      <div className="flex gap-1.5">
        {ASSETS.map(a => (
          <button key={a.symbol} onClick={() => setSelectedAsset(a)}
            className={cn('rounded-md px-2.5 py-1 text-xs transition-all border',
              selectedAsset.symbol === a.symbol
                ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300'
                : 'border-slate-700 bg-slate-800/50 text-slate-400 hover:border-slate-600'
            )}>
            {a.symbol}
          </button>
        ))}
      </div>

      {/* Order Book */}
      <div className="grid grid-cols-2 gap-1">
        {/* Bids (buy) */}
        <div>
          <div className="flex justify-between text-xs text-slate-500 mb-1 px-1">
            <span>Объём</span><span>Bid (покупка)</span>
          </div>
          {book.bids.map((level, i) => (
            <div key={i} className="relative h-6 flex items-center mb-0.5">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${(level.total / maxTotal) * 100}%` }}
                transition={{ delay: i * 0.03 }}
                className="absolute right-0 h-full bg-emerald-500/20 rounded-l-sm"
              />
              <div className="relative flex justify-between w-full px-1 text-xs">
                <span className="text-slate-500 font-mono tabular-nums">{level.size}</span>
                <span className="text-emerald-400 font-mono tabular-nums">${level.price.toFixed(2)}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Asks (sell) */}
        <div>
          <div className="flex justify-between text-xs text-slate-500 mb-1 px-1">
            <span>Ask (продажа)</span><span>Объём</span>
          </div>
          {book.asks.map((level, i) => (
            <div key={i} className="relative h-6 flex items-center mb-0.5">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${(level.total / maxTotal) * 100}%` }}
                transition={{ delay: i * 0.03 }}
                className="absolute left-0 h-full bg-rose-500/20 rounded-r-sm"
              />
              <div className="relative flex justify-between w-full px-1 text-xs">
                <span className="text-rose-400 font-mono tabular-nums">${level.price.toFixed(2)}</span>
                <span className="text-slate-500 font-mono tabular-nums">{level.size}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Spread */}
      <div className="flex justify-center">
        <div className="rounded-lg bg-slate-800/50 border border-slate-700/50 px-4 py-2 text-center">
          <p className="text-xs text-slate-500">Спред</p>
          <p className="text-sm font-bold text-slate-200 font-mono tabular-nums">
            ${(book.asks[0].price - book.bids[0].price).toFixed(2)}
            <span className="text-slate-500 text-xs ml-1">
              ({((book.asks[0].price - book.bids[0].price) / selectedAsset.price * 100).toFixed(3)}%)
            </span>
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-3">
        <p className="text-xs text-slate-400">
          <span className="text-blue-400 font-medium">Как читать:</span> Зелёные бары слева — заявки на покупку (bids). 
          Красные справа — на продажу (asks). Чем шире бар — тем больше объём. 
          Спред — разница между лучшим bid и ask.
        </p>
      </div>

      <p className="text-xs text-slate-600 italic">Симулированные данные. Реальный стакан обновляется в реальном времени.</p>
    </div>
  );
}
