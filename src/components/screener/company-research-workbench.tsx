'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { calculateDcf } from '@/lib/market/dcf';
import { ExternalLink, Calculator, FileSpreadsheet, Save, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface ResearchCompanyInput {
  symbol: string;
  name: string;
  price: number;
  marketCap: number;
  fcf: number;
  netDebt: number;
  revenueGrowthYoY: number;
}

interface ThesisState {
  bullCase: string;
  baseCase: string;
  bearCase: string;
  catalysts: string;
  risks: string;
}

export function CompanyResearchWorkbench({ company }: { company: ResearchCompanyInput }) {
  // DCF assumptions initialized from company metrics
  const [growth5y, setGrowth5y] = useState(
    Math.min(30, Math.max(4, Math.round((company.revenueGrowthYoY || 0.1) * 100)))
  );
  const [wacc, setWacc] = useState(9);
  const [terminalGrowth, setTerminalGrowth] = useState(3);

  // Thesis builder persisted per symbol
  const [thesis, setThesis] = useState<ThesisState>({
    bullCase: '',
    baseCase: '',
    bearCase: '',
    catalysts: '',
    risks: '',
  });
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setGrowth5y(Math.min(30, Math.max(4, Math.round((company.revenueGrowthYoY || 0.1) * 100))));
    try {
      const raw = localStorage.getItem(`alpha_thesis_${company.symbol}`);
      if (raw) {
        setThesis(JSON.parse(raw));
      } else {
        setThesis({
          bullCase: '',
          baseCase: '',
          bearCase: '',
          catalysts: '',
          risks: '',
        });
      }
    } catch {
      // ignore storage issues
    }
  }, [company.symbol, company.revenueGrowthYoY]);

  const dcf = useMemo(
    () =>
      calculateDcf({
        baseFcfB: company.fcf,
        growth5yPct: growth5y,
        waccPct: wacc,
        terminalGrowthPct: terminalGrowth,
        netDebtB: company.netDebt,
        marketCapB: company.marketCap,
        currentPrice: company.price,
      }),
    [company, growth5y, wacc, terminalGrowth]
  );

  function saveThesis() {
    try {
      localStorage.setItem(`alpha_thesis_${company.symbol}`, JSON.stringify(thesis));
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2000);
    } catch {
      // ignore
    }
  }

  const edgarUrl = `https://www.sec.gov/edgar/browse/?CIK=${encodeURIComponent(company.symbol)}`;

  return (
    <div className="space-y-6 pt-2">
      {/* SEC EDGAR Official Filing Helper */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider">
            <FileSpreadsheet className="h-4 w-4" />
            Первоисточник отчётности (SEC EDGAR)
          </div>
          <p className="text-xs text-slate-400 max-w-2xl">
            Для проверки оригинальных форм 10-K и 10-Q откройте официальную базу Комиссии по ценным бумагам США (SEC EDGAR) по тикеру {company.symbol}.
          </p>
        </div>
        <a
          href={edgarUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-emerald-300 transition-colors"
        >
          Открыть 10-K {company.symbol} в SEC EDGAR
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {/* DCF Valuation Sandbox */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Calculator className="h-4 w-4 text-emerald-400" />
              Интерактивная модель DCF-оценки ({company.symbol})
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Модель дисконтирования свободного денежного потока (5 лет + терминальная стоимость по Гордону). Показывает чувствительность справедливой цены к допущениям, не является инвест-рекомендацией.
            </p>
          </div>
          <div className="text-right">
            <div className="text-[11px] text-slate-400">Базовый FCF: ${company.fcf.toFixed(1)}B</div>
            <div className="text-[11px] text-slate-400">Чистый долг: ${company.netDebt.toFixed(1)}B</div>
          </div>
        </div>

        {/* Assumption Sliders */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-slate-400">Рост FCF (5 лет):</span>
              <span className="font-mono font-bold text-emerald-400">{growth5y}% / год</span>
            </div>
            <input
              type="range"
              min={-5}
              max={35}
              step={1}
              value={growth5y}
              onChange={(e) => setGrowth5y(Number(e.target.value))}
              className="w-full accent-emerald-500"
            />
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-slate-400">Ставка дисконта (WACC):</span>
              <span className="font-mono font-bold text-blue-400">{wacc}%</span>
            </div>
            <input
              type="range"
              min={6}
              max={15}
              step={0.5}
              value={wacc}
              onChange={(e) => setWacc(Number(e.target.value))}
              className="w-full accent-blue-500"
            />
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-slate-400">Терминальный рост:</span>
              <span className="font-mono font-bold text-purple-400">{terminalGrowth}%</span>
            </div>
            <input
              type="range"
              min={1}
              max={5}
              step={0.5}
              value={terminalGrowth}
              onChange={(e) => setTerminalGrowth(Number(e.target.value))}
              className="w-full accent-purple-500"
            />
          </div>
        </div>

        {!dcf.valid ? (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
            {dcf.error}
          </div>
        ) : (
          <div className="space-y-4">
            {/* Summary Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-[11px] text-slate-400">Справедливая оценка (Equity Value)</div>
                <div className="text-lg font-mono font-bold text-white mt-0.5">
                  ${dcf.equityValueB.toFixed(1)}B
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-[11px] text-slate-400">Расчётная цена акции (DCF)</div>
                <div className="text-lg font-mono font-bold text-emerald-400 mt-0.5">
                  {dcf.impliedPrice !== null ? `$${dcf.impliedPrice.toFixed(2)}` : 'Нет данных'}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-[11px] text-slate-400">Текущая рыночная цена</div>
                <div className="text-lg font-mono font-bold text-slate-200 mt-0.5">
                  ${company.price.toFixed(2)}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-[11px] text-slate-400">Расхождение с рынком</div>
                <div
                  className={`text-lg font-mono font-bold mt-0.5 ${
                    (dcf.upsidePct ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {dcf.upsidePct !== null
                    ? `${dcf.upsidePct >= 0 ? '+' : ''}${dcf.upsidePct.toFixed(1)}%`
                    : '—'}
                </div>
              </div>
            </div>

            {/* Sensitivity Table */}
            <div className="overflow-x-auto">
              <div className="text-xs font-semibold text-slate-300 mb-2">
                Матрица чувствительности цены акции (строки — WACC %, столбцы — Рост FCF %):
              </div>
              <table className="w-full text-xs font-mono border-collapse">
                <thead>
                  <tr className="bg-slate-950 text-slate-400 border-b border-slate-800">
                    <th className="p-2 text-left">WACC \ Рост</th>
                    {dcf.sensitivity.growthSteps.map((g) => (
                      <th key={g} className="p-2 text-right">
                        {g}%
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {dcf.sensitivity.rows.map((row, rIdx) => (
                    <tr key={dcf.sensitivity.waccSteps[rIdx]} className="bg-slate-950/50">
                      <td className="p-2 font-bold text-blue-400">{dcf.sensitivity.waccSteps[rIdx]}%</td>
                      {row.map((cell, cIdx) => {
                        const isCenter = rIdx === 2 && cIdx === 2;
                        const up = cell.upsidePct ?? 0;
                        return (
                          <td
                            key={`${rIdx}-${cIdx}`}
                            className={`p-2 text-right ${
                              isCenter ? 'bg-emerald-500/15 font-bold ring-1 ring-inset ring-emerald-500/40' : ''
                            } ${
                              cell.impliedPrice === null
                                ? 'text-slate-600'
                                : up >= 10
                                  ? 'text-emerald-400'
                                  : up <= -10
                                    ? 'text-rose-400'
                                    : 'text-slate-200'
                            }`}
                          >
                            {cell.impliedPrice !== null ? `$${cell.impliedPrice.toFixed(0)}` : 'n/a'}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Bull / Base / Bear Thesis Builder */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-white">
              Инвестиционный тезис по {company.symbol} (Bull / Base / Bear)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Зафиксируйте три сценария развития бизнеса перед принятием решения и разбором с консультантом.
            </p>
          </div>
          <Button size="sm" onClick={saveThesis} className="gap-1.5">
            {savedNotice ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
            {savedNotice ? 'Тезис сохранён' : 'Сохранить тезис'}
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="text-xs font-semibold text-emerald-400 block mb-1">
              Bull Case (Оптимистичный сценарий)
            </label>
            <textarea
              rows={3}
              value={thesis.bullCase}
              onChange={(e) => setThesis({ ...thesis, bullCase: e.target.value })}
              placeholder="Драйверы ускорения выручки, расширение маржи..."
              className="w-full rounded-xl bg-slate-950 border border-slate-800 p-3 text-xs text-slate-100"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-blue-400 block mb-1">
              Base Case (Базовый сценарий)
            </label>
            <textarea
              rows={3}
              value={thesis.baseCase}
              onChange={(e) => setThesis({ ...thesis, baseCase: e.target.value })}
              placeholder="Консенсус-ожидания, справедливый P/E и темпы роста..."
              className="w-full rounded-xl bg-slate-950 border border-slate-800 p-3 text-xs text-slate-100"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-rose-400 block mb-1">
              Bear Case (Риски и пессимистичный сценарий)
            </label>
            <textarea
              rows={3}
              value={thesis.bearCase}
              onChange={(e) => setThesis({ ...thesis, bearCase: e.target.value })}
              placeholder="Давление конкуренции, сжатие маржи, риски ставки..."
              className="w-full rounded-xl bg-slate-950 border border-slate-800 p-3 text-xs text-slate-100"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
