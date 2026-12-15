'use client';

import React, { useState, useMemo } from 'react';
import {
  Brain,
  SearchCheck,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  DECISION_CASES,
  EARNINGS_CASES,
  RISK_CHALLENGES,
  simulateStressTest,
} from '@/lib/simulators/scenarios';

type SimTab = 'decision' | 'earnings' | 'risk';

export function SimulatorsClient() {
  const [tab, setTab] = useState<SimTab>('decision');

  // Decision Simulator state
  const [selectedDecisionId, setSelectedDecisionId] = useState(DECISION_CASES[0].id);
  const [chosenOptId, setChosenOptId] = useState<string>('');
  const [decisionReasoning, setDecisionReasoning] = useState('');
  const [submittedDecision, setSubmittedDecision] = useState(false);

  // Earnings Detective state
  const [selectedEarnId, setSelectedEarnId] = useState(EARNINGS_CASES[0].id);
  const [checkedFlags, setCheckedFlags] = useState<string[]>([]);
  const [earningsConclusion, setEarningsConclusion] = useState('');
  const [earnFeedbackSaved, setEarnFeedbackSaved] = useState(false);

  // Risk Challenge state
  const [selectedRiskId, setSelectedRiskId] = useState(RISK_CHALLENGES[0].id);
  const activeRisk = RISK_CHALLENGES.find((r) => r.id === selectedRiskId) ?? RISK_CHALLENGES[0];
  const [portfolioUsd, setPortfolioUsd] = useState(activeRisk.defaultPortfolioUsd);
  const [positionPct, setPositionPct] = useState(activeRisk.defaultRiskPct);
  const [leverage, setLeverage] = useState(activeRisk.defaultLeverage);

  const activeDecision = DECISION_CASES.find((d) => d.id === selectedDecisionId) ?? DECISION_CASES[0];
  const activeEarn = EARNINGS_CASES.find((e) => e.id === selectedEarnId) ?? EARNINGS_CASES[0];

  const stressResult = useMemo(
    () =>
      simulateStressTest({
        portfolioUsd,
        positionPct,
        leverage,
        shockPct: activeRisk.shockPct,
      }),
    [portfolioUsd, positionPct, leverage, activeRisk.shockPct]
  );

  function selectRiskPreset(id: string) {
    setSelectedRiskId(id);
    const sc = RISK_CHALLENGES.find((r) => r.id === id);
    if (sc) {
      setPortfolioUsd(sc.defaultPortfolioUsd);
      setPositionPct(sc.defaultRiskPct);
      setLeverage(sc.defaultLeverage);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
            ALPHA INVEST · Practical Analytical Simulators
          </span>
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-100 mt-1">
            Аналитические симуляторы: Решения, Отчётность и Риск
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Тренируйте самостоятельное инвестиционное мышление без слепого следования сигналам: разбирайте реальные дилеммы, отчёты и стресс-тесты портфеля.
          </p>
        </div>

        <div className="flex bg-slate-900 border border-slate-800 rounded-xl p-1">
          <button
            onClick={() => setTab('decision')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
              tab === 'decision' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Brain className="h-3.5 w-3.5" />
            Решения
          </button>
          <button
            onClick={() => setTab('earnings')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
              tab === 'earnings' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <SearchCheck className="h-3.5 w-3.5" />
            Детектив отчётов
          </button>
          <button
            onClick={() => setTab('risk')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
              tab === 'risk' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            Риск-челлендж
          </button>
        </div>
      </div>

      {/* TAB 1: DECISION SIMULATOR */}
      {tab === 'decision' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {DECISION_CASES.map((c) => (
              <button
                key={c.id}
                onClick={() => {
                  setSelectedDecisionId(c.id);
                  setChosenOptId('');
                  setSubmittedDecision(false);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                  c.id === activeDecision.id
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {c.title}
              </button>
            ))}
          </div>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base">{activeDecision.title}</CardTitle>
                <Badge variant="outline">{activeDecision.category}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <p className="text-sm text-slate-200 leading-relaxed">{activeDecision.situation}</p>

              <div className="grid md:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                  <div className="font-bold text-slate-300 uppercase text-[11px]">Исходные данные кейса</div>
                  <ul className="space-y-1 text-slate-400 list-disc list-inside">
                    {activeDecision.keyDataPoints.map((pt) => (
                      <li key={pt}>{pt}</li>
                    ))}
                  </ul>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                  <div className="font-bold text-emerald-400 uppercase text-[11px]">На какие факторы смотреть</div>
                  <ul className="space-y-1 text-slate-300 list-disc list-inside">
                    {activeDecision.factorsToIdentify.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="space-y-2">
                <div className="font-semibold text-slate-200">Выберите действие:</div>
                {activeDecision.options.map((o) => (
                  <button
                    key={o.id}
                    onClick={() => setChosenOptId(o.id)}
                    className={`w-full text-left p-3 rounded-xl border transition-colors ${
                      chosenOptId === o.id
                        ? 'bg-emerald-500/15 border-emerald-500/50 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>

              <textarea
                rows={3}
                value={decisionReasoning}
                onChange={(e) => setDecisionReasoning(e.target.value)}
                placeholder="Обоснуйте ваше решение (какие риски учтены, почему выбрана именно эта тактика)..."
                className="w-full rounded-xl bg-slate-950 border border-slate-800 p-3 text-xs text-white"
              />

              <Button
                disabled={!chosenOptId || decisionReasoning.trim().length < 5}
                onClick={() => setSubmittedDecision(true)}
              >
                Проверить последствия решения
              </Button>

              {submittedDecision && chosenOptId && (
                <div className="p-4 rounded-xl bg-slate-950 border border-emerald-500/40 space-y-2">
                  {(() => {
                    const picked = activeDecision.options.find((x) => x.id === chosenOptId)!;
                    return (
                      <>
                        <div className={`font-bold flex items-center gap-1.5 ${picked.quality === 'optimal' ? 'text-emerald-400' : 'text-amber-300'}`}>
                          {picked.quality === 'optimal' ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                          Разбор последствий ({picked.quality === 'optimal' ? 'Оптимальный выбор' : 'Высокий риск'}):
                        </div>
                        <p className="text-slate-200">{picked.consequence}</p>
                        <p className="text-slate-400 pt-1 border-t border-slate-800">
                          Комментарий консультанта: {activeDecision.consultantNote}
                        </p>
                      </>
                    );
                  })()}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 2: EARNINGS DETECTIVE */}
      {tab === 'earnings' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {EARNINGS_CASES.map((e) => (
              <button
                key={e.id}
                onClick={() => {
                  setSelectedEarnId(e.id);
                  setCheckedFlags([]);
                  setEarnFeedbackSaved(false);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                  e.id === activeEarn.id
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {e.company} ({e.quarter})
              </button>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">{activeEarn.company} — Разбор релиза {activeEarn.quarter}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 font-mono">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-slate-400 font-sans">Выручка (Факт / Прогноз)</div>
                  <div className="text-sm font-bold text-emerald-400 mt-0.5">
                    ${activeEarn.revenueActualB}B vs ${activeEarn.revenueEstB}B
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-slate-400 font-sans">EPS (Факт / Прогноз)</div>
                  <div className="text-sm font-bold text-emerald-400 mt-0.5">
                    ${activeEarn.epsActual} vs ${activeEarn.epsEst}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-slate-400 font-sans">Валовая маржа</div>
                  <div className="text-sm font-bold text-amber-300 mt-0.5">
                    {activeEarn.grossMarginPrevPct}% → {activeEarn.grossMarginCurrPct}%
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-slate-400 font-sans">FCF / CapEx Δ</div>
                  <div className="text-sm font-bold text-sky-400 mt-0.5">
                    ${activeEarn.fcfB}B · CapEx +{activeEarn.capexChangePct}%
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                <div className="font-semibold text-amber-300">Гайденс и комментарий менеджмента:</div>
                <p className="text-slate-300">{activeEarn.guidanceChange}</p>
                <p className="text-slate-400 italic">{activeEarn.managementQuote}</p>
              </div>

              <div className="space-y-2">
                <div className="font-semibold text-slate-200">{activeEarn.riskPrompt}</div>
                <div className="space-y-1.5">
                  {activeEarn.checkpoints.map((cp) => (
                    <label key={cp.id} className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-950 border border-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checkedFlags.includes(cp.id)}
                        onChange={() =>
                          setCheckedFlags((prev) =>
                            prev.includes(cp.id) ? prev.filter((x) => x !== cp.id) : [...prev, cp.id]
                          )
                        }
                        className="accent-emerald-500"
                      />
                      <span className="text-slate-200">{cp.text}</span>
                    </label>
                  ))}
                </div>
              </div>

              <textarea
                rows={3}
                value={earningsConclusion}
                onChange={(e) => setEarningsConclusion(e.target.value)}
                placeholder="Сформулируйте ваш аналитический вывод по отчёту..."
                className="w-full rounded-xl bg-slate-950 border border-slate-800 p-3 text-white"
              />

              <Button onClick={() => setEarnFeedbackSaved(true)}>Зафиксировать разбор</Button>

              {earnFeedbackSaved && (
                <div className="p-3.5 rounded-xl bg-emerald-950/30 border border-emerald-500/40 text-emerald-200 space-y-1">
                  <div className="font-bold">Эталонный разбор ключевых сигналов:</div>
                  <p>
                    Вы выбрали {checkedFlags.length} пункт(а/ов). Красные флаги этого отчёта:{' '}
                    {activeEarn.checkpoints.filter((c) => c.isRedFlag).map((c) => c.text).join('; ')}.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 3: RISK CHALLENGE */}
      {tab === 'risk' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {RISK_CHALLENGES.map((r) => (
              <button
                key={r.id}
                onClick={() => selectRiskPreset(r.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                  r.id === activeRisk.id
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {r.title}
              </button>
            ))}
          </div>

          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-base">{activeRisk.title}</CardTitle>
                <Badge variant="outline" className="bg-purple-500/15 text-purple-300 border-purple-500/40">
                  Модельная стресс-симуляция (шок {activeRisk.shockPct}%)
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-5 text-xs">
              <p className="text-slate-300">{activeRisk.description}</p>

              <div className="grid sm:grid-cols-3 gap-4">
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Размер портфеля:</span>
                    <span className="font-mono font-bold text-white">${portfolioUsd.toLocaleString()}</span>
                  </div>
                  <input type="range" min={5000} max={250000} step={5000} value={portfolioUsd} onChange={(e) => setPortfolioUsd(Number(e.target.value))} className="w-full accent-emerald-500" />
                </div>

                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Доля позиции (% портфеля):</span>
                    <span className={`font-mono font-bold ${positionPct > activeRisk.recommendedMaxRiskPct ? 'text-rose-400' : 'text-emerald-400'}`}>
                      {positionPct}% (рек. ≤ {activeRisk.recommendedMaxRiskPct}%)
                    </span>
                  </div>
                  <input type="range" min={1} max={100} step={1} value={positionPct} onChange={(e) => setPositionPct(Number(e.target.value))} className="w-full accent-rose-500" />
                </div>

                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Кредитное плечо:</span>
                    <span className="font-mono font-bold text-amber-300">{leverage}x</span>
                  </div>
                  <input type="range" min={1} max={4} step={0.5} value={leverage} onChange={(e) => setLeverage(Number(e.target.value))} className="w-full accent-amber-500" />
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 font-mono">
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="font-sans text-slate-400">Экспозиция позиции</div>
                  <div className="text-lg font-bold text-white mt-0.5">${stressResult.positionExposureUsd.toLocaleString()}</div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="font-sans text-slate-400">Убыток при шоке {activeRisk.shockPct}%</div>
                  <div className="text-lg font-bold text-rose-400 mt-0.5">
                    -${stressResult.estimatedLossUsd.toLocaleString()} ({stressResult.portfolioDrawdownPct}%)
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="font-sans text-slate-400">Остаток капитала</div>
                  <div className="text-lg font-bold text-emerald-400 mt-0.5">${stressResult.endingPortfolioUsd.toLocaleString()}</div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="font-sans text-slate-400">Нужно роста для восстановления</div>
                  <div className="text-lg font-bold text-amber-300 mt-0.5">
                    {stressResult.requiredRecoveryGainPct !== null ? `+${stressResult.requiredRecoveryGainPct}%` : 'Полная потеря'}
                  </div>
                </div>
              </div>

              {stressResult.marginCallRisk && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0" />
                  Критический риск Margin Call: просадка портфеля превысила 50% из-за плеча {leverage}x! Снизьте размер позиции или уберите плечо.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
