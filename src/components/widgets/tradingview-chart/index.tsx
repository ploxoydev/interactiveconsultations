'use client';

/**
 * TradingView Chart Widget — embeds TradingView's Advanced Chart
 * with quick symbol (QQQ, SPY, TSLA, NVDA) and timeframe switching (1H, 5M, 2M, 1D).
 */
import React, { useState, useEffect, useRef } from 'react';
import { LineChart, BarChart2, Layers, Clock, ExternalLink } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLiveSession } from '@/components/session/session-context';

const SYMBOLS = [
  { symbol: 'NASDAQ:QQQ', label: 'QQQ (Nasdaq 100)', name: 'QQQ' },
  { symbol: 'AMEX:SPY', label: 'SPY (S&P 500)', name: 'SPY' },
  { symbol: 'NASDAQ:TSLA', label: 'TSLA (Tesla)', name: 'TSLA' },
  { symbol: 'NASDAQ:NVDA', label: 'NVDA (Nvidia)', name: 'NVDA' },
  { symbol: 'NASDAQ:AAPL', label: 'AAPL (Apple)', name: 'AAPL' },
];

const TIMEFRAMES = [
  { interval: '60', label: '1H (Часовые уровни)', short: '1H' },
  { interval: '5', label: '5M (Поиск сетапа)', short: '5M' },
  { interval: '2', label: '2M (Точка входа)', short: '2M' },
  { interval: 'D', label: '1D (Общий тренд)', short: '1D' },
];

export default function TradingViewWidget() {
  const [selectedSymbol, setSelectedSymbol] = useState(SYMBOLS[0].symbol);
  const [selectedInterval, setSelectedInterval] = useState('60');
  const containerRef = useRef<HTMLDivElement>(null);
  const { emitWidgetState } = useLiveSession();

  useEffect(() => {
    emitWidgetState('tradingview-chart', {
      symbol: selectedSymbol,
      interval: selectedInterval,
    });
  }, [selectedSymbol, selectedInterval, emitWidgetState]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Clear previous widget
    container.innerHTML = '';

    const widgetDiv = document.createElement('div');
    widgetDiv.className = 'tradingview-widget-container__widget';
    widgetDiv.style.height = '620px';
    widgetDiv.style.width = '100%';
    container.appendChild(widgetDiv);

    const script = document.createElement('script');
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
    script.type = 'text/javascript';
    script.async = true;
    script.innerHTML = JSON.stringify({
      autosize: true,
      symbol: selectedSymbol,
      interval: selectedInterval,
      timezone: 'America/New_York',
      theme: 'dark',
      style: '1', // Candlesticks
      locale: 'ru',
      enable_publishing: false,
      hide_top_toolbar: false,
      hide_legend: false,
      save_image: false,
      calendar: false,
      hide_volume: false,
      support_host: 'https://www.tradingview.com',
    });

    container.appendChild(script);

    return () => {
      if (container) {
        container.innerHTML = '';
      }
    };
  }, [selectedSymbol, selectedInterval]);

  return (
    <div className="space-y-3">
      {/* Control Bar: Symbols + Intervals */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/90 border border-slate-800 p-3 rounded-xl backdrop-blur-sm">
        {/* Symbol Selectors */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs text-slate-400 font-medium mr-1 flex items-center gap-1">
            <LineChart className="h-3.5 w-3.5 text-emerald-400" />
            Тикер:
          </span>
          {SYMBOLS.map((s) => (
            <button
              key={s.symbol}
              onClick={() => setSelectedSymbol(s.symbol)}
              className={cn(
                'px-2.5 py-1 rounded-lg text-xs font-semibold transition-all',
                selectedSymbol === s.symbol
                  ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/30'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700/60'
              )}
            >
              {s.name}
            </button>
          ))}
        </div>

        {/* Timeframe Selectors */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs text-slate-400 font-medium mr-1 flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-cyan-400" />
            ТФ:
          </span>
          {TIMEFRAMES.map((t) => (
            <button
              key={t.interval}
              onClick={() => setSelectedInterval(t.interval)}
              className={cn(
                'px-2.5 py-1 rounded-lg text-xs font-medium transition-all',
                selectedInterval === t.interval
                  ? 'bg-cyan-500 text-white font-semibold shadow-sm shadow-cyan-500/30'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700/60'
              )}
              title={t.label}
            >
              {t.short}
            </button>
          ))}
        </div>
      </div>

      {/* TradingView Container */}
      <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950 h-[620px] w-full shadow-2xl relative">
        <div
          ref={containerRef}
          className="tradingview-widget-container h-full w-full"
        />
      </div>

      {/* Context Hint */}
      <div className="flex items-center justify-between text-[11px] text-slate-400 px-2">
        <span>
          💡 <strong>Правило дейтрейдера:</strong> Постройте часовые уровни (1H), затем переключитесь на 5M или 2M для поиска точки входа на пробой-ретест или отскок.
        </span>
        <span className="text-slate-500 hidden sm:inline">Время: New York (ET)</span>
      </div>
    </div>
  );
}
