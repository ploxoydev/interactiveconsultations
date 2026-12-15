'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Activity,
  BookmarkPlus,
  RefreshCw,
  Radio,
  Trash2,
  RotateCcw,
  AlertTriangle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { computeHistoricalPortfolioAnalytics } from '@/lib/portfolio/analytics';
import type { PricePoint } from '@/lib/calculations/portfolio';

export interface PortfolioAssetDef {
  id: string;
  name: string;
  ticker: string;
  category: string;
}

interface SavedVersion {
  id: string;
  name: string;
  createdAt: string;
  weights: Record<string, number>;
  expectedReturnPct: number;
}

interface PortfolioAnalyticsPanelProps {
  assetsList: PortfolioAssetDef[];
  weights: Record<string, number>;
  expectedReturnPct: number;
  onRestoreVersion: (weights: Record<string, number>) => void;
}

const ASSET_TO_YAHOO_SYMBOL: Record<string, string> = {
  growth: 'QQQ',
  broad: 'SPY',
  dividend: 'SCHD',
  bonds: 'TLT',
  gold: 'GLD',
  cash: 'SGOV',
};

function resolveYahooSymbol(asset: PortfolioAssetDef): string | null {
  if (asset.id === 'kz_bonds') return null; // Local KASE bonds not listed on Yahoo Finance
  if (ASSET_TO_YAHOO_SYMBOL[asset.id]) return ASSET_TO_YAHOO_SYMBOL[asset.id];
  if (asset.id.startsWith('custom_')) return asset.ticker.trim().toUpperCase();
  return null;
}

