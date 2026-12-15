export interface DecisionCase {
  id: string;
  title: string;
  category: string;
  situation: string;
  keyDataPoints: string[];
  factorsToIdentify: string[];
  options: {
    id: string;
    label: string;
    consequence: string;
    quality: 'optimal' | 'acceptable' | 'risky';
  }[];
  consultantNote: string;
}

export interface EarningsCase {
  id: string;
  company: string;
  quarter: string;
  revenueActualB: number;
  revenueEstB: number;
  epsActual: number;
  epsEst: number;
  guidanceChange: string;
  grossMarginPrevPct: number;
  grossMarginCurrPct: number;
  fcfB: number;
  capexChangePct: number;
  managementQuote: string;
  riskPrompt: string;
  checkpoints: { id: string; text: string; isRedFlag: boolean }[];
}

export interface RiskStressScenario {
  id: string;
  title: string;
  description: string;
  defaultPortfolioUsd: number;
  defaultRiskPct: number;
  defaultLeverage: number;
  shockPct: number; // e.g. -30 means -30% underlying drop
  recommendedMaxRiskPct: number;
}

export const DECISION_CASES: DecisionCase[] = [
  {
    id: 'dec-capex-drawdown',
    title: 'Крупный CapEx и падение акции на -24% после отчёта',
    category: 'Фундаментал / Отчётность',
    situation:
      'Крупная технологическая компания отчиталась лучше консенсуса по выручке (+18% YoY), но снизила прогноз FCF на год из-за удвоения капитальных затрат (AI-инфраструктура). Рынок уронил акцию на -24% за два дня.',
    keyDataPoints: [
      'Выручка +18% YoY, Operating Margin стабильна 32%',
      'Долг Debt/EBITDA = 0.6x (высокий запас кэша)',
      'CapEx вырос в 2x на постройку дата-центров с окупаемостью 2–3 года',
    ],
    factorsToIdentify: [
      'Оценить, падает ли спрос или это добровольный инвестиционный цикл',
      'Проверить баланс и способность финансировать CapEx без нового дорогого долга',
      'Пересчитать форвардный ROIC на новые инвестиции в DCF',
    ],
    options: [
      {
        id: 'opt-analyze',
        label: 'Пересчитать DCF с новым CapEx, проверить ROIC и докупать траншами только при подтверждении спроса',
        consequence: 'Дисциплинированный подход: вы не ловите падающий нож вслепую и не продаёте в панике на временном сжатии FCF.',
        quality: 'optimal',
      },
      {
        id: 'opt-all-in',
        label: 'Немедленно вложить весь свободный кэш на плечо (2x), пока акция «дешёвая»',
        consequence: 'Рынок может переценивать мультипликатор несколько кварталов подряд, а плечо при -15% просадке создаст риск margin call.',
        quality: 'risky',
      },
      {
        id: 'opt-panic-sell',
        label: 'Продать всю позицию в минус, потому что цена упала на -24%',
        consequence: 'Решение принято по движению цены, а не по изменению фундаментального тезиса.',
        quality: 'risky',
      },
    ],
    consultantNote:
      'Критично отличать вынужденный CapEx для выживания от инвестиций в расширение при растущем спросе и низком долге.',
  },
  {
    id: 'dec-etf-overlap',
    title: 'Скрытая концентрация через несколько ETF и акций',
    category: 'Портфель / Риск',
    situation:
      'У клиента 40% портфеля в QQQ, 35% в SPY и 25% в отдельных акциях NVDA, AAPL и MSFT. Клиент считает портфель диверсифицированным («три разных актива»).',
    keyDataPoints: [
      'Топ-7 компаний США занимают ~32% веса SPY и >45% веса QQQ',
      'Фактическая доля IT/AI сектора превышает 62% всего капитала',
      'Защита (облигации/кэш/золото) = 0%',
    ],
    factorsToIdentify: [
      'Посчитать сквозную (look-through) долю каждого эмитента и сектора',
      'Оценить просадку при коррекции полупроводников на -30%',
      'Добавить некоррелированные классы активов',
    ],
    options: [
      {
        id: 'opt-rebalance',
        label: 'Провести сквозной аудит весов (look-through) и добавить защитный буфер (TLT / GLD / короткие бонды)',
        consequence: 'Снижает корреляцию портфеля и защищает капитал при ротации из техсектора.',
        quality: 'optimal',
      },
      {
        id: 'opt-keep',
        label: 'Оставить как есть: QQQ исторически всегда отрастал',
        consequence: 'При повторении цикла 2022 года (-33% по Nasdaq) просадка портфеля превысит -35% без буфера ликвидности.',
        quality: 'risky',
      },
    ],
    consultantNote:
      'Наличие разных тикеров ETF не гарантирует диверсификацию — всегда проверяйте пересечение топ-10 холдингов.',
  },
  {
    id: 'dec-thesis-broken',
    title: 'Инвалидация инвестиционного тезиса',
    category: 'Риск-менеджмент',
    situation:
      'Вы покупали компанию ради высокой валовой маржи (55%) и нулевого долга. Через год вышло три отчёта подряд со сжатием маржи до 41% и ростом Debt/EBITDA до 3.7x из-за M&A-сделки.',
    keyDataPoints: [
      'Gross Margin упала с 55% до 41% (потеря ценовой силы)',
      'Чистый долг резко вырос, покрытие процентов ухудшается',
      'Позиция сейчас в убытке -18% от цены входа',
    ],
    factorsToIdentify: [
      'Признать слом исходной гипотезы покупки',
      'Игнорировать психологическую привязку к цене безубытка',
      'Перераспределить капитал в более качественный бизнес',
    ],
    options: [
      {
        id: 'opt-exit',
        label: 'Зафиксировать ошибку и выйти из позиции, так как исходный тезис сломан',
        consequence: 'Сохраняет оставшийся капитал от дальнейшей деградации бизнеса и освобождает средства для лучших идей.',
        quality: 'optimal',
      },
      {
        id: 'opt-wait-even',
        label: 'Усреднять и ждать возврата к цене входа «в ноль» любой ценой',
        consequence: 'Классическая ловушка невозвратных издержек (Sunk Cost Fallacy).',
        quality: 'risky',
      },
    ],
    consultantNote:
      'Если причины покупки исчезли, цена входа больше не имеет значения — капитал нужно оценивать по текущей альтернативной доходности.',
  },
];

