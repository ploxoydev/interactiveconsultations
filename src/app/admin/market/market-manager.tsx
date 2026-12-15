'use client';

import React, { useState, useEffect } from 'react';
import { RefreshCw, TrendingUp, TrendingDown, Radio } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface QuoteItem {
  symbol: string;
  price: number;
  changePct: number;
  name: string;
}

interface FundItem {
  symbol: string;
  name: string;
  pe: number | null;
  peg: number | null;
  dividendYield: number | null;
  marketCap: number | null;
  sector?: string | null;
}

export function MarketManager({ initialSymbols }: { initialSymbols: string[] }) {
  const [symbols] = useState<string[]>(initialSymbols);
  const [quotes, setQuotes] = useState<Record<string, QuoteItem>>({});
  const [fundamentals, setFundamentals] = useState<Record<string, FundItem>>({});
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [source, setSource] = useState<string>('Yahoo Finance (Live)');
  const [loading, setLoading] = useState(false);

  const fetchLive = async (force = false) => {
    setLoading(true);
    try {
      const url = `/api/market?symbols=${symbols.join(',')}${force ? '&refresh=true' : ''}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.quotes) setQuotes(data.quotes);
      if (data.fundamentals) setFundamentals(data.fundamentals);
      if (data.lastUpdated) setLastUpdated(data.lastUpdated);
      if (data.source) setSource(data.source);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLive(false);
  }, []);

  return (
    <div className="space-y-6">
      {/* Control bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl border border-slate-800 bg-slate-900/60">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs">
            <Radio className="h-3 w-3 animate-pulse" />
            <span>{source}</span>
          </div>
          {lastUpdated && (
            <span className="text-xs text-slate-500">
              Посл. обновление: {new Date(lastUpdated).toLocaleTimeString('ru-RU')}
            </span>
          )}
        </div>

        <Button
          onClick={() => fetchLive(true)}
          disabled={loading}
          variant="outline"
          size="sm"
          className="gap-2 border-slate-700 bg-slate-800 text-slate-200 hover:text-white hover:bg-slate-700"
        >
          <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
          {loading ? 'Загрузка котировок...' : 'Обновить сейчас'}
        </Button>
      </div>

      {/* Live Quotes Table */}
      <div className="rounded-xl border border-slate-800 overflow-hidden bg-slate-900/40">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900/80 text-slate-400">
                <th className="text-left p-3 font-semibold">Тикер</th>
                <th className="text-left p-3 font-semibold">Название</th>
                <th className="text-right p-3 font-semibold">Цена ($)</th>
                <th className="text-right p-3 font-semibold">Изм. 24ч</th>
                <th className="text-right p-3 font-semibold">P/E</th>
                <th className="text-right p-3 font-semibold">PEG</th>
                <th className="text-right p-3 font-semibold">Див. доходность</th>
                <th className="text-right p-3 font-semibold">Капитализация</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {symbols.map(sym => {
                const q = quotes[sym];
                const f = fundamentals[sym];
                const price = q?.price ?? 0;
                const change = q?.changePct ?? 0;
                const isPositive = change >= 0;

                return (
                  <tr key={sym} className="hover:bg-slate-800/30 transition-colors">
                    <td className="p-3 font-bold text-slate-200">{sym}</td>
                    <td className="p-3 font-sans text-slate-300 max-w-[180px] truncate">
                      {f?.name || q?.name || sym}
                    </td>
                    <td className="p-3 text-right text-slate-100 font-bold tabular-nums">
                      {price > 0 ? `$${price.toFixed(2)}` : '—'}
                    </td>
                    <td className="p-3 text-right tabular-nums">
                      {price > 0 ? (
                        <span className={cn('inline-flex items-center gap-0.5', isPositive ? 'text-emerald-400' : 'text-rose-400')}>
                          {isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                          {isPositive ? '+' : ''}{change.toFixed(2)}%
                        </span>
                      ) : '—'}
                    </td>
                    <td className="p-3 text-right text-slate-300 tabular-nums">
                      {f?.pe ? f.pe.toFixed(1) : '—'}
                    </td>
                    <td className="p-3 text-right text-slate-300 tabular-nums">
                      {f?.peg ? f.peg.toFixed(2) : '—'}
                    </td>
                    <td className="p-3 text-right text-slate-300 tabular-nums">
                      {f?.dividendYield ? `${(f.dividendYield * 100).toFixed(2)}%` : '—'}
                    </td>
                    <td className="p-3 text-right text-slate-400 tabular-nums">
                      {f?.marketCap ? (
                        f.marketCap >= 1e12
                          ? `$${(f.marketCap / 1e12).toFixed(2)}T`
                          : `$${(f.marketCap / 1e9).toFixed(1)}B`
                      ) : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
