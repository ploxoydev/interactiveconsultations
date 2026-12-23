import type { OhlcCandle, TaCourseData } from '@/types/ta-course';

function makeTrendCandles(
  start: number,
  deltas: number[],
  wickSpread = 0.6,
  baseVol = 1000
): OhlcCandle[] {
  const result: OhlcCandle[] = [];
  let prev = start;
  deltas.forEach((d, i) => {
    const open = Number(prev.toFixed(2));
    const close = Number((prev + d).toFixed(2));
    const hi = Math.max(open, close) + wickSpread * (0.4 + ((i * 7) % 10) / 10);
    const lo = Math.min(open, close) - wickSpread * (0.4 + ((i * 5) % 10) / 10);
    result.push({
      open,
      high: Number(hi.toFixed(2)),
      low: Number(lo.toFixed(2)),
      close,
      volume: Math.round(baseVol * (0.7 + Math.abs(d) * 0.45 + ((i * 3) % 5) * 0.12)),
    });
    prev = close;
  });
  return result;
}

function sma(candles: OhlcCandle[], period: number): (number | null)[] {
  return candles.map((_, idx) => {
    if (idx < period - 1) return null;
    let sum = 0;
    for (let i = idx - period + 1; i <= idx; i++) sum += candles[i].close;
    return Number((sum / period).toFixed(2));
  });
}

function ema(candles: OhlcCandle[], period: number): (number | null)[] {
  const k = 2 / (period + 1);
  const out: (number | null)[] = [];
  let prev: number | null = null;
  for (let i = 0; i < candles.length; i++) {
    const c = candles[i].close;
    if (i < period - 1) {
      out.push(null);
      continue;
    }
    if (prev === null) {
      let sum = 0;
      for (let j = i - period + 1; j <= i; j++) sum += candles[j].close;
      prev = sum / period;
    } else {
      prev = c * k + prev * (1 - k);
    }
    out.push(Number(prev.toFixed(2)));
  }
  return out;
}

// === Shared sample charts ===
const hammerCandles: OhlcCandle[] = [
  ...makeTrendCandles(112, [-1.4, -1.2, -0.9, -1.6, -1.1, -1.3, -0.8, -1.2], 0.5),
  // index 8: classic Hammer at bottom (~102.5)
  { open: 102.7, high: 103.1, low: 98.4, close: 102.9, volume: 2400 },
  { open: 103.0, high: 105.2, low: 102.8, close: 104.9, volume: 1850 },
  { open: 104.9, high: 106.8, low: 104.5, close: 106.4, volume: 1600 },
  { open: 106.4, high: 108.1, low: 106.0, close: 107.8, volume: 1550 },
];

const uptrendCandles = makeTrendCandles(
  98,
  [1.8, 1.2, -0.9, -0.7, 2.1, 1.6, 1.1, -1.1, -0.6, 2.3, 1.5, 1.4, -0.8, 1.9, 1.7],
  0.55
);

const downtrendCandles = makeTrendCandles(
  124,
  [-1.9, -1.1, 0.8, 0.6, -2.2, -1.5, -1.2, 0.9, 0.7, -2.1, -1.6, -1.3, 0.8, -1.8, -1.4],
  0.55
);

const supportCandles: OhlcCandle[] = [
  { open: 108, high: 109, low: 105.5, close: 106 },
  { open: 106, high: 106.4, low: 100.3, close: 101.2 },
  { open: 101.2, high: 104.5, low: 100.1, close: 104.0 },
  { open: 104.0, high: 107.5, low: 103.7, close: 107.1 },
  { open: 107.1, high: 108.2, low: 105.0, close: 105.4 },
  { open: 105.4, high: 105.7, low: 100.2, close: 101.0 },
  { open: 101.0, high: 104.2, low: 100.0, close: 103.8 },
  { open: 103.8, high: 106.9, low: 103.5, close: 106.5 },
  { open: 106.5, high: 107.0, low: 103.0, close: 103.5 },
  { open: 103.5, high: 103.9, low: 100.2, close: 101.4 },
  { open: 101.4, high: 105.6, low: 101.1, close: 105.2 },
  { open: 105.2, high: 108.4, low: 104.9, close: 108.0 },
];

const roleReversalCandles: OhlcCandle[] = [
  { open: 95, high: 98.5, low: 94.5, close: 98.0 },
  { open: 98.0, high: 100.2, low: 96.2, close: 96.5 },
  { open: 96.5, high: 99.0, low: 95.8, close: 98.6 },
  { open: 98.6, high: 100.1, low: 97.1, close: 97.4 },
  { open: 97.4, high: 99.5, low: 96.5, close: 99.1 },
  { open: 99.1, high: 102.6, low: 98.9, close: 102.2 },
  { open: 102.2, high: 105.2, low: 101.9, close: 104.8 },
  { open: 104.8, high: 105.1, low: 100.4, close: 101.0 },
  { open: 101.0, high: 103.8, low: 99.9, close: 103.4 },
  { open: 103.4, high: 106.5, low: 103.0, close: 106.1 },
  { open: 106.1, high: 108.3, low: 105.6, close: 107.9 },
];

const rangeOpeningCandles: OhlcCandle[] = [
  { open: 200.0, high: 203.2, low: 198.4, close: 202.5, volume: 3200 },
  { open: 202.5, high: 203.6, low: 199.1, close: 200.2, volume: 2800 },
  { open: 200.2, high: 202.8, low: 198.6, close: 201.9, volume: 2500 },
  { open: 201.9, high: 203.4, low: 200.5, close: 202.1, volume: 1900 },
  { open: 202.1, high: 202.7, low: 199.5, close: 200.1, volume: 1600 },
  { open: 200.1, high: 203.0, low: 199.8, close: 202.6, volume: 1700 },
  { open: 202.6, high: 205.5, low: 202.3, close: 205.1, volume: 3900 },
  { open: 205.1, high: 207.2, low: 204.6, close: 206.8, volume: 3100 },
  { open: 206.8, high: 208.1, low: 205.9, close: 207.7, volume: 2400 },
  { open: 207.7, high: 209.0, low: 207.1, close: 208.4, volume: 2100 },
];

