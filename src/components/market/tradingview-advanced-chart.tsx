'use client';

import React, { useEffect, useRef, useState, memo } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import { useTheme } from '@/components/theme/theme-provider';

interface TradingViewAdvancedChartProps {
  symbol: string;
  interval?: string;
  studies?: string[];
  height?: number;
}

function mapIntervalToTv(interval: string): string {
  switch (interval) {
    case '15m':
      return '15';
    case '1h':
      return '60';
    case '1d':
      return 'D';
    case '1wk':
      return 'W';
    default:
      return 'D';
  }
}

function mapSymbolToTv(symbol: string): string {
  const clean = symbol.trim().toUpperCase();
  if (clean.includes(':')) return clean;
  if (clean === 'KAP') return 'LSE:KAP';
  if (clean === 'BRK-B') return 'NYSE:BRK.B';
  return clean;
}

function TradingViewAdvancedChartInner({
  symbol,
  interval = '1d',
  studies = ['STD;SMA'],
  height = 640,
}: TradingViewAdvancedChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const { theme } = useTheme();
  const isLight = theme === 'light';

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.innerHTML = '';

    const widgetContainer = document.createElement('div');
    widgetContainer.className = 'tradingview-widget-container__widget';
    widgetContainer.style.height = '100%';
    widgetContainer.style.width = '100%';
    widgetContainer.style.minHeight = isFullscreen ? '100%' : `${height}px`;
    container.appendChild(widgetContainer);

    const script = document.createElement('script');
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
    script.type = 'text/javascript';
    script.async = true;
    script.innerHTML = JSON.stringify({
      width: '100%',
      height: isFullscreen ? '100%' : height,
      autosize: isFullscreen,
      symbol: mapSymbolToTv(symbol),
      interval: mapIntervalToTv(interval),
      timezone: 'Etc/UTC',
      theme: isLight ? 'light' : 'dark',
      style: '1',
      locale: 'ru',
      backgroundColor: isLight ? '#ffffff' : '#0b0f14',
      gridColor: isLight ? 'rgba(203, 213, 225, 0.5)' : 'rgba(35, 44, 56, 0.6)',
      allow_symbol_change: true,
      hide_top_toolbar: false,
      hide_side_toolbar: false,
      hide_legend: false,
      save_image: true,
      withdateranges: true,
      details: false,
      hotlist: false,
      calendar: false,
      studies,
      support_host: 'https://www.tradingview.com',
    });

    container.appendChild(script);

    return () => {
      container.innerHTML = '';
    };
  }, [symbol, interval, studies, height, isFullscreen, isLight]);

  const wrapperClass = isFullscreen
    ? 'fixed inset-0 z-50 bg-slate-950 p-3 flex flex-col'
    : 'relative w-full';

  return (
    <div className={wrapperClass}>
      <div className="flex justify-end mb-1.5">
        <button
          type="button"
          onClick={() => setIsFullscreen((v) => !v)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 hover:border-emerald-500/50 text-[11px] font-medium text-slate-200 transition-colors"
        >
          {isFullscreen ? (
            <>
              <Minimize2 className="h-3.5 w-3.5 text-emerald-400" />
              Свернуть (Esc)
            </>
          ) : (
            <>
              <Maximize2 className="h-3.5 w-3.5 text-emerald-400" />
              На весь экран
            </>
          )}
        </button>
      </div>
      <div
        className="tradingview-widget-container rounded-xl overflow-hidden border border-slate-800 bg-slate-950 w-full flex-1"
        style={
          isFullscreen
            ? { width: '100%', height: 'calc(100vh - 56px)', minHeight: 'calc(100vh - 56px)' }
            : { width: '100%', height: `${height}px`, minHeight: `${height}px` }
        }
        ref={containerRef}
      />
    </div>
  );
}

export const TradingViewAdvancedChart = memo(TradingViewAdvancedChartInner);
