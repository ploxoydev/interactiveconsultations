/**
 * Transparent 5-Year Discounted Cash Flow (DCF) Valuation Model.
 * Uses standard Gordon Growth terminal value:
 *   EV = sum_{t=1..5}(FCF_t / (1 + WACC)^t) + [FCF_5 * (1 + g_term) / (WACC - g_term)] / (1 + WACC)^5
 *   Equity Value = EV - Net Debt
 */

export interface DcfInputs {
  baseFcfB: number;
  growth5yPct: number;
  waccPct: number;
  terminalGrowthPct: number;
  netDebtB: number;
  marketCapB: number;
  currentPrice: number;
}

export interface DcfYearRow {
  year: number;
  projectedFcfB: number;
  presentValueB: number;
}

export interface DcfResult {
  valid: boolean;
  error?: string;
  projectedYears: DcfYearRow[];
  sumPvFcfB: number;
  terminalValueB: number;
  pvTerminalValueB: number;
  enterpriseValueB: number;
  equityValueB: number;
  impliedPrice: number | null;
  upsidePct: number | null;
  sensitivity: {
    waccSteps: number[];
    growthSteps: number[];
    rows: Array<Array<{ waccPct: number; growthPct: number; impliedPrice: number | null; upsidePct: number | null }>>;
  };
}

export function calculateDcf(inputs: DcfInputs): DcfResult {
  const { baseFcfB, growth5yPct, waccPct, terminalGrowthPct, netDebtB, marketCapB, currentPrice } = inputs;
  const wacc = waccPct / 100;
  const g5 = growth5yPct / 100;
  const gTerm = terminalGrowthPct / 100;

  if (wacc <= gTerm + 0.005) {
    return {
      valid: false,
      error: 'Ставка дисконтирования (WACC) должна превышать терминальный рост минимум на 0.5%.',
      projectedYears: [],
      sumPvFcfB: 0,
      terminalValueB: 0,
      pvTerminalValueB: 0,
      enterpriseValueB: 0,
      equityValueB: 0,
      impliedPrice: null,
      upsidePct: null,
      sensitivity: { waccSteps: [], growthSteps: [], rows: [] },
    };
  }

  const projectedYears: DcfYearRow[] = [];
  let sumPvFcfB = 0;
  let lastFcf = baseFcfB;

  for (let year = 1; year <= 5; year++) {
    lastFcf = lastFcf * (1 + g5);
    const pv = lastFcf / Math.pow(1 + wacc, year);
    sumPvFcfB += pv;
    projectedYears.push({
      year,
      projectedFcfB: Math.round(lastFcf * 100) / 100,
      presentValueB: Math.round(pv * 100) / 100,
    });
  }

  const terminalValueB = (lastFcf * (1 + gTerm)) / (wacc - gTerm);
  const pvTerminalValueB = terminalValueB / Math.pow(1 + wacc, 5);
  const enterpriseValueB = sumPvFcfB + pvTerminalValueB;
  const equityValueB = enterpriseValueB - netDebtB;

  const canPrice = marketCapB > 0 && currentPrice > 0;
  const impliedPrice = canPrice
    ? Math.max(0, Math.round(((equityValueB / marketCapB) * currentPrice) * 100) / 100)
    : null;
  const upsidePct =
    impliedPrice !== null && currentPrice > 0
      ? Math.round((((impliedPrice - currentPrice) / currentPrice) * 100) * 10) / 10
      : null;

  const waccSteps = [-2, -1, 0, 1, 2].map((d) => Math.max(2, waccPct + d));
  const growthSteps = [-4, -2, 0, 2, 4].map((d) => growth5yPct + d);

  const rows = waccSteps.map((wStep) =>
    growthSteps.map((gStep) => {
      const w = wStep / 100;
      const g = gStep / 100;
      if (w <= gTerm + 0.005 || !canPrice) {
        return { waccPct: wStep, growthPct: gStep, impliedPrice: null, upsidePct: null };
      }
      let sumPv = 0;
      let f = baseFcfB;
      for (let t = 1; t <= 5; t++) {
        f = f * (1 + g);
        sumPv += f / Math.pow(1 + w, t);
      }
      const tv = (f * (1 + gTerm)) / (w - gTerm);
      const pvTv = tv / Math.pow(1 + w, 5);
      const eq = sumPv + pvTv - netDebtB;
      const ip = Math.max(0, Math.round(((eq / marketCapB) * currentPrice) * 100) / 100);
      const up = Math.round((((ip - currentPrice) / currentPrice) * 100) * 10) / 10;
      return { waccPct: wStep, growthPct: gStep, impliedPrice: ip, upsidePct: up };
    })
  );

  return {
    valid: true,
    projectedYears,
    sumPvFcfB: Math.round(sumPvFcfB * 100) / 100,
    terminalValueB: Math.round(terminalValueB * 100) / 100,
    pvTerminalValueB: Math.round(pvTerminalValueB * 100) / 100,
    enterpriseValueB: Math.round(enterpriseValueB * 100) / 100,
    equityValueB: Math.round(equityValueB * 100) / 100,
    impliedPrice,
    upsidePct,
    sensitivity: { waccSteps, growthSteps, rows },
  };
}
