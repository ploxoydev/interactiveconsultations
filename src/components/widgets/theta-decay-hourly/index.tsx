'use client';

/**
 * ThetaDecayHourly Widget — Simulates the brutal hourly decay of 0–1 DTE options
 * combined with the ADD / VOLD market breadth confirmation system (Slides 7 & 12).
 */
import React, { useState, useMemo, useEffect } from 'react';
import { Clock, TrendingDown, Gauge, Compass, ShieldAlert, AlertTriangle, CheckCircle2, DollarSign } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLiveSession } from '@/components/session/session-context';
import { useMirroredWidgetState } from '@/components/session/mirror-context';

const HOURS = [
  { time: '09:30', label: 'Открытие сессии', decayFactor: 1.0, note: 'Максимальная премия, высокая IV' },
  { time: '11:00', label: 'Конец первого импульса', decayFactor: 0.82, note: 'Тета начинает плавно ускоряться' },
  { time: '12:30', label: 'Обеденный флэт (Lunch)', decayFactor: 0.65, note: 'Боковик убивает премию быстрее всего' },
  { time: '14:00', label: 'Начало дневных торгов', decayFactor: 0.45, note: 'Потеряно более 50% стоимости' },
  { time: '15:00', label: 'Предфинальный час (Power Hour)', decayFactor: 0.25, note: 'Тета обвальная, опцион почти в нуле' },
  { time: '15:45', label: '15 минут до закрытия', decayFactor: 0.05, note: 'Полное обесценение, если не в ITM' },
];