export const EARNINGS_CASES: EarningsCase[] = [
  {
    id: 'earn-ai-beat-lower-guide',
    company: 'CloudCore Systems (Учебный кейс)',
    quarter: 'Q3 FY2025',
    revenueActualB: 14.8,
    revenueEstB: 14.3,
    epsActual: 1.92,
    epsEst: 1.78,
    guidanceChange: 'Снижен прогноз выручки Q4 на -4% относительно консенсуса',
    grossMarginPrevPct: 71.5,
    grossMarginCurrPct: 68.0,
    fcfB: 2.1,
    capexChangePct: 65,
    managementQuote:
      '«Спрос корпоративных клиентов остаётся устойчивым, но цикл согласования контрактов удлинился на 1–2 квартала при одновременном росте стоимости облачных кластеров».',
    riskPrompt:
      'Почему при одновременном побитии EPS и Выручки (Beat) рынок часто распродаёт акцию после звонка с менеджментом?',
    checkpoints: [
      { id: 'cp-rev', text: 'Выручка выше ожиданий (+3.5% surprise)', isRedFlag: false },
      { id: 'cp-guide', text: 'Понижен форвардный гайденс на следующий квартал', isRedFlag: true },
      { id: 'cp-gm', text: 'Сжатие валовой маржи на -350 bps (с 71.5% до 68.0%)', isRedFlag: true },
      { id: 'cp-cycle', text: 'Менеджмент подтвердил удлинение цикла сделок', isRedFlag: true },
    ],
  },
  {
    id: 'earn-retail-quality',
    company: 'Apex Consumer Staples (Учебный кейс)',
    quarter: 'Q4 FY2025',
    revenueActualB: 28.4,
    revenueEstB: 28.2,
    epsActual: 2.15,
    epsEst: 2.1,
    guidanceChange: 'Повышен прогноз маржи и программы обратного выкупа на $4B',
    grossMarginPrevPct: 43.2,
    grossMarginCurrPct: 45.1,
    fcfB: 5.4,
    capexChangePct: 4,
    managementQuote:
      '«Оптимизация цепочек поставок позволила расширить валовую маржу на 190 б.п. без потери объёма продаж в натуральном выражении».',
    riskPrompt:
      'Оцените качество денежного потока и устойчивость маржи при умеренном росте выручки (+0.7%).',
    checkpoints: [
      { id: 'cp-gm-up', text: 'Расширение валовой маржи (+190 bps) за счёт эффективности', isRedFlag: false },
      { id: 'cp-fcf', text: 'Стабильный FCF ($5.4B) при сдержанном росте CapEx (+4%)', isRedFlag: false },
      { id: 'cp-vol', text: 'Топ-лайн вырос всего на 0.7% — нужен контроль стагнации выручки', isRedFlag: true },
    ],
  },
];