const bullTrapCandles: OhlcCandle[] = [
  { open: 100, high: 102.0, low: 99.5, close: 101.6, volume: 1100 },
  { open: 101.6, high: 104.0, low: 101.2, close: 103.5, volume: 1200 },
  { open: 103.5, high: 105.0, low: 102.8, close: 103.1, volume: 1300 },
  { open: 103.1, high: 104.6, low: 101.8, close: 102.2, volume: 1050 },
  { open: 102.2, high: 105.0, low: 102.0, close: 104.5, volume: 1400 },
  // index 5: fakeout / bull trap candle
  { open: 104.5, high: 107.4, low: 103.8, close: 104.0, volume: 2900 },
  { open: 104.0, high: 104.3, low: 100.8, close: 101.1, volume: 2600 },
  { open: 101.1, high: 101.5, low: 98.5, close: 98.9, volume: 2300 },
  { open: 98.9, high: 99.8, low: 97.2, close: 97.6, volume: 2000 },
];

const headShouldersCandles: OhlcCandle[] = [
  { open: 96, high: 99, low: 95.5, close: 98.5 },
  { open: 98.5, high: 104.2, low: 98.0, close: 103.6 }, // Left Shoulder peak
  { open: 103.6, high: 103.9, low: 99.6, close: 100.0 }, // Neckline touch 1
  { open: 100.0, high: 106.5, low: 99.8, close: 106.0 },
  { open: 106.0, high: 110.2, low: 105.6, close: 109.5 }, // Head peak
  { open: 109.5, high: 109.7, low: 103.2, close: 103.6 },
  { open: 103.6, high: 103.9, low: 99.7, close: 100.2 }, // Neckline touch 2
  { open: 100.2, high: 104.3, low: 99.9, close: 103.8 }, // Right Shoulder peak
  { open: 103.8, high: 104.0, low: 99.5, close: 99.9 },
  { open: 99.9, high: 100.3, low: 96.4, close: 96.8 }, // Breakdown confirmation (index 9)
  { open: 96.8, high: 98.0, low: 94.5, close: 94.9 },
];

const maCompareCandles = makeTrendCandles(
  100,
  [0.5, 0.7, 0.4, 0.9, -0.3, 0.6, 0.8, 3.2, 2.9, 2.4, -1.5, -2.2, 1.8, 2.5, 1.6, 1.2],
  0.5
);

const rsiDivCandles: OhlcCandle[] = [
  { open: 100, high: 102.5, low: 99.5, close: 102.0 },
  { open: 102.0, high: 105.0, low: 101.6, close: 104.5 },
  { open: 104.5, high: 108.4, low: 104.2, close: 108.0 }, // High 1 (RSI 78)
  { open: 108.0, high: 108.2, low: 105.2, close: 105.6 },
  { open: 105.6, high: 107.2, low: 104.8, close: 106.8 },
  { open: 106.8, high: 109.4, low: 106.4, close: 109.0 },
  { open: 109.0, high: 111.5, low: 108.6, close: 111.0 }, // High 2 (higher high, RSI 62 - divergence!)
  { open: 111.0, high: 111.2, low: 107.5, close: 107.9 },
  { open: 107.9, high: 108.2, low: 104.2, close: 104.7 },
];
const rsiDivValues = [52, 61, 78, 60, 63, 66, 62, 48, 39];

const fibImpulseCandles: OhlcCandle[] = [
  { open: 104, high: 105, low: 102.2, close: 102.6 },
  { open: 102.6, high: 103.0, low: 100.0, close: 100.5 }, // Low = 100 (index 1)
  { open: 100.5, high: 104.5, low: 100.4, close: 104.1 },
  { open: 104.1, high: 109.2, low: 103.9, close: 108.8 },
  { open: 108.8, high: 114.6, low: 108.4, close: 114.0 },
  { open: 114.0, high: 120.0, low: 113.7, close: 119.3 }, // High = 120 (index 5)
  { open: 119.3, high: 119.5, low: 114.8, close: 115.2 },
  { open: 115.2, high: 115.5, low: 111.8, close: 112.4 }, // Retracement near 38.2% (112.36)
  { open: 112.4, high: 116.0, low: 112.2, close: 115.7 },
  { open: 115.7, high: 118.9, low: 115.4, close: 118.5 },
];

const riskTradeCandles: OhlcCandle[] = [
  { open: 49.0, high: 50.2, low: 48.6, close: 49.8 },
  { open: 49.8, high: 50.4, low: 48.0, close: 48.3 }, // swing low ~48
  { open: 48.3, high: 49.7, low: 48.1, close: 49.5 },
  { open: 49.5, high: 50.3, low: 49.2, close: 50.0 }, // entry = 50
  { open: 50.0, high: 52.1, low: 49.8, close: 51.8 },
  { open: 51.8, high: 54.0, low: 51.5, close: 53.6 },
  { open: 53.6, high: 56.2, low: 53.3, close: 56.0 }, // target = 56
];

