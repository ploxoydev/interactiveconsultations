import { calculateBlackScholes, type OptionKind } from './black-scholes';

export type LegInstrumentType = OptionKind | 'stock';
export type LegSide = 'long' | 'short';
export type QuoteSourceLabel = 'market_quote' | 'manual' | 'theoretical';

export interface StrategyLeg {
  id: string;
  instrument: LegInstrumentType;
  side: LegSide;
  strike: number; // ignored for 'stock', used as entry price for stock
  dte: number;
  iv: number; // decimal, e.g. 0.28
  premium: number; // option premium per share, or stock entry price
  quantity: number; // number of 100-share contracts (or 100-share stock lots for covered call)
  source: QuoteSourceLabel;
}

export type StrategyPresetId =
  | 'long_call'
  | 'long_put'
  | 'covered_call'
  | 'cash_secured_put'
  | 'bull_call_spread'
  | 'bear_put_spread'
  | 'bull_put_spread'
  | 'bear_call_spread'
  | 'iron_condor'
  | 'butterfly'
  | 'calendar_spread'
  | 'diagonal_spread';

export interface StrategyPresetMeta {
  id: StrategyPresetId;
  name: string;
  outlook: string;
  buildLegs: (spot: number) => StrategyLeg[];
}

const rStrike = (val: number) => Math.max(1, Math.round(val));
const bsPrice = (type: OptionKind, spot: number, strike: number, dte: number, iv = 0.3) =>
  Number(
    calculateBlackScholes({
      type,
      spot,
      strike,
      timeYears: dte / 365,
      rate: 0.045,
      volatility: iv,
    }).price.toFixed(2)
  );