export function PortfolioAnalyticsPanel({
  assetsList,
  weights,
  expectedReturnPct,
  onRestoreVersion,
}: PortfolioAnalyticsPanelProps) {
  const [range, setRange] = useState<'1y' | '2y' | '5y'>('1y');
  const [loading, setLoading] = useState(false);
  const [seriesBySymbol, setSeriesBySymbol] = useState<Record<string, PricePoint[]>>({});
  const [dataStatus, setDataStatus] = useState<string>('historical');

  // Saved versions
  const [versions, setVersions] = useState<SavedVersion[]>([]);
  const [versionName, setVersionName] = useState('');
  const [sessionSyncMsg, setSessionSyncMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('alpha_portfolio_versions');
      if (raw) setVersions(JSON.parse(raw));
    } catch {
      // ignore
    }
  }, []);

  const { mappedWeights, hasNonYahooWeight } = useMemo(() => {
    const out: Record<string, number> = {};
    let nonYahoo = false;
    for (const a of assetsList) {
      const w = weights[a.id] ?? 0;
      if (w <= 0) continue;
      const sym = resolveYahooSymbol(a);
      if (sym) {
        out[sym] = (out[sym] ?? 0) + w;
      } else {
        nonYahoo = true;
      }
    }
    return { mappedWeights: out, hasNonYahooWeight: nonYahoo };
  }, [assetsList, weights]);

  const activeSymbolsKey = Object.keys(mappedWeights).sort().join(',');

  const loadHistoricalSeries = useCallback(async () => {
    const syms = activeSymbolsKey ? activeSymbolsKey.split(',') : [];
    if (syms.length === 0) return;

    setLoading(true);
    try {
      const results = await Promise.all(
        syms.map(async (sym) => {
          const res = await fetch(`/api/market/history?symbol=${encodeURIComponent(sym)}&range=${range}&interval=1d`);
          if (!res.ok) return null;
          const json = await res.json();
          return { sym, bars: json.bars ?? [], status: json.provenance?.dataStatus ?? 'historical' };
        })
      );

      const nextMap: Record<string, PricePoint[]> = {};
      let anyDemo = false;
      for (const r of results) {
        if (r && r.bars.length > 0) {
          nextMap[r.sym] = r.bars.map((b: { date: string; close: number }) => ({ date: b.date, close: b.close }));
          if (r.status === 'demo') anyDemo = true;
        }
      }
      setSeriesBySymbol(nextMap);
      setDataStatus(anyDemo ? 'demo' : 'historical');
    } finally {
      setLoading(false);
    }
  }, [activeSymbolsKey, range]);

  useEffect(() => {
    loadHistoricalSeries();
  }, [loadHistoricalSeries]);

  const metrics = useMemo(
    () => computeHistoricalPortfolioAnalytics(seriesBySymbol, mappedWeights, 0.045),
    [seriesBySymbol, mappedWeights]
  );

  function saveVersion(e: React.FormEvent) {
    e.preventDefault();
    const label = versionName.trim() || `Сценарий от ${new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}`;
    const next: SavedVersion[] = [
      {
        id: `ver-${Date.now()}`,
        name: label,
        createdAt: new Date().toISOString(),
        weights: { ...weights },
        expectedReturnPct: Number((expectedReturnPct * 100).toFixed(1)),
      },
      ...versions,
    ].slice(0, 8);
    setVersions(next);
    setVersionName('');
    try {
      localStorage.setItem('alpha_portfolio_versions', JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  function deleteVersion(id: string) {
    const next = versions.filter((v) => v.id !== id);
    setVersions(next);
    try {
      localStorage.setItem('alpha_portfolio_versions', JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  async function pushToActiveSession() {
    setSessionSyncMsg(null);
    try {
      const sRes = await fetch('/api/sessions');
      if (!sRes.ok) {
        setSessionSyncMsg('Нет доступа к списку сессий');
        return;
      }
      const sJson = await sRes.json();
      const active = (sJson.sessions || []).find((s: { status: string }) => s.status === 'active');
      if (!active) {
        setSessionSyncMsg('Активная живая консультация не найдена');
        return;
      }

      const allocations = assetsList
        .filter((a) => (weights[a.id] ?? 0) > 0)
        .map((a) => ({ symbol: a.ticker, name: a.name, weight: weights[a.id] }));

      const patchRes = await fetch(`/api/sessions/${active.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspace: {
            portfolioScenario: {
              name: 'Сценарий из Конструктора портфеля',
              allocations,
            },
          },
        }),
      });
      if (patchRes.ok) {
        setSessionSyncMsg('Портфель синхронизирован с живой сессией ✓');
      } else {
        const err = await patchRes.json();
        setSessionSyncMsg(err.error || 'Редактирование ограничено режимом «Ведущий»');
      }
    } catch {
      setSessionSyncMsg('Ошибка сети при синхронизации');
    }
  }

  return (
    <div className="space-y-6 pt-4 border-t border-slate-800">
      {/* Historical Backtest Section */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-emerald-400" />
              <h3 className="text-base font-bold text-white">
                Исторический риск-анализ и корреляции (Yahoo Finance)
              </h3>
              <Badge variant="outline" className="text-[11px]">
                {dataStatus === 'demo' ? 'Демо-ряды' : 'Исторические котировки (факт)'}
              </Badge>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Фактическая волатильность, Max Drawdown и Sharpe по реальным дневным ценам ETF ({metrics.symbols.join(', ') || '—'}). Историческая доходность не гарантирует будущих результатов.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(['1y', '2y', '5y'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono border ${
                  range === r
                    ? 'bg-emerald-600 border-emerald-500 text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                {r.toUpperCase()}
              </button>
            ))}
            <Button size="sm" variant="outline" onClick={loadHistoricalSeries} disabled={loading}>
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </Button>
            <Button size="sm" onClick={pushToActiveSession} className="gap-1.5">
              <Radio className="h-3.5 w-3.5" />
              В живую сессию
            </Button>
          </div>
        </div>

        {sessionSyncMsg && (
          <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300">
            {sessionSyncMsg}
          </div>
        )}

        {hasNonYahooWeight && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
            Локальные облигации РК (KASE 21–23%) учитываются в прогнозе сложного процента, но исключены из исторического бэктеста акций США (для них нет дневного тикера на Yahoo Finance).
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 text-xs font-mono">
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
            <div className="text-[11px] text-slate-400 font-sans">Истор. доход ({range})</div>
            <div className={`text-base font-bold mt-0.5 ${metrics.totalReturnPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {metrics.totalReturnPct >= 0 ? '+' : ''}{metrics.totalReturnPct}%
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
            <div className="text-[11px] text-slate-400 font-sans">Истор. CAGR</div>
            <div className="text-base font-bold text-white mt-0.5">{metrics.cagrPct}%</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
            <div className="text-[11px] text-slate-400 font-sans">Волатильность (год.)</div>
            <div className="text-base font-bold text-amber-300 mt-0.5">{metrics.annualVolatilityPct}%</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
            <div className="text-[11px] text-slate-400 font-sans">Макс. просадка (Max DD)</div>
            <div className="text-base font-bold text-rose-400 mt-0.5">{metrics.maxDrawdownPct}%</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
            <div className="text-[11px] text-slate-400 font-sans">Коэфф. Шарпа (rf=4.5%)</div>
            <div className="text-base font-bold text-sky-400 mt-0.5">{metrics.sharpeRatio}</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
            <div className="text-[11px] text-slate-400 font-sans">Диверсификация (HHI)</div>
            <div className="text-base font-bold text-purple-400 mt-0.5">
              {metrics.hhiConcentration} ({metrics.effectiveBets} активов)
            </div>
          </div>
        </div>

        {/* Correlation Matrix */}
        {metrics.symbols.length >= 2 && (
          <div className="overflow-x-auto">
            <div className="text-xs font-semibold text-slate-300 mb-2">
              Матрица парных корреляций дневных доходностей ({metrics.tradingDays} торговых дней: {metrics.startDate} — {metrics.endDate}):
            </div>
            <table className="w-full text-xs font-mono border-collapse">
              <thead>
                <tr className="bg-slate-950 text-slate-400 border-b border-slate-800">
                  <th className="p-2 text-left">Тикер</th>
                  {metrics.symbols.map((s) => (
                    <th key={s} className="p-2 text-right">{s}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {metrics.symbols.map((rowSym, i) => (
                  <tr key={rowSym} className="bg-slate-950/40">
                    <td className="p-2 font-bold text-white">{rowSym}</td>
                    {metrics.correlationMatrix[i].map((corr, j) => (
                      <td
                        key={`${i}-${j}`}
                        className={`p-2 text-right ${
                          i === j
                            ? 'text-slate-500'
                            : corr <= 0.1
                              ? 'text-emerald-400 font-bold'
                              : corr >= 0.75
                                ? 'text-amber-300'
                                : 'text-slate-200'
                        }`}
                      >
                        {corr.toFixed(2)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Saved Portfolio Versions */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-white">Сохранённые версии портфеля и сравнение сценариев</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Сохраняйте текущие доли, тестируйте альтернативы и возвращайтесь к удачным версиям в один клик.
            </p>
          </div>
          <form onSubmit={saveVersion} className="flex gap-2">
            <input
              value={versionName}
              onChange={(e) => setVersionName(e.target.value)}
              placeholder="Название версии (напр. Защита 2026)"
              className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-1.5 text-xs text-white w-56"
            />
            <Button type="submit" size="sm" className="gap-1.5">
              <BookmarkPlus className="h-3.5 w-3.5" />
              Сохранить версию
            </Button>
          </form>
        </div>

        {versions.length === 0 ? (
          <p className="text-xs text-slate-500">Сохранённых версий пока нет. Нажмите «Сохранить версию», чтобы зафиксировать текущий срез.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {versions.map((v) => (
              <div key={v.id} className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-100">{v.name}</div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(v.createdAt).toLocaleString('ru-RU')} · Модельная доходность {v.expectedReturnPct}%
                    </div>
                  </div>
                  <button onClick={() => deleteVersion(v.id)} className="text-slate-500 hover:text-rose-400">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-1">
                  {Object.entries(v.weights)
                    .filter(([, w]) => w > 0)
                    .map(([k, w]) => (
                      <span key={k} className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 font-mono text-[11px] text-slate-300">
                        {k}: {w}%
                      </span>
                    ))}
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onRestoreVersion(v.weights)}
                  className="w-full gap-1.5 text-xs h-7"
                >
                  <RotateCcw className="h-3 w-3" />
                  Применить веса
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