// Helper for Module 8 (10 final trainer charts without hints)
const finalTrainerTasks = [
  {
    id: 'final-1',
    type: 'replay' as const,
    title: 'Кейс 1 / 10: Чистый тренд и откат к поддержке',
    instruction: 'Оцените структуру графика без подсказок и выберите действие с инструментом «Решение + Replay».',
    explanation: 'Восходящий тренд (HH/HL), цена вернулась к бывшему сопротивлению, ставшему поддержкой. Это качественный вход в лонг со стопом под минимум отката.',
    chart: {
      title: 'График #1 (1H)',
      timeframe: '1H',
      candles: [
        ...makeTrendCandles(100, [1.5, 1.8, -0.8, 1.9, 1.6, -1.5, -1.1, 0.9], 0.45),
      ],
      revealCandles: makeTrendCandles(104.3, [1.7, 2.0, 1.5, 2.2], 0.45),
    },
    answer: {
      options: [
        { id: 'long', label: 'Лонг (по тренду от уровня)' },
        { id: 'short', label: 'Шорт (против тренда)' },
        { id: 'skip', label: 'Пропускаю (нет сетапа)' },
      ],
      correctId: 'long',
    },
  },
  {
    id: 'final-2',
    type: 'replay' as const,
    title: 'Кейс 2 / 10: Середина боковика',
    instruction: 'Оцените позицию цены внутри диапазона и выберите верное решение.',
    explanation: 'Цена находится ровно в середине шумного боковика без выраженного преимущества. Качественное решение профессионала — «Пропускаю».',
    chart: {
      title: 'График #2 (15m)',
      timeframe: '15m',
      candles: [
        { open: 100, high: 104, low: 96, close: 100.5 },
        { open: 100.5, high: 103.5, low: 97, close: 99.0 },
        { open: 99.0, high: 104.2, low: 98.2, close: 101.2 },
        { open: 101.2, high: 102.0, low: 96.5, close: 99.8 },
        { open: 99.8, high: 103.0, low: 97.8, close: 100.2 },
        { open: 100.2, high: 102.4, low: 98.0, close: 100.1 },
      ],
      revealCandles: [
        { open: 100.1, high: 101.8, low: 98.2, close: 99.4 },
        { open: 99.4, high: 102.5, low: 97.9, close: 101.0 },
        { open: 101.0, high: 103.1, low: 98.5, close: 99.7 },
      ],
    },
    answer: {
      options: [
        { id: 'long', label: 'Лонг' },
        { id: 'short', label: 'Шорт' },
        { id: 'skip', label: 'Пропускаю (нет сетапа)' },
      ],
      correctId: 'skip',
    },
  },
  {
    id: 'final-3',
    type: 'replay' as const,
    title: 'Кейс 3 / 10: Ложный пробой уровня на объёме',
    instruction: 'Проанализируйте пробой и реакцию свечи. Выберите действие.',
    explanation: 'Длинный верхний хвост над уровнем с возвратом закрытия внутрь диапазона и всплеском объёма — классическая ловушка для быков. Сигнал в шорт.',
    chart: {
      title: 'График #3 (1H)',
      timeframe: '1H',
      candles: bullTrapCandles.slice(0, 6),
      revealCandles: bullTrapCandles.slice(6),
    },
    answer: {
      options: [
        { id: 'long', label: 'Лонг (покупка пробоя)' },
        { id: 'short', label: 'Шорт (ловушка для быков)' },
        { id: 'skip', label: 'Пропускаю' },
      ],
      correctId: 'short',
    },
  },
  {
    id: 'final-4',
    type: 'replay' as const,
    title: 'Кейс 4 / 10: Молот у сильной поддержки',
    instruction: 'Оцените свечной паттерн внизу снижения и выберите решение.',
    explanation: 'После серии красных свечей сформировался классический молот с длинной нижней тенью у поддержки — перевес у покупателей (лонг).',
    chart: {
      title: 'График #4 (1D)',
      timeframe: '1D',
      candles: hammerCandles.slice(0, 9),
      revealCandles: hammerCandles.slice(9),
    },
    answer: {
      options: [
        { id: 'long', label: 'Лонг (разворот от поддержки)' },
        { id: 'short', label: 'Шорт (продолжение падения)' },
        { id: 'skip', label: 'Пропускаю' },
      ],
      correctId: 'long',
    },
  },
  {
    id: 'final-5',
    type: 'replay' as const,
    title: 'Кейс 5 / 10: Нисходящий тренд и откат к LH',
    instruction: 'Определите направление и выберите качественное решение.',
    explanation: 'Структура понижающихся максимумов и минимумов (LH/LL). Откат к зоне предыдущего минимума — точка для шорта по тренду.',
    chart: {
      title: 'График #5 (4H)',
      timeframe: '4H',
      candles: downtrendCandles.slice(0, 10),
      revealCandles: downtrendCandles.slice(10),
    },
    answer: {
      options: [
        { id: 'long', label: 'Лонг (ловить нож)' },
        { id: 'short', label: 'Шорт (по нисходящему тренду)' },
        { id: 'skip', label: 'Пропускаю' },
      ],
      correctId: 'short',
    },
  },
  {
    id: 'final-6',
    type: 'replay' as const,
    title: 'Кейс 6 / 10: Голова и плечи (пробой шеи)',
    instruction: 'Оцените завершённую фигуру и выберите верное решение.',
    explanation: 'Линия шеи пробита вниз закрытием свечи. Фигура «Голова и плечи» подтверждена — приоритет за шортом.',
    chart: {
      title: 'График #6 (1D)',
      timeframe: '1D',
      candles: headShouldersCandles.slice(0, 10),
      revealCandles: headShouldersCandles.slice(10),
    },
    answer: {
      options: [
        { id: 'long', label: 'Лонг' },
        { id: 'short', label: 'Шорт (пробой линии шеи)' },
        { id: 'skip', label: 'Пропускаю' },
      ],
      correctId: 'short',
    },
  },
  {
    id: 'final-7',
    type: 'replay' as const,
    title: 'Кейс 7 / 10: Низколиквидный распил (нет направления)',
    instruction: 'Посмотрите на череду свечей с длинными тенями в обе стороны. Ваше решение?',
    explanation: 'Обе стороны снимают стопы, нет уровня и нет тренда. Верное решение — «Пропускаю», чтобы сохранить капитал.',
    chart: {
      title: 'График #7 (5m)',
      timeframe: '5m',
      candles: [
        { open: 50.0, high: 52.0, low: 48.0, close: 50.1 },
        { open: 50.1, high: 52.3, low: 47.9, close: 49.8 },
        { open: 49.8, high: 51.9, low: 48.2, close: 50.2 },
        { open: 50.2, high: 52.4, low: 48.1, close: 49.9 },
        { open: 49.9, high: 52.1, low: 48.0, close: 50.0 },
      ],
      revealCandles: [
        { open: 50.0, high: 52.2, low: 47.8, close: 49.9 },
        { open: 49.9, high: 52.0, low: 48.1, close: 50.1 },
      ],
    },
    answer: {
      options: [
        { id: 'long', label: 'Лонг' },
        { id: 'short', label: 'Шорт' },
        { id: 'skip', label: 'Пропускаю (пила, нет сетапа)' },
      ],
      correctId: 'skip',
    },
  },
  {
    id: 'final-8',
    type: 'replay' as const,
    title: 'Кейс 8 / 10: Пробой диапазона первых 30 минут на объёме',
    instruction: 'Оцените пробой верхней границы утреннего диапазона.',
    explanation: 'Свеча уверенно закрылась выше диапазона с ростом объёма более чем в 2 раза — настоящий пробой, сигнал на лонг.',
    chart: {
      title: 'График #8 (5m)',
      timeframe: '5m',
      candles: rangeOpeningCandles.slice(0, 7),
      revealCandles: rangeOpeningCandles.slice(7),
    },
    answer: {
      options: [
        { id: 'long', label: 'Лонг (истинный пробой)' },
        { id: 'short', label: 'Шорт (ставка на возврат)' },
        { id: 'skip', label: 'Пропускаю' },
      ],
      correctId: 'long',
    },
  },
  {
    id: 'final-9',
    type: 'replay' as const,
    title: 'Кейс 9 / 10: Коррекция по Фибоначчи 38.2%',
    instruction: 'Оцените реакцию цены после импульсного роста и отката.',
    explanation: 'Импульс вверх, спокойный откат в зону 38.2%–50% и разворотная зелёная свеча — качественный сценарий продолжения роста.',
    chart: {
      title: 'График #9 (1H)',
      timeframe: '1H',
      candles: fibImpulseCandles.slice(0, 8),
      revealCandles: fibImpulseCandles.slice(8),
    },
    answer: {
      options: [
        { id: 'long', label: 'Лонг (продолжение импульса)' },
        { id: 'short', label: 'Шорт' },
        { id: 'skip', label: 'Пропускаю' },
      ],
      correctId: 'long',
    },
  },
  {
    id: 'final-10',
    type: 'replay' as const,
    title: 'Кейс 10 / 10: Медвежья дивергенция RSI на вершине',
    instruction: 'Цена обновила максимум, а RSI показал более низкий пик. Ваше решение?',
    explanation: 'Расхождение между новым максимумом цены и ослабевающим импульсом RSI предупреждает о развороте вниз — преимущество у шорта.',
    chart: {
      title: 'График #10 (1H)',
      timeframe: '1H',
      candles: rsiDivCandles.slice(0, 7),
      revealCandles: rsiDivCandles.slice(7),
      oscillator: {
        name: 'RSI (14)',
        values: rsiDivValues.slice(0, 7),
        overbought: 70,
        oversold: 30,
      },
    },
    answer: {
      options: [
        { id: 'long', label: 'Лонг (покупать хай)' },
        { id: 'short', label: 'Шорт (медвежья дивергенция)' },
        { id: 'skip', label: 'Пропускаю' },
      ],
      correctId: 'short',
    },
  },
];

