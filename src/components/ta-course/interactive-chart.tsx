'use client';

import React, { useMemo, useRef } from 'react';
import type { TaChartConfig } from '@/types/ta-course';

export type ChartToolMode = 'none' | 'zone' | 'line' | 'point-candle' | 'point-price' | 'fib';

export interface ChartUserMark {
  zone?: { minPrice: number; maxPrice: number };
  line?: { x1: number; y1: number; x2: number; y2: number };
  point?: { candleIndex: number; price: number };
  fib?: { x1: number; y1: number; x2: number; y2: number };
}

interface InteractiveTaChartProps {
  chart: TaChartConfig;
  tool?: ChartToolMode;
  userMark?: ChartUserMark;
  /** Optional second mark for showing the answer key (эталон) after checking */
  expectedMark?: ChartUserMark;
  /** Pending first point for 2-click tools (line / fib / zone) */
  pendingPoint?: { candleIndex: number; price: number } | null;
  showReveal?: boolean;
  onChartClick?: (pt: { candleIndex: number; price: number }) => void;
  height?: number;
}

const FIB_LEVELS = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];

export function InteractiveTaChart({
  chart,
  tool = 'none',
  userMark,
  expectedMark,
  pendingPoint,
  showReveal = false,
  onChartClick,
  height = 300,
}: InteractiveTaChartProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);

  const candles = useMemo(() => {
    if (showReveal && chart.revealCandles && chart.revealCandles.length > 0) {
      return [...chart.candles, ...chart.revealCandles];
    }
    return chart.candles;
  }, [chart.candles, chart.revealCandles, showReveal]);

  const hasVolume = candles.some((c) => typeof c.volume === 'number' && c.volume > 0);
  const hasOsc = Boolean(chart.oscillator && chart.oscillator.values.length > 0);

  const width = 760;
  const padLeft = 18;
  const padRight = 64;
  const padTop = 20;
  const oscHeight = hasOsc ? 82 : 0;
  const volHeight = hasVolume ? 42 : 0;
  const mainBottom = height - oscHeight - (hasOsc ? 18 : 0) - 22;
  const mainHeight = Math.max(120, mainBottom - padTop - volHeight);
  const plotWidth = width - padLeft - padRight;

  const { minPrice, maxPrice, maxVol } = useMemo(() => {
    let min = Infinity;
    let max = -Infinity;
    let mv = 0;
    for (const c of candles) {
      if (c.low < min) min = c.low;
      if (c.high > max) max = c.high;
      if ((c.volume ?? 0) > mv) mv = c.volume ?? 0;
    }
    if (chart.overlays) {
      for (const ov of chart.overlays) {
        for (const v of ov.values) {
          if (typeof v === 'number') {
            if (v < min) min = v;
            if (v > max) max = v;
          }
        }
      }
    }
    if (!Number.isFinite(min) || !Number.isFinite(max)) {
      return { minPrice: 90, maxPrice: 110, maxVol: 1 };
    }
    const span = Math.max(max - min, 1);
    return {
      minPrice: min - span * 0.1,
      maxPrice: max + span * 0.1,
      maxVol: mv || 1,
    };
  }, [candles, chart.overlays]);

  const priceSpan = Math.max(0.01, maxPrice - minPrice);
  const stepX = plotWidth / Math.max(1, candles.length);

  const xForIdx = (idx: number) => padLeft + stepX * idx + stepX / 2;
  const yForPrice = (price: number) => padTop + ((maxPrice - price) / priceSpan) * mainHeight;
  const priceForY = (y: number) => maxPrice - ((y - padTop) / mainHeight) * priceSpan;

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (tool === 'none' || !onChartClick || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const scaleX = width / rect.width;
    const scaleY = height / rect.height;
    const sx = (e.clientX - rect.left) * scaleX;
    const sy = (e.clientY - rect.top) * scaleY;

    const rawIdx = Math.floor((sx - padLeft) / stepX);
    const candleIndex = Math.max(0, Math.min(candles.length - 1, rawIdx));
    const clampedY = Math.max(padTop, Math.min(padTop + mainHeight, sy));
    const price = Number(priceForY(clampedY).toFixed(2));
    onChartClick({ candleIndex, price });
  };

  const priceTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => maxPrice - t * priceSpan);
  const totalHeight = height;

  const renderMark = (mark: ChartUserMark | undefined, isExpected: boolean) => {
    if (!mark) return null;
    const stroke = isExpected ? '#10b981' : '#38bdf8';
    const fill = isExpected ? 'rgba(16,185,129,0.18)' : 'rgba(56,189,248,0.20)';
    const dash = isExpected ? '6 4' : undefined;

    return (
      <g pointerEvents="none">
        {mark.zone && (
          <g>
            <rect
              x={padLeft}
              y={yForPrice(Math.max(mark.zone.minPrice, mark.zone.maxPrice))}
              width={plotWidth}
              height={Math.max(
                4,
                Math.abs(yForPrice(mark.zone.minPrice) - yForPrice(mark.zone.maxPrice))
              )}
              fill={fill}
              stroke={stroke}
              strokeWidth={1.5}
              strokeDasharray={dash}
            />
            <text
              x={padLeft + 6}
              y={yForPrice(Math.max(mark.zone.minPrice, mark.zone.maxPrice)) + 13}
              fill={stroke}
              fontSize="10"
              fontWeight="bold"
            >
              {isExpected ? 'Эталон' : 'Ваша зона'}: ${mark.zone.minPrice.toFixed(1)}–${mark.zone.maxPrice.toFixed(1)}
            </text>
          </g>
        )}

        {mark.line && (
          <g>
            <line
              x1={xForIdx(mark.line.x1)}
              y1={yForPrice(mark.line.y1)}
              x2={xForIdx(mark.line.x2)}
              y2={yForPrice(mark.line.y2)}
              stroke={stroke}
              strokeWidth={2.5}
              strokeDasharray={dash}
            />
            <circle cx={xForIdx(mark.line.x1)} cy={yForPrice(mark.line.y1)} r={4.5} fill={stroke} />
            <circle cx={xForIdx(mark.line.x2)} cy={yForPrice(mark.line.y2)} r={4.5} fill={stroke} />
          </g>
        )}

        {mark.fib && (
          <g>
            {FIB_LEVELS.map((lvl) => {
              const p = mark.fib!.y1 + (mark.fib!.y2 - mark.fib!.y1) * (1 - lvl);
              const y = yForPrice(p);
              return (
                <g key={lvl}>
                  <line
                    x1={Math.min(xForIdx(mark.fib!.x1), xForIdx(mark.fib!.x2))}
                    x2={padLeft + plotWidth}
                    y1={y}
                    y2={y}
                    stroke={stroke}
                    strokeOpacity={lvl === 0.382 || lvl === 0.5 || lvl === 0.618 ? 0.9 : 0.45}
                    strokeDasharray="4 3"
                    strokeWidth={lvl === 0.618 || lvl === 0.5 ? 1.5 : 1}
                  />
                  <text x={padLeft + 4} y={y - 3} fill={stroke} fontSize="9">
                    {(lvl * 100).toFixed(1)}% (${p.toFixed(2)})
                  </text>
                </g>
              );
            })}
          </g>
        )}

        {mark.point && (
          <g>
            <circle
              cx={xForIdx(mark.point.candleIndex)}
              cy={yForPrice(mark.point.price)}
              r={7}
              fill={fill}
              stroke={stroke}
              strokeWidth={2}
            />
            <text
              x={xForIdx(mark.point.candleIndex)}
              y={yForPrice(mark.point.price) - 10}
              textAnchor="middle"
              fill={stroke}
              fontSize="10"
              fontWeight="bold"
            >
              {isExpected ? 'Эталон' : 'Выбор'}
            </text>
          </g>
        )}
      </g>
    );
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950 overflow-hidden">
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-slate-800/80 text-xs">
        <span className="font-semibold text-slate-200">{chart.title}</span>
        <div className="flex items-center gap-3 text-[11px] text-slate-400">
          {chart.overlays?.map((ov) => (
            <span key={ov.name} className="inline-flex items-center gap-1">
              <span className="w-2.5 h-0.5 inline-block" style={{ backgroundColor: ov.color }} />
              {ov.name}
            </span>
          ))}
          <span className="font-mono text-slate-500">{chart.timeframe}</span>
        </div>
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${totalHeight}`}
        onClick={handleSvgClick}
        className={`w-full h-auto block select-none ${tool !== 'none' ? 'cursor-crosshair' : 'cursor-default'}`}
      >
        {/* Grid & Price axis */}
        {priceTicks.map((val, idx) => {
          const y = yForPrice(val);
          return (
            <g key={idx}>
              <line
                x1={padLeft}
                x2={padLeft + plotWidth}
                y1={y}
                y2={y}
                stroke="#1e293b"
                strokeWidth={1}
              />
              <text
                x={padLeft + plotWidth + 6}
                y={y + 3.5}
                fill="#64748b"
                fontSize="10"
                fontFamily="monospace"
              >
                {val.toFixed(1)}
              </text>
            </g>
          );
        })}

        {/* Reveal separator line */}
        {showReveal && chart.revealCandles && chart.revealCandles.length > 0 && (
          <g>
            <line
              x1={padLeft + stepX * chart.candles.length}
              x2={padLeft + stepX * chart.candles.length}
              y1={padTop}
              y2={mainBottom}
              stroke="#f59e0b"
              strokeDasharray="4 4"
              strokeWidth={1.5}
            />
            <text
              x={padLeft + stepX * chart.candles.length + 5}
              y={padTop + 12}
              fill="#f59e0b"
              fontSize="10"
              fontWeight="bold"
            >
              Продолжение →
            </text>
          </g>
        )}

        {/* Volume bars */}
        {hasVolume &&
          candles.map((c, idx) => {
            const v = c.volume ?? 0;
            const barH = (v / maxVol) * volHeight;
            const isUp = c.close >= c.open;
            return (
              <rect
                key={`vol-${idx}`}
                x={xForIdx(idx) - Math.max(3, stepX * 0.28)}
                y={mainBottom - barH}
                width={Math.max(6, stepX * 0.56)}
                height={barH}
                fill={isUp ? 'rgba(16,185,129,0.28)' : 'rgba(244,63,94,0.28)'}
              />
            );
          })}

        {/* Candlesticks */}
        {candles.map((c, idx) => {
          const cx = xForIdx(idx);
          const isUp = c.close >= c.open;
          const color = isUp ? '#10b981' : '#f43f5e';
          const bodyTop = yForPrice(Math.max(c.open, c.close));
          const bodyBot = yForPrice(Math.min(c.open, c.close));
          const bodyH = Math.max(2, bodyBot - bodyTop);
          const bodyW = Math.max(6, Math.min(26, stepX * 0.58));
          const isHighlight = chart.highlightIndex === idx;

          return (
            <g key={`c-${idx}`}>
              {isHighlight && (
                <rect
                  x={cx - bodyW * 0.75}
                  y={padTop}
                  width={bodyW * 1.5}
                  height={mainHeight}
                  fill="rgba(250,204,21,0.08)"
                />
              )}
              <line x1={cx} x2={cx} y1={yForPrice(c.high)} y2={yForPrice(c.low)} stroke={color} strokeWidth={1.6} />
              <rect x={cx - bodyW / 2} y={bodyTop} width={bodyW} height={bodyH} fill={color} rx={1.5} />
              <text x={cx} y={mainBottom + 13} textAnchor="middle" fill="#475569" fontSize="9" fontFamily="monospace">
                {idx + 1}
              </text>
            </g>
          );
        })}

        {/* Indicator overlays */}
        {chart.overlays?.map((ov) => {
          const pts: string[] = [];
          ov.values.forEach((v, idx) => {
            if (typeof v === 'number' && idx < candles.length) {
              pts.push(`${xForIdx(idx)},${yForPrice(v)}`);
            }
          });
          if (pts.length < 2) return null;
          return (
            <polyline
              key={ov.name}
              points={pts.join(' ')}
              fill="none"
              stroke={ov.color}
              strokeWidth={2}
              strokeDasharray={ov.dashed ? '5 4' : undefined}
            />
          );
        })}

        {/* Oscillator (e.g. RSI) */}
        {hasOsc && chart.oscillator && (() => {
          const oscTop = mainBottom + 24;
          const oscBot = totalHeight - 14;
          const oH = oscBot - oscTop;
          const yOsc = (val: number) => oscTop + ((100 - val) / 100) * oH;
          const pts: string[] = [];
          chart.oscillator.values.forEach((v, idx) => {
            if (typeof v === 'number' && idx < candles.length) {
              pts.push(`${xForIdx(idx)},${yOsc(v)}`);
            }
          });
          return (
            <g>
              <line x1={padLeft} x2={padLeft + plotWidth} y1={oscTop} y2={oscTop} stroke="#334155" strokeWidth={1} />
              {typeof chart.oscillator.overbought === 'number' && (
                <line
                  x1={padLeft}
                  x2={padLeft + plotWidth}
                  y1={yOsc(chart.oscillator.overbought)}
                  y2={yOsc(chart.oscillator.overbought)}
                  stroke="#f43f5e"
                  strokeDasharray="3 3"
                  strokeOpacity={0.5}
                />
              )}
              {typeof chart.oscillator.oversold === 'number' && (
                <line
                  x1={padLeft}
                  x2={padLeft + plotWidth}
                  y1={yOsc(chart.oscillator.oversold)}
                  y2={yOsc(chart.oscillator.oversold)}
                  stroke="#10b981"
                  strokeDasharray="3 3"
                  strokeOpacity={0.5}
                />
              )}
              {pts.length >= 2 && (
                <polyline points={pts.join(' ')} fill="none" stroke="#a855f7" strokeWidth={2} />
              )}
              <text x={padLeft + 4} y={oscTop + 11} fill="#c084fc" fontSize="9" fontWeight="bold">
                {chart.oscillator.name}
              </text>
              <text x={padLeft + plotWidth + 6} y={yOsc(70) + 3} fill="#64748b" fontSize="9">70</text>
              <text x={padLeft + plotWidth + 6} y={yOsc(30) + 3} fill="#64748b" fontSize="9">30</text>
            </g>
          );
        })()}

        {/* Pending first click dot */}
        {pendingPoint && (
          <circle
            cx={xForIdx(pendingPoint.candleIndex)}
            cy={yForPrice(pendingPoint.price)}
            r={5}
            fill="#f59e0b"
            stroke="#fff"
            strokeWidth={1.5}
          />
        )}

        {/* Expected (answer key) & User marks */}
        {renderMark(expectedMark, true)}
        {renderMark(userMark, false)}
      </svg>
    </div>
  );
}
