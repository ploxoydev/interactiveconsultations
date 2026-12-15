'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Scale } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLiveSession } from '@/components/session/session-context';
import { useMirroredWidgetState } from '@/components/session/mirror-context';

export default function BondSeesawWidget() {
  const { emitWidgetState } = useLiveSession();
  const mirrored = useMirroredWidgetState('bond-seesaw');
  const emitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [rate, setRate] = useState(5);

  useEffect(() => {
    if (mirrored && typeof mirrored.rate === 'number') setRate(mirrored.rate);
  }, [mirrored]);

  useEffect(() => {
    if (emitTimerRef.current) clearTimeout(emitTimerRef.current);
    emitTimerRef.current = setTimeout(() => {
      emitWidgetState('bond-seesaw', { rate });
    }, 180);
    return () => {
      if (emitTimerRef.current) clearTimeout(emitTimerRef.current);
    };
  }, [rate, emitWidgetState]);
  const coupon = 4; // fixed coupon rate
  const faceValue = 1000;
  const maturity = 10;

  // Simplified bond price: PV of coupons + PV of face value
  const bondPrice = (() => {
    const c = faceValue * coupon / 100;
    let pv = 0;
    for (let t = 1; t <= maturity; t++) {
      pv += c / Math.pow(1 + rate / 100, t);
    }
    pv += faceValue / Math.pow(1 + rate / 100, maturity);
    return pv;
  })();

  const priceChange = ((bondPrice - faceValue) / faceValue) * 100;
  const currentYield = (faceValue * coupon / 100) / bondPrice * 100;

  // Seesaw angle: rate up → price down
  const angle = (rate - coupon) * 8; // degrees

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <Scale className="h-5 w-5 text-blue-400" />
        <h3 className="text-lg font-bold text-slate-100">Качели: ставка ↔ цена облигации</h3>
      </div>

      <p className="text-sm text-slate-400">
        Облигация с купоном {coupon}%, номинал ${faceValue}, до погашения {maturity} лет.
        Двигайте ставку и смотрите, как меняется цена.
      </p>

      <div className="space-y-2">
        <div className="flex justify-between">
          <span className="text-xs text-slate-500">Рыночная ставка</span>
          <span className="text-xs text-emerald-400 font-mono tabular-nums">{rate.toFixed(1)}%</span>
        </div>
        <input type="range" min={1} max={10} step={0.5} value={rate}
          onChange={e => setRate(Number(e.target.value))}
          className="w-full h-1.5 accent-blue-500" />
        <div className="flex justify-between text-xs text-slate-600"><span>1%</span><span>5.5%</span><span>10%</span></div>
      </div>

      {/* Seesaw visualization */}
      <div className="relative h-32 flex items-end justify-center">
        <div className="absolute bottom-0 w-0 h-0 border-l-[20px] border-r-[20px] border-b-[24px] border-l-transparent border-r-transparent border-b-slate-600" />
        <motion.div
          className="absolute bottom-6 w-64 h-2 bg-slate-500 rounded-full origin-center"
          animate={{ rotate: angle }}
          transition={{ type: 'spring', stiffness: 100 }}
        >
          <div className="absolute -left-2 -top-14 text-center w-16">
            <p className="text-xs text-slate-500">Ставка</p>
            <p className="text-lg font-bold text-blue-400 font-mono tabular-nums">{rate.toFixed(1)}%</p>
          </div>
          <div className="absolute -right-2 -top-14 text-center w-16">
            <p className="text-xs text-slate-500">Цена</p>
            <p className={cn('text-lg font-bold font-mono tabular-nums',
              bondPrice >= faceValue ? 'text-emerald-400' : 'text-rose-400'
            )}>${bondPrice.toFixed(0)}</p>
          </div>
        </motion.div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-lg bg-slate-800/30 border border-slate-700/50 p-2.5 text-center">
          <p className="text-xs text-slate-500">Цена</p>
          <p className={cn('text-sm font-bold font-mono tabular-nums',
            bondPrice >= faceValue ? 'text-emerald-400' : 'text-rose-400'
          )}>${bondPrice.toFixed(2)}</p>
          <p className="text-xs text-slate-600 font-mono tabular-nums">{priceChange >= 0 ? '+' : ''}{priceChange.toFixed(1)}%</p>
        </div>
        <div className="rounded-lg bg-slate-800/30 border border-slate-700/50 p-2.5 text-center">
          <p className="text-xs text-slate-500">Текущая доходность</p>
          <p className="text-sm font-bold text-blue-400 font-mono tabular-nums">{currentYield.toFixed(2)}%</p>
        </div>
        <div className="rounded-lg bg-slate-800/30 border border-slate-700/50 p-2.5 text-center">
          <p className="text-xs text-slate-500">Купон</p>
          <p className="text-sm font-bold text-slate-300 font-mono tabular-nums">${(faceValue * coupon / 100).toFixed(0)}/год</p>
        </div>
      </div>

      <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-3">
        <p className="text-xs text-slate-400">
          <span className="text-blue-400 font-medium">Правило:</span> когда рыночная ставка{' '}
          <span className="text-rose-400">растёт</span> — цена облигации{' '}
          <span className="text-rose-400">падает</span>. И наоборот. Как качели — один конец вверх, другой вниз.
        </p>
      </div>

      <p className="text-xs text-slate-600 italic">Упрощённая модель. Не учитывает кредитный риск и ликвидность.</p>
    </div>
  );
}
