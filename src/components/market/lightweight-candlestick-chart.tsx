'use client';

import React, { useEffect, useRef } from 'react';
import {
  createChart,
  ColorType,
  CrosshairMode,
  LineStyle,
  type IChartApi,
  type ISeriesApi,
  type Time,
  type UTCTimestamp,
} from 'lightweight-charts';
import type { HistoricalBar } from '@/lib/market/provider';

export interface ChartPriceLevel {
  id: string;
  price: number;
  label: string;
  color: string;
}

interface LightweightCandlestickChartProps {
  bars: HistoricalBar[];
  interval: string;
  chartType: 'candles' | 'area';
  showVolume: boolean;
  showSma20: boolean;
  showSma50: boolean;
  levels: ChartPriceLevel[];
  onCrosshairPriceClick?: (price: number) => void;
}

function calcSma(values: number[], period: number): Array<number | null> {
  return values.map((_, idx) => {
    if (idx + 1 < period) return null;
    let sum = 0;
    for (let j = idx - period + 1; j <= idx; j++) sum += values[j];
    return sum / period;
  });
}

function toChartTime(bar: HistoricalBar, isIntraday: boolean): Time {
  if (isIntraday && typeof bar.timestampSec === 'number') {
    return bar.timestampSec as UTCTimestamp;
  }
  return bar.date as Time;
}

export function LightweightCandlestickChart({
  bars,
  interval,
  chartType,
  showVolume,
  showSma20,
  showSma50,
  levels,
  onCrosshairPriceClick,
}: LightweightCandlestickChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const onClickRef = useRef(onCrosshairPriceClick);
  onClickRef.current = onCrosshairPriceClick;

  useEffect(() => {
    const container = containerRef.current;
    if (!container || bars.length === 0) return;

    const isIntraday = interval === '5m' || interval === '15m' || interval === '1h';

    // Deduplicate and sort ascending so Lightweight Charts never throws
    const dedupMap = new Map<string | number, HistoricalBar>();
    for (const bar of bars) {
      const t = toChartTime(bar, isIntraday);
      const key = typeof t === 'number' ? t : String(t);
      dedupMap.set(key, bar);
    }
    const sortedBars = Array.from(dedupMap.values()).sort((a, b) => {
      const ta = toChartTime(a, isIntraday);
      const tb = toChartTime(b, isIntraday);
      if (typeof ta === 'number' && typeof tb === 'number') return ta - tb;
      return String(ta).localeCompare(String(tb));
    });

    const chart = createChart(container, {
      layout: {
        background: { type: ColorType.Solid, color: '#020617' },
        textColor: '#94a3b8',
      },
      grid: {
        vertLines: { color: '#0f172a' },
        horzLines: { color: '#0f172a' },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
      },
      rightPriceScale: {
        borderColor: '#1e293b',
      },
      timeScale: {
        borderColor: '#1e293b',
        timeVisible: isIntraday,
        secondsVisible: false,
      },
      width: container.clientWidth,
      height: 440,
    });
    chartRef.current = chart;

    let mainSeries: ISeriesApi<'Candlestick'> | ISeriesApi<'Area'>;

    if (chartType === 'candles') {
      const candleSeries = chart.addCandlestickSeries({
        upColor: '#10b981',
        downColor: '#f43f5e',
        borderUpColor: '#10b981',
        borderDownColor: '#f43f5e',
        wickUpColor: '#10b981',
        wickDownColor: '#f43f5e',
      });
      candleSeries.setData(
        sortedBars.map((b) => ({
          time: toChartTime(b, isIntraday),
          open: b.open,
          high: b.high,
          low: b.low,
          close: b.close,
        }))
      );
      mainSeries = candleSeries;
    } else {
      const areaSeries = chart.addAreaSeries({
        lineColor: '#10b981',
        topColor: 'rgba(16, 185, 129, 0.32)',
        bottomColor: 'rgba(16, 185, 129, 0.02)',
        lineWidth: 2,
      });
      areaSeries.setData(
        sortedBars.map((b) => ({
          time: toChartTime(b, isIntraday),
          value: b.close,
        }))
      );
      mainSeries = areaSeries;
    }

    if (showVolume) {
      const volSeries = chart.addHistogramSeries({
        priceFormat: { type: 'volume' },
        priceScaleId: '',
      });
      volSeries.priceScale().applyOptions({
        scaleMargins: { top: 0.8, bottom: 0 },
      });
      volSeries.setData(
        sortedBars.map((b) => ({
          time: toChartTime(b, isIntraday),
          value: b.volume ?? 0,
          color: b.close >= b.open ? 'rgba(16, 185, 129, 0.3)' : 'rgba(244, 63, 94, 0.3)',
        }))
      );
    }

    const closes = sortedBars.map((b) => b.close);
    if (showSma20) {
      const sma20 = calcSma(closes, 20);
      const sma20Series = chart.addLineSeries({
        color: '#38bdf8',
        lineWidth: 2,
        title: 'SMA 20',
      });
      sma20Series.setData(
        sortedBars
          .map((b, i) => (sma20[i] !== null ? { time: toChartTime(b, isIntraday), value: sma20[i]! } : null))
          .filter((pt): pt is { time: Time; value: number } => pt !== null)
      );
    }

    if (showSma50) {
      const sma50 = calcSma(closes, 50);
      const sma50Series = chart.addLineSeries({
        color: '#f59e0b',
        lineWidth: 2,
        title: 'SMA 50',
      });
      sma50Series.setData(
        sortedBars
          .map((b, i) => (sma50[i] !== null ? { time: toChartTime(b, isIntraday), value: sma50[i]! } : null))
          .filter((pt): pt is { time: Time; value: number } => pt !== null)
      );
    }

    // Horizontal levels
    for (const lvl of levels) {
      mainSeries.createPriceLine({
        price: lvl.price,
        color: lvl.color,
        lineWidth: 2,
        lineStyle: LineStyle.Dashed,
        axisLabelVisible: true,
        title: lvl.label,
      });
    }

    chart.timeScale().fitContent();

    chart.subscribeClick((param) => {
      if (!param.point || !onClickRef.current) return;
      const price = mainSeries.coordinateToPrice(param.point.y);
      if (price !== null && Number.isFinite(Number(price)) && Number(price) > 0) {
        onClickRef.current(Math.round(Number(price) * 100) / 100);
      }
    });

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0) {
          chart.applyOptions({ width: entry.contentRect.width });
        }
      }
    });
    ro.observe(container);

    return () => {
      ro.disconnect();
      chart.remove();
      chartRef.current = null;
    };
  }, [bars, interval, chartType, showVolume, showSma20, showSma50, levels]);

  if (bars.length === 0) {
    return (
      <div className="h-[440px] rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center text-sm text-slate-500">
        Нет исторических баров для выбранного инструмента и таймфрейма.
      </div>
    );
  }

  return <div ref={containerRef} className="w-full h-[440px] rounded-xl overflow-hidden border border-slate-800" />;
}