export const RISK_CHALLENGES: RiskStressScenario[] = [
  {
    id: 'risk-concentration',
    title: 'Стресс-тест 1: Концентрация в одной позиции',
    description: 'Смоделируйте падение одного крупного актива на -40% при разной доле в портфеле.',
    defaultPortfolioUsd: 50000,
    defaultRiskPct: 45,
    defaultLeverage: 1,
    shockPct: -40,
    recommendedMaxRiskPct: 15,
  },
  {
    id: 'risk-leverage',
    title: 'Стресс-тест 2: Эффект маржинального плеча при просадке -30%',
    description: 'Проверьте, как 2x–3x плечо превращает умеренную рыночную коррекцию в критический убыток капитала.',
    defaultPortfolioUsd: 25000,
    defaultRiskPct: 100,
    defaultLeverage: 2.5,
    shockPct: -30,
    recommendedMaxRiskPct: 100,
  },
  {
    id: 'risk-0dte',
    title: 'Стресс-тест 3: Риск на одну сделку в 0–1 DTE опционах',
    description: 'Сценарий полного обесценения краткосрочного опциона (-100% премии) при завышенном сайзинге.',
    defaultPortfolioUsd: 20000,
    defaultRiskPct: 20,
    defaultLeverage: 1,
    shockPct: -100,
    recommendedMaxRiskPct: 3,
  },
];

export interface StressTestOutcome {
  positionExposureUsd: number;
  estimatedLossUsd: number;
  endingPortfolioUsd: number;
  portfolioDrawdownPct: number;
  requiredRecoveryGainPct: number | null;
  marginCallRisk: boolean;
}

export function simulateStressTest(params: {
  portfolioUsd: number;
  positionPct: number;
  leverage: number;
  shockPct: number; // negative, e.g. -30
}): StressTestOutcome {
  const safePort = Math.max(100, params.portfolioUsd);
  const weight = Math.max(0, Math.min(100, params.positionPct)) / 100;
  const lev = Math.max(1, Math.min(5, params.leverage));
  const shock = Math.min(0, params.shockPct) / 100;

  const positionExposureUsd = safePort * weight * lev;
  const rawLoss = Math.abs(positionExposureUsd * shock);
  const cappedLoss = Math.min(safePort, rawLoss);
  const endingPortfolioUsd = Math.max(0, safePort - cappedLoss);
  const portfolioDrawdownPct = -(cappedLoss / safePort) * 100;
  const requiredRecoveryGainPct =
    endingPortfolioUsd > 0 ? ((safePort / endingPortfolioUsd) - 1) * 100 : null;

  return {
    positionExposureUsd: Math.round(positionExposureUsd),
    estimatedLossUsd: Math.round(cappedLoss),
    endingPortfolioUsd: Math.round(endingPortfolioUsd),
    portfolioDrawdownPct: Number(portfolioDrawdownPct.toFixed(1)),
    requiredRecoveryGainPct:
      requiredRecoveryGainPct !== null ? Number(requiredRecoveryGainPct.toFixed(1)) : null,
    marginCallRisk: lev > 1 && Math.abs(portfolioDrawdownPct) >= 50,
  };
}