export const STRATEGY_PRESETS: StrategyPresetMeta[] = [
  {
    id: 'long_call',
    name: 'Long Call (Покупка Колла)',
    outlook: 'Бычий (неограниченный потенциал)',
    buildLegs: (spot) => {
      const k = rStrike(spot);
      return [
        { id: 'leg-1', instrument: 'call', side: 'long', strike: k, dte: 30, iv: 0.3, premium: bsPrice('call', spot, k, 30), quantity: 1, source: 'theoretical' },
      ];
    },
  },
  {
    id: 'long_put',
    name: 'Long Put (Покупка Пута)',
    outlook: 'Медвежий / Хедж портфеля',
    buildLegs: (spot) => {
      const k = rStrike(spot);
      return [
        { id: 'leg-1', instrument: 'put', side: 'long', strike: k, dte: 30, iv: 0.3, premium: bsPrice('put', spot, k, 30), quantity: 1, source: 'theoretical' },
      ];
    },
  },
  {
    id: 'covered_call',
    name: 'Covered Call (Покрытый Колл)',
    outlook: 'Умеренно-бычий / Генерация премии',
    buildLegs: (spot) => {
      const k = rStrike(spot * 1.05);
      return [
        { id: 'leg-1', instrument: 'stock', side: 'long', strike: spot, dte: 30, iv: 0, premium: spot, quantity: 1, source: 'theoretical' },
        { id: 'leg-2', instrument: 'call', side: 'short', strike: k, dte: 30, iv: 0.28, premium: bsPrice('call', spot, k, 30, 0.28), quantity: 1, source: 'theoretical' },
      ];
    },
  },
  {
    id: 'cash_secured_put',
    name: 'Cash-Secured Put (Обеспеченный Пут)',
    outlook: 'Готовность купить акцию со скидкой',
    buildLegs: (spot) => {
      const k = rStrike(spot * 0.95);
      return [
        { id: 'leg-1', instrument: 'put', side: 'short', strike: k, dte: 30, iv: 0.3, premium: bsPrice('put', spot, k, 30), quantity: 1, source: 'theoretical' },
      ];
    },
  },
  {
    id: 'bull_call_spread',
    name: 'Bull Call Spread (Бычий колл-спред)',
    outlook: 'Умеренно-бычий с ограниченным риском',
    buildLegs: (spot) => {
      const k1 = rStrike(spot * 0.98);
      const k2 = rStrike(spot * 1.05);
      return [
        { id: 'leg-1', instrument: 'call', side: 'long', strike: k1, dte: 30, iv: 0.3, premium: bsPrice('call', spot, k1, 30), quantity: 1, source: 'theoretical' },
        { id: 'leg-2', instrument: 'call', side: 'short', strike: k2, dte: 30, iv: 0.3, premium: bsPrice('call', spot, k2, 30), quantity: 1, source: 'theoretical' },
      ];
    },
  },
  {
    id: 'bear_put_spread',
    name: 'Bear Put Spread (Медвежий пут-спред)',
    outlook: 'Умеренно-медвежий',
    buildLegs: (spot) => {
      const k1 = rStrike(spot * 1.02);
      const k2 = rStrike(spot * 0.95);
      return [
        { id: 'leg-1', instrument: 'put', side: 'long', strike: k1, dte: 30, iv: 0.3, premium: bsPrice('put', spot, k1, 30), quantity: 1, source: 'theoretical' },
        { id: 'leg-2', instrument: 'put', side: 'short', strike: k2, dte: 30, iv: 0.3, premium: bsPrice('put', spot, k2, 30), quantity: 1, source: 'theoretical' },
      ];
    },
  },
  {
    id: 'bull_put_spread',
    name: 'Bull Put Spread (Кредитный бычий спред)',
    outlook: 'Нейтрально-бычий (распад времени в плюс)',
    buildLegs: (spot) => {
      const k1 = rStrike(spot * 0.96);
      const k2 = rStrike(spot * 0.91);
      return [
        { id: 'leg-1', instrument: 'put', side: 'short', strike: k1, dte: 30, iv: 0.3, premium: bsPrice('put', spot, k1, 30), quantity: 1, source: 'theoretical' },
        { id: 'leg-2', instrument: 'put', side: 'long', strike: k2, dte: 30, iv: 0.3, premium: bsPrice('put', spot, k2, 30), quantity: 1, source: 'theoretical' },
      ];
    },
  },
  {
    id: 'bear_call_spread',
    name: 'Bear Call Spread (Кредитный медвежий спред)',
    outlook: 'Нейтрально-медвежий',
    buildLegs: (spot) => {
      const k1 = rStrike(spot * 1.04);
      const k2 = rStrike(spot * 1.09);
      return [
        { id: 'leg-1', instrument: 'call', side: 'short', strike: k1, dte: 30, iv: 0.3, premium: bsPrice('call', spot, k1, 30), quantity: 1, source: 'theoretical' },
        { id: 'leg-2', instrument: 'call', side: 'long', strike: k2, dte: 30, iv: 0.3, premium: bsPrice('call', spot, k2, 30), quantity: 1, source: 'theoretical' },
      ];
    },
  },
  {
    id: 'iron_condor',
    name: 'Iron Condor (Железный Кондор)',
    outlook: 'Боковик / Низкая волатильность',
    buildLegs: (spot) => {
      const lp = rStrike(spot * 0.9);
      const sp = rStrike(spot * 0.95);
      const sc = rStrike(spot * 1.05);
      const lc = rStrike(spot * 1.1);
      return [
        { id: 'leg-1', instrument: 'put', side: 'long', strike: lp, dte: 30, iv: 0.3, premium: bsPrice('put', spot, lp, 30), quantity: 1, source: 'theoretical' },
        { id: 'leg-2', instrument: 'put', side: 'short', strike: sp, dte: 30, iv: 0.3, premium: bsPrice('put', spot, sp, 30), quantity: 1, source: 'theoretical' },
        { id: 'leg-3', instrument: 'call', side: 'short', strike: sc, dte: 30, iv: 0.3, premium: bsPrice('call', spot, sc, 30), quantity: 1, source: 'theoretical' },
        { id: 'leg-4', instrument: 'call', side: 'long', strike: lc, dte: 30, iv: 0.3, premium: bsPrice('call', spot, lc, 30), quantity: 1, source: 'theoretical' },
      ];
    },
  },
  {
    id: 'butterfly',
    name: 'Long Call Butterfly (Бабочка)',
    outlook: 'Точечный прогноз у центрального страйка',
    buildLegs: (spot) => {
      const k1 = rStrike(spot * 0.95);
      const k2 = rStrike(spot);
      const k3 = rStrike(spot * 1.05);
      return [
        { id: 'leg-1', instrument: 'call', side: 'long', strike: k1, dte: 30, iv: 0.3, premium: bsPrice('call', spot, k1, 30), quantity: 1, source: 'theoretical' },
        { id: 'leg-2', instrument: 'call', side: 'short', strike: k2, dte: 30, iv: 0.3, premium: bsPrice('call', spot, k2, 30), quantity: 2, source: 'theoretical' },
        { id: 'leg-3', instrument: 'call', side: 'long', strike: k3, dte: 30, iv: 0.3, premium: bsPrice('call', spot, k3, 30), quantity: 1, source: 'theoretical' },
      ];
    },
  },
  {
    id: 'calendar_spread',
    name: 'Calendar Spread (Календарный спред)',
    outlook: 'Заработок на разнице теты и росте IV',
    buildLegs: (spot) => {
      const k = rStrike(spot);
      return [
        { id: 'leg-1', instrument: 'call', side: 'short', strike: k, dte: 14, iv: 0.3, premium: bsPrice('call', spot, k, 14), quantity: 1, source: 'theoretical' },
        { id: 'leg-2', instrument: 'call', side: 'long', strike: k, dte: 45, iv: 0.3, premium: bsPrice('call', spot, k, 45), quantity: 1, source: 'theoretical' },
      ];
    },
  },
  {
    id: 'diagonal_spread',
    name: 'Diagonal Spread (Диагональный спред)',
    outlook: 'Направленная версия календарного спреда',
    buildLegs: (spot) => {
      const kNear = rStrike(spot * 1.04);
      const kFar = rStrike(spot * 0.98);
      return [
        { id: 'leg-1', instrument: 'call', side: 'short', strike: kNear, dte: 14, iv: 0.3, premium: bsPrice('call', spot, kNear, 14), quantity: 1, source: 'theoretical' },
        { id: 'leg-2', instrument: 'call', side: 'long', strike: kFar, dte: 45, iv: 0.3, premium: bsPrice('call', spot, kFar, 45), quantity: 1, source: 'theoretical' },
      ];
    },
  },
];