export default function ThetaDecayHourlyWidget() {
  const [initialPremium, setInitialPremium] = useState(2.80);
  const [selectedHourIdx, setSelectedHourIdx] = useState(0);

  // ADD and VOLD Context sliders
  const [addValue, setAddValue] = useState(850); // -2000 to +2000
  const [voldRatio, setVoldRatio] = useState(2.1); // 0.1 to 5.0 (ratio of up to down volume)

  const { emitWidgetState } = useLiveSession();
  const mirrored = useMirroredWidgetState('theta-decay-hourly');
  const currentHour = HOURS[selectedHourIdx];

  useEffect(() => {
    if (!mirrored) return;
    if (typeof mirrored.initialPremium === 'number') setInitialPremium(mirrored.initialPremium);
    if (typeof mirrored.selectedHourIdx === 'number') setSelectedHourIdx(mirrored.selectedHourIdx);
    if (typeof mirrored.addValue === 'number') setAddValue(mirrored.addValue);
    if (typeof mirrored.voldRatio === 'number') setVoldRatio(mirrored.voldRatio);
  }, [mirrored]);

  const currentPremium = useMemo(() => {
    return initialPremium * currentHour.decayFactor;
  }, [initialPremium, currentHour]);

  const lossAmount = (initialPremium - currentPremium) * 100;
  const lossPct = Math.round((1 - currentHour.decayFactor) * 100);

  // Market context analysis
  const isAddBullish = addValue > 300;
  const isAddBearish = addValue < -300;
  const isVoldBullish = voldRatio > 1.5;
  const isVoldBearish = voldRatio < 0.7;

  const marketVerdict = useMemo(() => {
    if (isAddBullish && isVoldBullish) {
      return {
        direction: 'BULLISH',
        title: 'Широкий рынок поддерживает рост (Бычий контекст)',
        advice: 'Рекомендуется торговать сетапы на покупку CALL. Покупки PUT против такого широкого потока опасны.',
        color: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
      };
    }
    if (isAddBearish && isVoldBearish) {
      return {
        direction: 'BEARISH',
        title: 'Широкий рынок под сильным давлением продаж (Медвежий контекст)',
        advice: 'Приоритет сделкам на покупку PUT на пробоях вниз. Отскоки вверх часто оказываются ложными.',
        color: 'text-rose-400 border-rose-500/30 bg-rose-500/10',
      };
    }
    return {
      direction: 'NEUTRAL',
      title: 'Смешанный / нейтральный рынок (ADD и VOLD противоречат друг другу)',
      advice: 'Повышенная осторожность. Торгуйте строго от сильных 1H уровней, уменьшая размер позиции.',
      color: 'text-amber-400 border-amber-500/30 bg-amber-500/10',
    };
  }, [isAddBullish, isAddBearish, isVoldBullish, isVoldBearish]);

  useEffect(() => {
    emitWidgetState('theta-decay-hourly', {
      initialPremium,
      selectedHourIdx,
      time: currentHour.time,
      currentPremium,
      lossPct,
      addValue,
      voldRatio,
      verdict: marketVerdict.direction,
    });
  }, [initialPremium, selectedHourIdx, currentHour, currentPremium, lossPct, addValue, voldRatio, marketVerdict, emitWidgetState]);

  return (
    <div className="space-y-4">
      {/* SECTION 1: Hourly Theta Decay Simulator */}
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-4 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-rose-400" />
            <h3 className="text-sm font-bold text-white">
              Почасовой распад Теты для 0 DTE опциона
            </h3>
          </div>
          <span className="text-xs text-slate-400">
            Начальная премия: <strong className="text-white">${initialPremium.toFixed(2)}</strong> ($
            {(initialPremium * 100).toFixed(0)} за контракт)
          </span>
        </div>

        {/* Timeline Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
          {HOURS.map((h, idx) => (
            <button
              key={h.time}
              onClick={() => setSelectedHourIdx(idx)}
              className={cn(
                'p-2.5 rounded-lg border text-center transition-all flex flex-col items-center justify-center gap-1',
                selectedHourIdx === idx
                  ? 'border-rose-500 bg-rose-500/15 text-white ring-1 ring-rose-500/30'
                  : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700'
              )}
            >
              <span className="text-xs font-mono font-bold">{h.time}</span>
              <span className="text-[10px] text-slate-400 truncate w-full">{h.label}</span>
            </button>
          ))}
        </div>

        {/* Dynamic Loss Display */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-slate-950 border border-slate-800">
          <div>
            <span className="text-slate-400 text-xs block">Текущая стоимость опциона:</span>
            <strong className="text-lg font-bold text-white font-mono">
              ${currentPremium.toFixed(2)}{' '}
              <span className="text-xs text-slate-500 font-normal">(${(currentPremium * 100).toFixed(0)})</span>
            </strong>
          </div>

          <div>
            <span className="text-slate-400 text-xs block">Потеря от распада Теты:</span>
            <strong className="text-lg font-bold text-rose-400 font-mono">
              -${lossAmount.toFixed(0)} (-{lossPct}%)
            </strong>
          </div>

          <div>
            <span className="text-slate-400 text-xs block">Состояние рынка на {currentHour.time}:</span>
            <span className="text-xs text-slate-300 font-medium">{currentHour.note}</span>
          </div>
        </div>

        <div className="p-3 rounded-lg bg-rose-950/20 border border-rose-500/30 text-xs text-rose-200 flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Закон 0 DTE:</strong> Если цена базового актива стоит на месте или движется против вас — <strong>не ждите «отыгрыша»!</strong> Тета уничтожает премию ежечасно. При достижении ментального стоп-лосса выходите немедленно.
          </p>
        </div>
      </div>

      {/* SECTION 2: ADD & VOLD Market Context Filter */}
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-4 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-white">
              Рыночный контекст: индикаторы ADD и VOLD (Слайд 12)
            </h3>
          </div>
          <span className="text-xs text-slate-400">Ширина и объёмы рынка NYSE/NASDAQ</span>
        </div>

        {/* Sliders Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {/* ADD Slider */}
          <div className="space-y-2 bg-slate-950 p-3.5 rounded-lg border border-slate-800">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-slate-300">ADD (Разница растущих и падающих акций):</span>
              <strong
                className={cn(
                  'font-mono text-sm',
                  addValue > 0 ? 'text-emerald-400' : 'text-rose-400'
                )}
              >
                {addValue > 0 ? `+${addValue}` : addValue}
              </strong>
            </div>
            <input
              type="range"
              min="-2000"
              max="2000"
              step="50"
              value={addValue}
              onChange={(e) => setAddValue(Number(e.target.value))}
              className="w-full accent-cyan-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500">
              <span>-2000 (Экстремальные продажи)</span>
              <span>0</span>
              <span>+2000 (Мощные покупки)</span>
            </div>
          </div>

          {/* VOLD Slider */}
          <div className="space-y-2 bg-slate-950 p-3.5 rounded-lg border border-slate-800">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-slate-300">VOLD (Давление объёмов Up/Down):</span>
              <strong
                className={cn(
                  'font-mono text-sm',
                  voldRatio >= 1 ? 'text-emerald-400' : 'text-rose-400'
                )}
              >
                {voldRatio.toFixed(1)}x {voldRatio >= 1 ? 'в пользу покупателей' : 'в пользу продавцов'}
              </strong>
            </div>
            {/* Centered Slider where 50% = 1.0x (Паритет) */}
            <input
              type="range"
              min="0"
              max="100"
              step="1"
              value={
                voldRatio <= 1.0
                  ? Math.round(((voldRatio - 0.2) / 0.8) * 50)
                  : Math.round(50 + ((voldRatio - 1.0) / 3.0) * 50)
              }
              onChange={(e) => {
                const pos = Number(e.target.value);
                const calculatedRatio =
                  pos <= 50
                    ? 0.2 + (pos / 50) * 0.8
                    : 1.0 + ((pos - 50) / 50) * 3.0;
                setVoldRatio(Math.round(calculatedRatio * 10) / 10);
              }}
              className="w-full accent-cyan-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400">
              <span className="w-1/3 text-left">0.2x (Медвежий объём)</span>
              <span className="w-1/3 text-center text-cyan-400 font-bold">1.0x (Паритет)</span>
              <span className="w-1/3 text-right">4.0x (Бычий объём)</span>
            </div>
          </div>
        </div>

        {/* Calculated Verdict */}
        <div className={cn('p-4 rounded-xl border space-y-1.5 transition-all', marketVerdict.color)}>
          <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-wide">
            <Gauge className="h-4 w-4" />
            <span>Вердикт фильтра: {marketVerdict.title}</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            {marketVerdict.advice}
          </p>
        </div>
      </div>
    </div>
  );
}
