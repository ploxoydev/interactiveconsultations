'use client';

import React, { useEffect, useRef, memo } from 'react';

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
  height = 560,
}: TradingViewAdvancedChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.innerHTML = '';

    const widgetContainer = document.createElement('div');
    widgetContainer.className = 'tradingview-widget-container__widget';
    widgetContainer.style.height = `${height}px`;
    widgetContainer.style.width = '100%';
    container.appendChild(widgetContainer);

    const script = document.createElement('script');
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
    script.type = 'text/javascript';
    script.async = true;
    script.innerHTML = JSON.stringify({
      autosize: true,
      symbol: mapSymbolToTv(symbol),
      interval: mapIntervalToTv(interval),
      timezone: 'Etc/UTC',
      theme: 'dark',
      style: '1',
      locale: 'ru',
      backgroundColor: '#020617',
      gridColor: 'rgba(30, 41, 59, 0.5)',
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
  }, [symbol, interval, studies, height]);

  return (
    <div
      className="tradingview-widget-container rounded-xl overflow-hidden border border-slate-800 bg-slate-950"
      style={{ height: `${height}px`, width: '100%' }}
      ref={containerRef}
    />
  );
}

export const TradingViewAdvancedChart = memo(TradingViewAdvancedChartInner);