export interface PayoffCurvePoint {
  price: number;
  expirationPnl: number;
  theoreticalPnl: number;
}

export interface StrategyAnalysisResult {
  curve: PayoffCurvePoint[];
  netCostUsd: number; // positive = debit, negative = credit
  maxProfitUsd: number | null; // null = unlimited upside
  maxLossUsd: number | null; // null = unlimited downside (stored negative when finite)
  riskRewardRatio: number | null;
  breakevens: number[];
  greeks: {
    delta: number; // per 100-share portfolio scale (dollar move per $1 underlying)
    gamma: number;
    thetaPerDay: number; // USD/day
    vegaPerPct: number; // USD per +1% IV
    rhoPerPct: number; // USD per +1% rate
  };
}

export function evaluateStrategyPayoff(
  legs: StrategyLeg[],
  spotPrice: number,
  options: {
    riskFreeRate?: number;
    daysForward?: number;
    ivShiftDecimal?: number;
    priceRangePct?: number;
  } = {}
): StrategyAnalysisResult {
  const rate = options.riskFreeRate ?? 0.045;
  const daysForward = options.daysForward ?? 0;
  const ivShift = options.ivShiftDecimal ?? 0;
  const rangePct = options.priceRangePct ?? 0.25;

  const minDte = legs.reduce(
    (min, l) => (l.instrument !== 'stock' ? Math.min(min, l.dte) : min),
    legs.some((l) => l.instrument !== 'stock') ? Infinity : 30
  );
  const nearestExpDays = Number.isFinite(minDte) ? minDte : 30;

  // Entry cost in USD (multiplier 100 shares per contract/lot)
  const netCostUsd = legs.reduce((sum, leg) => {
    const sign = leg.side === 'long' ? 1 : -1;
    return sum + sign * leg.premium * leg.quantity * 100;
  }, 0);

  // Price grid around spot & strikes
  const pricesOfInterest = [spotPrice, ...legs.map((l) => l.strike).filter((k) => k > 0)];
  const minCenter = Math.min(...pricesOfInterest);
  const maxCenter = Math.max(...pricesOfInterest);
  const lowPrice = Math.max(1, Math.floor(minCenter * (1 - rangePct)));
  const highPrice = Math.ceil(maxCenter * (1 + rangePct));
  const steps = 60;
  const stepSize = Math.max(0.5, (highPrice - lowPrice) / steps);

  const curve: PayoffCurvePoint[] = [];

  function legValueAt(leg: StrategyLeg, sPrice: number, targetDaysElapsed: number): number {
    if (leg.instrument === 'stock') {
      return sPrice;
    }
    const remDte = Math.max(0, leg.dte - targetDaysElapsed);
    const iv = Math.max(0.01, leg.iv + ivShift);
    return calculateBlackScholes({
      type: leg.instrument,
      spot: sPrice,
      strike: leg.strike,
      timeYears: remDte / 365,
      rate,
      volatility: iv,
    }).price;
  }

  for (let i = 0; i <= steps; i++) {
    const p = Number((lowPrice + i * stepSize).toFixed(2));
    let expValUsd = 0;
    let theoValUsd = 0;

    for (const leg of legs) {
      const sign = leg.side === 'long' ? 1 : -1;
      const vExp = legValueAt(leg, p, nearestExpDays);
      const vTheo = legValueAt(leg, p, daysForward);
      expValUsd += sign * vExp * leg.quantity * 100;
      theoValUsd += sign * vTheo * leg.quantity * 100;
    }

    curve.push({
      price: p,
      expirationPnl: Number((expValUsd - netCostUsd).toFixed(2)),
      theoreticalPnl: Number((theoValUsd - netCostUsd).toFixed(2)),
    });
  }

  // Detect net slope at extreme upside and evaluate S = 0.01 boundary for put/stock downside
  const netUpsideDelta = legs.reduce((acc, l) => {
    const sign = l.side === 'long' ? 1 : -1;
    if (l.instrument === 'stock' || l.instrument === 'call') return acc + sign * l.quantity;
    return acc;
  }, 0);

  let pnlAtZeroUsd = -netCostUsd;
  for (const leg of legs) {
    const sign = leg.side === 'long' ? 1 : -1;
    pnlAtZeroUsd += sign * legValueAt(leg, 0.01, nearestExpDays) * leg.quantity * 100;
  }

  const pnls = [...curve.map((c) => c.expirationPnl), pnlAtZeroUsd];
  const maxFiniteProfit = Math.max(...pnls);
  const minFiniteLoss = Math.min(...pnls);

  const maxProfitUsd = netUpsideDelta > 0 ? null : Number(maxFiniteProfit.toFixed(2));
  const maxLossUsd = netUpsideDelta < 0 ? null : Number(minFiniteLoss.toFixed(2));
  const riskRewardRatio =
    maxProfitUsd !== null && maxLossUsd !== null && maxLossUsd < 0
      ? Number((maxProfitUsd / Math.abs(maxLossUsd)).toFixed(2))
      : null;

  // Breakevens by zero-crossing interpolation
  const breakevens: number[] = [];
  for (let i = 1; i < curve.length; i++) {
    const prev = curve[i - 1];
    const curr = curve[i];
    if (
      (prev.expirationPnl <= 0 && curr.expirationPnl >= 0) ||
      (prev.expirationPnl >= 0 && curr.expirationPnl <= 0)
    ) {
      const denom = curr.expirationPnl - prev.expirationPnl;
      if (Math.abs(denom) > 1e-6) {
        const t = -prev.expirationPnl / denom;
        const be = Number((prev.price + t * (curr.price - prev.price)).toFixed(2));
        if (!breakevens.some((b) => Math.abs(b - be) < 0.25)) {
          breakevens.push(be);
        }
      }
    }
  }

  // Current portfolio Greeks scaled to USD contract exposure (x100 per contract)
  let delta = 0;
  let gamma = 0;
  let thetaPerDay = 0;
  let vegaPerPct = 0;
  let rhoPerPct = 0;

  for (const leg of legs) {
    const sign = leg.side === 'long' ? 1 : -1;
    const mult = sign * leg.quantity * 100;
    if (leg.instrument === 'stock') {
      delta += mult;
    } else {
      const remDte = Math.max(0, leg.dte - daysForward);
      const bs = calculateBlackScholes({
        type: leg.instrument,
        spot: spotPrice,
        strike: leg.strike,
        timeYears: remDte / 365,
        rate,
        volatility: Math.max(0.01, leg.iv + ivShift),
      });
      delta += bs.delta * mult;
      gamma += bs.gamma * mult;
      thetaPerDay += bs.thetaPerDay * mult;
      vegaPerPct += bs.vegaPerPct * mult;
      rhoPerPct += bs.rhoPerPct * mult;
    }
  }

  return {
    curve,
    netCostUsd: Number(netCostUsd.toFixed(2)),
    maxProfitUsd,
    maxLossUsd,
    riskRewardRatio,
    breakevens,
    greeks: {
      delta: Number(delta.toFixed(2)),
      gamma: Number(gamma.toFixed(3)),
      thetaPerDay: Number(thetaPerDay.toFixed(2)),
      vegaPerPct: Number(vegaPerPct.toFixed(2)),
      rhoPerPct: Number(rhoPerPct.toFixed(2)),
    },
  };
}
