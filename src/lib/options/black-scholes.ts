/**
 * Black-Scholes European Option Pricing & Greeks Engine.
 *
 * Conventions & Units:
 * - spot (S): Underlying price in currency units (e.g. USD)
 * - strike (K): Option strike price in same currency units
 * - timeYears (T): Time to expiration in years (DTE / 365)
 * - rate (r): Annualized continuously compounded risk-free rate (decimal, e.g. 0.045 = 4.5%)
 * - volatility (sigma): Annualized implied volatility (decimal, e.g. 0.25 = 25%)
 * - dividendYield (q): Continuous dividend yield (decimal, default 0)
 * - Theta: reported per calendar day (annual Theta / 365)
 * - Vega: reported per +1% (+0.01) change in implied volatility
 * - Rho: reported per +1% (+0.01) change in risk-free interest rate
 *
 * Model limitation:
 * Black-Scholes is formulated for European-style options (exercise only at expiration)
 * with constant volatility and log-normal returns. US equity options are typically
 * American-style and may be exercised early around ex-dividend dates or deep ITM puts.
 */

export type OptionKind = 'call' | 'put';

export interface BlackScholesInput {
  type: OptionKind;
  spot: number;
  strike: number;
  timeYears: number;
  rate: number;
  volatility: number;
  dividendYield?: number;
}

export interface BlackScholesOutput {
  price: number;
  intrinsicValue: number;
  extrinsicValue: number;
  delta: number;
  gamma: number;
  thetaPerDay: number;
  vegaPerPct: number;
  rhoPerPct: number;
  d1: number | null;
  d2: number | null;
  isExpired: boolean;
}

const SQRT_2PI = Math.sqrt(2 * Math.PI);

/** Standard normal probability density function */
export function normalPdf(x: number): number {
  return Math.exp(-0.5 * x * x) / SQRT_2PI;
}

/**
 * Standard normal cumulative distribution function (Abramowitz & Stegun 26.2.17).
 * Maximum absolute error < 7.5e-8 across R.
 */
export function normalCdf(x: number): number {
  if (x === 0) return 0.5;
  const sign = x < 0 ? -1 : 1;
  const absX = Math.abs(x);
  const t = 1 / (1 + 0.2316419 * absX);
  const b1 = 0.31938153;
  const b2 = -0.356563782;
  const b3 = 1.781477937;
  const b4 = -1.821255978;
  const b5 = 1.330274429;
  const poly = t * (b1 + t * (b2 + t * (b3 + t * (b4 + t * b5))));
  const approx = 1 - normalPdf(absX) * poly;
  return sign === 1 ? approx : 1 - approx;
}

export function calculateBlackScholes(input: BlackScholesInput): BlackScholesOutput {
  const {
    type,
    spot,
    strike,
    timeYears,
    rate,
    volatility,
    dividendYield = 0,
  } = input;

  const S = Math.max(0.0001, spot);
  const K = Math.max(0.0001, strike);
  const intrinsicValue = type === 'call' ? Math.max(0, S - K) : Math.max(0, K - S);

  if (timeYears <= 0 || volatility <= 0) {
    const itm = type === 'call' ? S > K : K > S;
    return {
      price: intrinsicValue,
      intrinsicValue,
      extrinsicValue: 0,
      delta: type === 'call' ? (itm ? 1 : 0) : itm ? -1 : 0,
      gamma: 0,
      thetaPerDay: 0,
      vegaPerPct: 0,
      rhoPerPct: 0,
      d1: null,
      d2: null,
      isExpired: timeYears <= 0,
    };
  }

  const sqrtT = Math.sqrt(timeYears);
  const sigSqrtT = volatility * sqrtT;
  const d1 = (Math.log(S / K) + (rate - dividendYield + 0.5 * volatility * volatility) * timeYears) / sigSqrtT;
  const d2 = d1 - sigSqrtT;

  const discQ = Math.exp(-dividendYield * timeYears);
  const discR = Math.exp(-rate * timeYears);
  const pdfD1 = normalPdf(d1);

  const nd1 = normalCdf(d1);
  const nd2 = normalCdf(d2);
  const nNegD1 = normalCdf(-d1);
  const nNegD2 = normalCdf(-d2);

  let price: number;
  let delta: number;
  let thetaAnnual: number;
  let rhoAnnual: number;

  if (type === 'call') {
    price = S * discQ * nd1 - K * discR * nd2;
    delta = discQ * nd1;
    thetaAnnual =
      -(S * discQ * pdfD1 * volatility) / (2 * sqrtT) -
      rate * K * discR * nd2 +
      dividendYield * S * discQ * nd1;
    rhoAnnual = K * timeYears * discR * nd2;
  } else {
    price = K * discR * nNegD2 - S * discQ * nNegD1;
    delta = discQ * (nd1 - 1);
    thetaAnnual =
      -(S * discQ * pdfD1 * volatility) / (2 * sqrtT) +
      rate * K * discR * nNegD2 -
      dividendYield * S * discQ * nNegD1;
    rhoAnnual = -K * timeYears * discR * nNegD2;
  }

  const gamma = (discQ * pdfD1) / (S * sigSqrtT);
  const vegaAnnual = S * discQ * pdfD1 * sqrtT;
  const safePrice = Math.max(0, price);

  return {
    price: safePrice,
    intrinsicValue,
    extrinsicValue: Math.max(0, safePrice - intrinsicValue),
    delta,
    gamma,
    thetaPerDay: thetaAnnual / 365,
    vegaPerPct: vegaAnnual / 100,
    rhoPerPct: rhoAnnual / 100,
    d1,
    d2,
    isExpired: false,
  };
}

export function singleOptionBreakeven(type: OptionKind, strike: number, premium: number): number {
  return type === 'call' ? strike + premium : Math.max(0, strike - premium);
}
