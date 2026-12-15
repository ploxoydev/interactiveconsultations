'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Calculator } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLiveSession } from '@/components/session/session-context';

// Tax rates from config/tax-kz.json (imported as constants for client component)
const TAX = {
  us_base: 0.30,
  us_treaty: 0.15,
  kz_div_base: 0.05,
  kz_div_elevated: 0.15,
  kz_cg_base: 0.10,
  kz_cg_elevated: 0.15,
  usd_kzt: 480,
};

type IncomeType = 'dividend' | 'capital_gain';

export default function TaxCalculatorWidget() {
  const { emitWidgetState } = useLiveSession();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [incomeType, setIncomeType] = useState<IncomeType>('dividend');
  const [grossAmount, setGrossAmount] = useState(1000);
  const [hasW8BEN, setHasW8BEN] = useState(true);
  const [usdKzt, setUsdKzt] = useState(TAX.usd_kzt);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      emitWidgetState('tax-calculator', {
        incomeType,
        grossAmount,
        hasW8BEN,
        usdKzt,
      });
    }, 500);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [incomeType, grossAmount, hasW8BEN, usdKzt, emitWidgetState]);

  const calc = useMemo(() => {
    if (incomeType === 'dividend') {
      const usRate = hasW8BEN ? TAX.us_treaty : TAX.us_base;
      const usWithholding = grossAmount * usRate;
      const afterUS = grossAmount - usWithholding;

      const kzRate = TAX.kz_div_base;
      const kzTaxBeforeCredit = afterUS * kzRate;
      // Credit: US tax paid offsets KZ tax (up to KZ rate)
      const creditableUS = Math.min(usWithholding, grossAmount * kzRate);
      const kzTaxAfterCredit = Math.max(0, kzTaxBeforeCredit - creditableUS);

      const totalTax = usWithholding + kzTaxAfterCredit;
      const netAmount = grossAmount - totalTax;
      const effectiveRate = grossAmount > 0 ? totalTax / grossAmount : 0;

      return {
        steps: [
          { label: 'Дивиденд (брутто)', value: grossAmount, color: 'text-slate-200' },
          { label: `Налог США (${(usRate * 100).toFixed(0)}%)`, value: -usWithholding, color: 'text-rose-400' },
          { label: 'После удержания США', value: afterUS, color: 'text-slate-300' },
          { label: `ИПН КЗ (${(kzRate * 100).toFixed(0)}%)`, value: -kzTaxBeforeCredit, color: 'text-rose-400' },
          { label: 'Зачёт US налога', value: creditableUS, color: 'text-emerald-400' },
          { label: 'ИПН КЗ к уплате', value: -kzTaxAfterCredit, color: 'text-rose-400' },
        ],
        totalTax,
        netAmount,
        effectiveRate,
        netKZT: netAmount * usdKzt,
      };
    } else {
      // Capital gains: no US withholding for non-residents on stock sales
      const usWithholding = 0;
      const kzRate = TAX.kz_cg_base;
      const kzTax = grossAmount * kzRate;
      const totalTax = kzTax;
      const netAmount = grossAmount - totalTax;
      const effectiveRate = grossAmount > 0 ? totalTax / grossAmount : 0;

      return {
        steps: [
          { label: 'Прибыль от продажи (брутто)', value: grossAmount, color: 'text-slate-200' },
          { label: 'Налог США', value: 0, color: 'text-slate-500' },
          { label: `ИПН КЗ (${(kzRate * 100).toFixed(0)}%)`, value: -kzTax, color: 'text-rose-400' },
        ],
        totalTax,
        netAmount,
        effectiveRate,
        netKZT: netAmount * usdKzt,
      };
    }
  }, [incomeType, grossAmount, hasW8BEN, usdKzt]);

  // Sankey-like flow visualization
  const flowWidth = grossAmount > 0 ? 100 : 0;
  const taxWidth = grossAmount > 0 ? (calc.totalTax / grossAmount) * 100 : 0;
  const netWidth = flowWidth - taxWidth;

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <Calculator className="h-5 w-5 text-amber-400" />
        <h3 className="text-lg font-bold text-slate-100">Калькулятор налогов (КЗ)</h3>
      </div>

      {/* Income type */}
      <div className="flex gap-2">
        {(['dividend', 'capital_gain'] as const).map(t => (
          <button key={t} onClick={() => setIncomeType(t)}
            className={cn('rounded-lg border px-3 py-1.5 text-xs transition-all',
              incomeType === t ? 'border-amber-500/50 bg-amber-500/10 text-amber-300' : 'border-slate-700 bg-slate-800/50 text-slate-400')}>
            {t === 'dividend' ? 'Дивиденды' : 'Прирост капитала'}
          </button>
        ))}
      </div>

      {/* Inputs */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-xs text-slate-500">Сумма ($)</label>
          <input type="number" value={grossAmount} onChange={e => setGrossAmount(Number(e.target.value))}
            min={0} step={100}
            className="w-full bg-slate-800/50 border border-slate-700 rounded-lg p-2 text-sm text-slate-200 font-mono tabular-nums focus:outline-none focus:border-amber-500/50" />
        </div>
        <div className="space-y-1">
          <label className="text-xs text-slate-500">Курс USD/KZT</label>
          <input type="number" value={usdKzt} onChange={e => setUsdKzt(Number(e.target.value))}
            min={1}
            className="w-full bg-slate-800/50 border border-slate-700 rounded-lg p-2 text-sm text-slate-200 font-mono tabular-nums focus:outline-none focus:border-amber-500/50" />
        </div>
      </div>

      {incomeType === 'dividend' && (
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={hasW8BEN} onChange={e => setHasW8BEN(e.target.checked)}
            className="rounded border-slate-600 bg-slate-800 accent-emerald-500" />
          <span className="text-xs text-slate-300">Есть W-8BEN (льготная ставка 15% вместо 30%)</span>
        </label>
      )}

      {/* Flow visualization */}
      <div className="space-y-1">
        <div className="h-6 rounded-full overflow-hidden flex bg-slate-800">
          <div className="h-full bg-emerald-500/70 transition-all" style={{ width: `${netWidth}%` }} />
          <div className="h-full bg-rose-500/70 transition-all" style={{ width: `${taxWidth}%` }} />
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-emerald-400">Чистыми: ${calc.netAmount.toFixed(0)}</span>
          <span className="text-rose-400">Налоги: ${calc.totalTax.toFixed(0)}</span>
        </div>
      </div>

      {/* Steps */}
      <div className="space-y-1.5">
        {calc.steps.map((step, i) => (
          <div key={i} className="flex justify-between text-xs">
            <span className="text-slate-400">{step.label}</span>
            <span className={cn('font-mono tabular-nums', step.color)}>
              {step.value > 0 ? '+' : ''}{step.value === 0 ? '—' : `$${step.value.toFixed(2)}`}
            </span>
          </div>
        ))}
        <div className="border-t border-slate-700 pt-1.5 mt-1.5" />
        <div className="flex justify-between text-sm font-medium">
          <span className="text-slate-200">Итого на руки</span>
          <span className="text-emerald-400 font-mono tabular-nums">${calc.netAmount.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-slate-500">В тенге</span>
          <span className="text-slate-300 font-mono tabular-nums">₸{calc.netKZT.toLocaleString('ru-RU', { maximumFractionDigits: 0 })}</span>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-slate-500">Эффективная ставка</span>
          <span className="text-amber-400 font-mono tabular-nums">{(calc.effectiveRate * 100).toFixed(1)}%</span>
        </div>
      </div>

      <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3">
        <p className="text-xs text-slate-400">
          {hasW8BEN && incomeType === 'dividend'
            ? '✅ W-8BEN снижает US налог с 30% до 15%. Уплаченный US налог зачитывается при расчёте ИПН в КЗ.'
            : incomeType === 'capital_gain'
              ? 'Прирост капитала от продажи US акций не облагается в США для нерезидентов. Только ИПН в КЗ.'
              : '⚠️ Без W-8BEN США удерживает 30% дивиденда. Подайте форму через брокера!'}
        </p>
      </div>

      <p className="text-xs text-slate-600 italic">
        Ставки ориентировочные (НК РК с 2026). Не является налоговой консультацией. Уточняйте у квалифицированного налогового консультанта.
      </p>
    </div>
  );
}
