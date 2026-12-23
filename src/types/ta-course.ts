export type TaTaskType =
  | 'zone'
  | 'line'
  | 'point'
  | 'choice'
  | 'candle'
  | 'fib'
  | 'number'
  | 'replay';

export interface OhlcCandle {
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
  label?: string;
}

export interface TaLineSeries {
  name: string;
  color: string;
  values: (number | null)[];
  dashed?: boolean;
}

export interface TaChartConfig {
  title: string;
  timeframe: string;
  candles: OhlcCandle[];
  /** Hidden continuation candles revealed after answering (for replay tasks) */
  revealCandles?: OhlcCandle[];
  /** Optional indicator overlays (SMA, EMA, etc.) */
  overlays?: TaLineSeries[];
  /** Optional lower oscillator panel (e.g. RSI) */
  oscillator?: {
    name: string;
    values: (number | null)[];
    overbought?: number;
    oversold?: number;
  };
  /** Index where the user should focus (used in example/preview only) */
  highlightIndex?: number;
}

export interface TaZoneAnswer {
  minPrice: number;
  maxPrice: number;
  tolerancePct?: number;
}

export interface TaLineAnswer {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  priceTolerancePct?: number;
  indexTolerance?: number;
}

export interface TaPointAnswer {
  /** Allowed mode: single candle index, price level, or trade plan (entry/stop/target) */
  mode: 'candle' | 'price' | 'trade';
  candleIndex?: number;
  candleTolerance?: number;
  price?: number;
  priceTolerancePct?: number;
  /** For trade setup tasks (Module 7 & 8) */
  entry?: number;
  stop?: number;
  target?: number;
  allowSkip?: boolean;
  /** If true, the correct decision is "skip" */
  shouldSkip?: boolean;
}

export interface TaChoiceAnswer {
  options: { id: string; label: string }[];
  correctId: string;
}

export interface TaCandleAnswer {
  open: number;
  high: number;
  low: number;
  close: number;
  tolerance?: number;
}

export interface TaFibAnswer {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  priceTolerancePct?: number;
}

export interface TaNumberAnswer {
  value: number;
  tolerance: number;
  unit?: string;
  /** If true, user can enter ratio like "1:3" which parses to 3 */
  isRatio?: boolean;
}

export interface TaReplayAnswer {
  options: { id: string; label: string }[];
  correctId: string;
}

export interface TaTask {
  id: string;
  type: TaTaskType;
  title: string;
  /** One clear instruction: what to do and with which tool */
  instruction: string;
  /** Short explanation shown after checking */
  explanation: string;
  chart?: TaChartConfig;
  answer:
    | TaZoneAnswer
    | TaLineAnswer
    | TaPointAnswer
    | TaChoiceAnswer
    | TaCandleAnswer
    | TaFibAnswer
    | TaNumberAnswer
    | TaReplayAnswer;
  /** Optional hint (omitted in Module 8 final trainer) */
  hint?: string;
}

export interface TaModule {
  id: string;
  order: number;
  slug: string;
  title: string;
  summary: string;
  estimatedMinutes: number;
  theory: string[];
  exampleNote: string;
  exampleChart?: TaChartConfig;
  passScorePct: number;
  hideHints?: boolean;
  tasks: TaTask[];
}

export interface TaCourseData {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  isFree: true;
  updatedAt: string;
  modules: TaModule[];
}

export const TA_TASK_TYPE_LABELS: Record<TaTaskType, string> = {
  zone: 'Зона цены',
  line: 'Линия (2 точки)',
  point: 'Точка / Свеча',
  choice: 'Выбор ответа',
  candle: 'Сборка свечи',
  fib: 'Сетка Фибоначчи',
  number: 'Числовой расчёт',
  replay: 'Решение + Replay',
};