export const DEFAULT_TA_COURSE: TaCourseData = {
  id: 'topic_ta_free',
  slug: 'tehanaliz',
  title: 'Практикум технического анализа',
  subtitle: 'Открытый бесплатный курс · 8 интерактивных модулей',
  description:
    'Короткая теория, наглядные графики и живые тренажёры: свечи, тренд, уровни, ложные пробои, фигуры, индикаторы, Фибоначчи и риск-менеджмент. Следующий модуль открывается после 70% верных ответов.',
  isFree: true,
  updatedAt: '2026-12-23T00:00:00.000Z',
  modules: [
    {
      id: 'ta-m1',
      order: 1,
      slug: 'svechi-i-grafik',
      title: 'Свечи и график',
      summary: 'Построение свечи, таймфреймы, молот, поглощение, доджи, утренняя и вечерняя звезда.',
      estimatedMinutes: 15,
      passScorePct: 70,
      theory: [
        'Японская свеча кодирует 4 цены за выбранный таймфрейм: Open (открытие), High (максимум), Low (минимум) и Close (закрытие).',
        'Зелёная свеча означает, что цена закрытия выше открытия (победили покупатели). Красная — ниже открытия (победили продавцы).',
        'Длинные тени показывают, что цена пыталась уйти далеко, но рынок отверг этот уровень: «молот» внизу снижения сигнализирует о возможном развороте вверх, а «доджи» — о нерешительности.',
        'Паттерны всегда читают в контексте места на графике: «поглощение» у сильного уровня работает гораздо лучше, чем в середине случайного движения.',
      ],
      exampleNote: 'Пример: после серии красных свечей на минимуме появляется молот с длинной нижней тенью — покупатели выкупили всё падение.',
      exampleChart: {
        title: 'Паттерн «Молот» на поддержке',
        timeframe: '1H',
        candles: hammerCandles,
        highlightIndex: 8,
      },
      tasks: [
        {
          id: 'm1-t1',
          type: 'candle',
          title: 'Сборка свечи по 4 ценам',
          instruction: 'Инструментом «Сборка свечи» выставите Open = 100, High = 106, Low = 96, Close = 104.',
          explanation: 'Бычья свеча (Close 104 > Open 100) с телом 4 пункта, верхней тенью до 106 и длинной нижней тенью до 96.',
          answer: { open: 100, high: 106, low: 96, close: 104, tolerance: 0.5 },
        },
        {
          id: 'm1-t2',
          type: 'point',
          title: 'Найдите «Молот» на графике',
          instruction: 'Инструментом «Точка / Свеча» нажмите на свечу-молот в нижней части снижения.',
          explanation: 'Свеча №9 (длинная нижняя тень и маленькое тело вверху) — классический молот, после которого начался разворот вверх.',
          chart: {
            title: 'Поиск разворотной свечи',
            timeframe: '1H',
            candles: hammerCandles,
          },
          answer: { mode: 'candle', candleIndex: 8, candleTolerance: 0 },
        },
        {
          id: 'm1-t3',
          type: 'choice',
          title: 'Что показывает паттерн в этом месте тренда?',
          instruction: 'Выберите один верный вариант ответа.',
          explanation: 'Молот после устойчивого снижения показывает, что продавцы выдохлись, а покупатели агрессивно выкупили просадку от минимума.',
          chart: {
            title: 'Контекст молота',
            timeframe: '1H',
            candles: hammerCandles.slice(0, 9),
          },
          answer: {
            options: [
              { id: 'a', label: 'Сильное давление покупателей и риск разворота вверх' },
              { id: 'b', label: 'Гарантированное ускорение падения вдвое' },
              { id: 'c', label: 'Закрытие биржи на технический перерыв' },
            ],
            correctId: 'a',
          },
        },
      ],
    },
    {
      id: 'ta-m2',
      order: 2,
      slug: 'trend',
      title: 'Тренд',
      summary: 'Восходящий, нисходящий, боковик, максимумы и минимумы, трендовые линии, старший и младший таймфрейм.',
      estimatedMinutes: 15,
      passScorePct: 70,
      theory: [
        'Восходящий тренд — это последовательность повышающихся максимумов (HH) и повышающихся минимумов (HL).',
        'Нисходящий тренд — это понижающиеся максимумы (LH) и понижающиеся минимумы (LL). В боковике цена движется между горизонтальными границами.',
        'Трендовую линию в восходящем тренде строят по двум (или более) повышающимся минимумам. Старший таймфрейм задаёт направление, младший — точку входа.',
      ],
      exampleNote: 'Пример: серия повышающихся минимумов образует устойчивую восходящую линию поддержки.',
      exampleChart: {
        title: 'Восходящий тренд (HH / HL)',
        timeframe: '4H',
        candles: uptrendCandles,
      },
      tasks: [
        {
          id: 'm2-t1',
          type: 'choice',
          title: 'Определите тип тренда',
          instruction: 'Посмотрите на график и выберите правильный тип тренда.',
          explanation: 'Каждый новый максимум и минимум выше предыдущего — это чистый восходящий тренд.',
          chart: {
            title: 'Структура цены',
            timeframe: '4H',
            candles: uptrendCandles,
          },
          answer: {
            options: [
              { id: 'up', label: 'Восходящий тренд (HH / HL)' },
              { id: 'down', label: 'Нисходящий тренд (LH / LL)' },
              { id: 'range', label: 'Боковик (флэт)' },
            ],
            correctId: 'up',
          },
        },
        {
          id: 'm2-t2',
          type: 'point',
          title: 'Отметьте повышающийся минимум',
          instruction: 'Инструментом «Точка / Свеча» нажмите на свечу первого коррекционного минимума (индекс 4).',
          explanation: 'Свеча после отката формирует первый higher low (HL) и подтверждает силу покупателей.',
          chart: {
            title: 'Поиск точки HL',
            timeframe: '4H',
            candles: uptrendCandles,
          },
          answer: { mode: 'candle', candleIndex: 3, candleTolerance: 1 },
        },
        {
          id: 'm2-t3',
          type: 'line',
          title: 'Проведите восходящую трендовую линию',
          instruction: 'Инструментом «Линия (2 точки)» соедините первый минимум в начале графика с минимумом в средней части.',
          explanation: 'Восходящая линия поддержки проходит под минимумами свечей и показывает угол наклона тренда.',
          chart: {
            title: 'Построение трендовой линии',
            timeframe: '4H',
            candles: uptrendCandles,
          },
          answer: {
            x1: 0,
            y1: uptrendCandles[0].low,
            x2: 12,
            y2: uptrendCandles[12].low,
            priceTolerancePct: 3.5,
            indexTolerance: 3,
          },
        },
      ],
    },
    {
      id: 'ta-m3',
      order: 3,
      slug: 'podderzhka-i-soprotivlenie',
      title: 'Поддержка и сопротивление',
      summary: 'Уровни в тренде и боковике, смена ролей после пробоя, ATH.',
      estimatedMinutes: 15,
      passScorePct: 70,
      theory: [
        'Поддержка — это ценовая зона, где спрос останавливает падение. Сопротивление — зона, где предложение останавливает рост.',
        'Уровень — это не одна копейка, а узкая зона цен, которую рынок проверяет несколько раз.',
        'После уверенного пробоя роли меняются: бывшее сопротивление становится новой поддержкой (зеркальный уровень).',
      ],
      exampleNote: 'Пример: зона $100–$101 трижды остановила снижение и развернула цену вверх.',
      exampleChart: {
        title: 'Горизонтальная зона поддержки',
        timeframe: '1D',
        candles: supportCandles,
      },
      tasks: [
        {
          id: 'm3-t1',
          type: 'zone',
          title: 'Укажите зону поддержки',
          instruction: 'Инструментом «Зона цены» выделите на графике горизонтальную зону поддержки (около $100–$101.5).',
          explanation: 'Цена трижды касалась зоны $100.0–$101.4 и каждый раз отскакивала вверх — здесь стоит покупатель.',
          chart: {
            title: 'Три касания поддержки',
            timeframe: '1D',
            candles: supportCandles,
          },
          answer: { minPrice: 100.0, maxPrice: 101.5, tolerancePct: 1.5 },
        },
        {
          id: 'm3-t2',
          type: 'zone',
          title: 'Зеркальный уровень (смена ролей)',
          instruction: 'Инструментом «Зона цены» найдите бывшее сопротивление, которое после пробоя стало поддержкой (~$99–$101).',
          explanation: 'В зоне $99.5–$100.5 цена дважды не могла пройти выше, затем пробила её и вернулась на ретест уже как к поддержке.',
          chart: {
            title: 'Смена ролей сопротивления на поддержку',
            timeframe: '1D',
            candles: roleReversalCandles,
          },
          answer: { minPrice: 99.0, maxPrice: 101.0, tolerancePct: 1.8 },
        },
        {
          id: 'm3-t3',
          type: 'replay',
          title: 'Что вероятнее после подхода к уровню?',
          instruction: 'Выберите наиболее вероятный сценарий и нажмите «Проверить», чтобы увидеть продолжение графика.',
          explanation: 'При третьем подходе к сильной поддержке без ускорения вниз вероятнее отскок вверх.',
          chart: {
            title: 'Подход к поддержке',
            timeframe: '1D',
            candles: supportCandles.slice(0, 10),
            revealCandles: supportCandles.slice(10),
          },
          answer: {
            options: [
              { id: 'bounce', label: 'Отскок вверх от зоны поддержки' },
              { id: 'crash', label: 'Мгновенное обнуление цены' },
              { id: 'flat', label: 'Остановка торгов' },
            ],
            correctId: 'bounce',
          },
        },
      ],
    },
    {
      id: 'ta-m4',
      order: 4,
      slug: 'diapazony-proboi-obem',
      title: 'Диапазоны, пробои, объём',
      summary: 'Диапазон первых 15–30 минут, боковик, ложные пробои, ловушки для быков и медведей, объём.',
      estimatedMinutes: 15,
      passScorePct: 70,
      theory: [
        'Первые 15–30 минут сессии формируют начальный диапазон дня (Opening Range) — границы борьбы покупателей и продавцов.',
        'Настоящий пробой сопровождается закрытием тела свечи за уровнем и повышенным объёмом.',
        'Ложный пробой (ловушка) выносит цену за границу длинным хвостом, но быстро возвращает закрытие обратно внутрь диапазона.',
      ],
      exampleNote: 'Пример: первые 6 свечей образуют диапазон $198.4–$203.6, затем идёт истинный пробой на высоком объёме.',
      exampleChart: {
        title: 'Opening Range и пробой вверх',
        timeframe: '5m',
        candles: rangeOpeningCandles,
      },
      tasks: [
        {
          id: 'm4-t1',
          type: 'zone',
          title: 'Отметьте диапазон первых 30 минут',
          instruction: 'Инструментом «Зона цены» выделите границы утреннего диапазона (около $198.4–$203.6).',
          explanation: 'Первые 6 свечей по 5 минут зажаты между $198.4 и $203.6 — это и есть диапазон первых 30 минут.',
          chart: {
            title: 'Opening Range (5m)',
            timeframe: '5m',
            candles: rangeOpeningCandles.slice(0, 6),
          },
          answer: { minPrice: 198.4, maxPrice: 203.6, tolerancePct: 1.5 },
        },
        {
          id: 'm4-t2',
          type: 'replay',
          title: 'Пробой настоящий или ложный?',
          instruction: 'Оцените свечу пробоя и объём, затем нажмите «Проверить», чтобы увидеть факт.',
          explanation: 'Свеча пробила $105 вверх хвостом до $107.4, но закрылась обратно под уровнем ($104.0) на аномальном объёме — это ложный пробой.',
          chart: {
            title: 'Проверка пробоя уровня $105',
            timeframe: '15m',
            candles: bullTrapCandles.slice(0, 6),
            revealCandles: bullTrapCandles.slice(6),
          },
          answer: {
            options: [
              { id: 'fake', label: 'Ложный пробой (ловушка для быков)' },
              { id: 'true', label: 'Настоящий пробой вверх' },
            ],
            correctId: 'fake',
          },
        },
        {
          id: 'm4-t3',
          type: 'point',
          title: 'Отметьте свечу ловушки',
          instruction: 'Инструментом «Точка / Свеча» нажмите на свечу, на которой захлопнулась ловушка для быков.',
          explanation: 'Свеча №6 резко вынесла стопы над $105 и закрылась красной ниже уровня — именно она захлопнула ловушку.',
          chart: {
            title: 'Поиск свечи-ловушки',
            timeframe: '15m',
            candles: bullTrapCandles,
          },
          answer: { mode: 'candle', candleIndex: 5, candleTolerance: 0 },
        },
      ],
    },
    {
      id: 'ta-m5',
      order: 5,
      slug: 'figury',
      title: 'Фигуры',
      summary: 'Голова и плечи, треугольники, флаг, двойная вершина и двойное дно.',
      estimatedMinutes: 15,
      passScorePct: 70,
      theory: [
        'Фигуры разворота (Голова и плечи, двойная вершина/дно) сигнализируют о смене тренда после пробоя линии шеи.',
        'Фигуры продолжения (флаг, симметричный/восходящий треугольник) отражают паузу перед новым импульсом.',
        'Вход выполняется только после подтверждения — закрытия свечи за границей фигуры.',
      ],
      exampleNote: 'Пример: «Голова и плечи» с горизонтальной линией шеи около $99.6.',
      exampleChart: {
        title: 'Голова и плечи',
        timeframe: '1D',
        candles: headShouldersCandles,
      },
      tasks: [
        {
          id: 'm5-t1',
          type: 'choice',
          title: 'Назовите фигуру на графике',
          instruction: 'Выберите название изображённой графической фигуры.',
          explanation: 'Три вершины, где центральная выше боковых (левого и правого плеча), образуют классическую фигуру «Голова и плечи».',
          chart: {
            title: 'Распознавание фигуры',
            timeframe: '1D',
            candles: headShouldersCandles.slice(0, 9),
          },
          answer: {
            options: [
              { id: 'hs', label: 'Голова и плечи' },
              { id: 'flag', label: 'Бычий флаг' },
              { id: 'double_bottom', label: 'Двойное дно' },
            ],
            correctId: 'hs',
          },
        },
        {
          id: 'm5-t2',
          type: 'line',
          title: 'Проведите линию шеи',
          instruction: 'Инструментом «Линия (2 точки)» проведите линию шеи через два минимума между плечами и головой (~$99.6).',
          explanation: 'Линия шеи соединяет основания коррекций (свечи №3 и №7) на уровне ~$99.6–$99.7.',
          chart: {
            title: 'Линия шеи (Neckline)',
            timeframe: '1D',
            candles: headShouldersCandles,
          },
          answer: {
            x1: 2,
            y1: headShouldersCandles[2].low,
            x2: 6,
            y2: headShouldersCandles[6].low,
            priceTolerancePct: 2.5,
            indexTolerance: 2,
          },
        },
        {
          id: 'm5-t3',
          type: 'point',
          title: 'Отметьте подтверждение фигуры',
          instruction: 'Инструментом «Точка / Свеча» нажмите на свечу, пробившую линию шеи вниз.',
          explanation: 'Свеча №10 закрылась на $96.8, уверенно пробив линию шеи $99.6 вниз — это подтверждение фигуры.',
          chart: {
            title: 'Подтверждение пробоя',
            timeframe: '1D',
            candles: headShouldersCandles,
          },
          answer: { mode: 'candle', candleIndex: 9, candleTolerance: 0 },
        },
      ],
    },
    {
      id: 'ta-m6',
      order: 6,
      slug: 'indikatory-i-fibonachchi',
      title: 'Индикаторы и Фибоначчи',
      summary: 'SMA, EMA, RSI, перекупленность и перепроданность, дивергенции, уровни коррекции, когда сигналы не работают.',
      estimatedMinutes: 20,
      passScorePct: 70,
      theory: [
        'EMA (экспоненциальная скользящая) придаёт больший вес свежим ценам, поэтому реагирует на резкие движения быстрее, чем SMA (простая).',
        'Дивергенция RSI возникает, когда цена обновляет максимум, а индикатор рисует более низкий пик — импульс ослабевает.',
        'Сетку Фибоначчи натягивают от начала импульса (Low) к его вершине (High), отслеживая зоны коррекции 38.2%, 50% и 61.8%.',
      ],
      exampleNote: 'Пример: синяя быстрая линия (EMA) быстрее догоняет резкий импульс цены, чем жёлтая (SMA).',
      exampleChart: {
        title: 'Сравнение EMA и SMA',
        timeframe: '1D',
        candles: maCompareCandles,
        overlays: [
          { name: 'Линия A (EMA 5)', color: '#38bdf8', values: ema(maCompareCandles, 5) },
          { name: 'Линия B (SMA 5)', color: '#f59e0b', values: sma(maCompareCandles, 5), dashed: true },
        ],
      },
      tasks: [
        {
          id: 'm6-t1',
          type: 'choice',
          title: 'Какая из двух линий — EMA?',
          instruction: 'Сравните голубую и янтарную линии на одном графике и выберите EMA.',
          explanation: 'Голубая линия (A) быстрее прижимается к цене после резкого скачка — это экспоненциальная скользящая EMA.',
          chart: {
            title: 'EMA vs SMA (период 5)',
            timeframe: '1D',
            candles: maCompareCandles,
            overlays: [
              { name: 'Линия A', color: '#38bdf8', values: ema(maCompareCandles, 5) },
              { name: 'Линия B', color: '#f59e0b', values: sma(maCompareCandles, 5), dashed: true },
            ],
          },
          answer: {
            options: [
              { id: 'a', label: 'Голубая линия (Линия A) — быстрее реагирует на цену' },
              { id: 'b', label: 'Янтарная пунктирная линия (Линия B) — более плавная' },
            ],
            correctId: 'a',
          },
        },
        {
          id: 'm6-t2',
          type: 'point',
          title: 'Найдите дивергенцию RSI',
          instruction: 'Инструментом «Точка / Свеча» нажмите на свечу второго максимума цены, где RSI уже ниже предыдущего пика.',
          explanation: 'На свече №7 цена обновила максимум ($111.5 против $108.4), но RSI опустился с 78 до 62 — это медвежья дивергенция.',
          chart: {
            title: 'Медвежья дивергенция цены и RSI',
            timeframe: '1H',
            candles: rsiDivCandles,
            oscillator: { name: 'RSI (14)', values: rsiDivValues, overbought: 70, oversold: 30 },
          },
          answer: { mode: 'candle', candleIndex: 6, candleTolerance: 0 },
        },
        {
          id: 'm6-t3',
          type: 'fib',
          title: 'Натяните сетку Фибоначчи на импульс',
          instruction: 'Инструментом «Сетка Фибоначчи» кликните на минимум импульса ($100) и затем на максимум ($120).',
          explanation: 'После импульса от $100 до $120 цена скорректировалась ровно к уровню 38.2% ($112.36) и продолжила рост.',
          chart: {
            title: 'Импульс $100 → $120',
            timeframe: '1H',
            candles: fibImpulseCandles,
          },
          answer: { x1: 1, y1: 100, x2: 5, y2: 120, priceTolerancePct: 3 },
        },
        {
          id: 'm6-t4',
          type: 'choice',
          title: 'Перекупленность в сильном тренде',
          instruction: 'Выберите, почему в сильном тренде значение RSI > 70 не означает автоматический разворот.',
          explanation: 'В сильном тренде RSI может долго держаться выше 70 — продажа «в лоб» только из-за перекупленности часто приводит к серии стопов.',
          answer: {
            options: [
              { id: 'a', label: 'Импульс покупателей сильный, и индикатор может долго оставаться в зоне > 70' },
              { id: 'b', label: 'RSI > 70 означает, что биржа запрещает покупки' },
              { id: 'c', label: 'Перекупленность работает только по выходным' },
            ],
            correctId: 'a',
          },
        },
      ],
    },
    {
      id: 'ta-m7',
      order: 7,
      slug: 'risk-i-sdelka',
      title: 'Риск и сделка',
      summary: 'Стоп за ближайший лой (для шорта за хай) с запасом, тейк-профит, риск/прибыль, размер позиции.',
      estimatedMinutes: 15,
      passScorePct: 70,
      theory: [
        'Стоп-лосс ставится туда, где сценарий сделки ломается: в лонге — за ближайший минимум (лой) с небольшим запасом, в шорте — за максимум (хай).',
        'Формула размера позиции: (Депозит × Риск %) / (Вход − Стоп).',
        'Соотношение риск/прибыль (R:R): (Тейк − Вход) / (Вход − Стоп). Стандартный минимум — 1:2 или 1:3.',
      ],
      exampleNote: 'Пример: вход $50, стоп $48 (риск $2/акцию), цель $56 (прибыль $6/акцию) → R:R = 1:3.',
      exampleChart: {
        title: 'Схема сделки 1:3',
        timeframe: '1H',
        candles: riskTradeCandles,
      },
      tasks: [
        {
          id: 'm7-t1',
          type: 'point',
          title: 'Поставьте стоп-лосс на графике',
          instruction: 'Инструментом «Точка / Свеча» кликните на уровень защитного стопа под ближайшим минимумом (~$48.0).',
          explanation: 'Стоп логично размещать чуть ниже ближайшего минимума ($48.0) — там отменяется сценарий роста.',
          chart: {
            title: 'Вход $50 — найдите уровень стопа',
            timeframe: '1H',
            candles: riskTradeCandles,
          },
          answer: { mode: 'price', price: 48.0, priceTolerancePct: 2.5 },
        },
        {
          id: 'm7-t2',
          type: 'number',
          title: 'Расчёт размера позиции',
          instruction: 'Депозит $10 000, риск 1% ($100), вход $50, стоп $48. Введите размер позиции в штуках.',
          explanation: 'Риск на 1 акцию = 50 − 48 = $2. Допустимый риск = $100. Размер позиции = 100 / 2 = 50 единиц.',
          answer: { value: 50, tolerance: 0.5, unit: 'единиц' },
        },
        {
          id: 'm7-t3',
          type: 'number',
          title: 'Соотношение риск/прибыль',
          instruction: 'При тех же условиях (вход $50, стоп $48) цель $56. Введите соотношение риск/прибыль (например, 1:3).',
          explanation: 'Риск = $2 (50 − 48), потенциальная прибыль = $6 (56 − 50). 6 / 2 = 3, то есть 1:3.',
          answer: { value: 3, tolerance: 0.1, isRatio: true, unit: '1:R' },
        },
      ],
    },
    {
      id: 'ta-m8',
      order: 8,
      slug: 'itogovyy-trenazhyor',
      title: 'Итоговый тренажёр (10 графиков)',
      summary: '10 графиков без подсказок: тренд → уровни → сигнал → лонг, шорт или «пропускаю». Оценивается качество решения по эталону.',
      estimatedMinutes: 25,
      passScorePct: 70,
      hideHints: true,
      theory: [
        'В итоговом тренажёре нет подсказок. По каждому из 10 графиков оцените тренд, уровни и сигнал.',
        'Решение «Пропускаю» тоже бывает верным, когда на графике пила или середина диапазона без перевеса вероятностей.',
        'Оценивается качество торгового решения по эталону, а не случайный исход одной сделки.',
      ],
      exampleNote: 'Нажмите «Проверить» после выбора решения, чтобы открыть продолжение графика и разбор.',
      tasks: finalTrainerTasks,
    },
  ],
};
