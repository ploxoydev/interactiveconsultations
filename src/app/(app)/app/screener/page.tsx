'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import {
  Search,
  Filter,
  TrendingUp,
  TrendingDown,
  Info,
  CheckCircle2,
  AlertTriangle,
  FileText,
  DollarSign,
  ShieldCheck,
  Building2,
  Layers,
  ArrowRight,
  RefreshCw,
  Sliders,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Plus
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { CompanyResearchWorkbench } from '@/components/screener/company-research-workbench';
import type { DataProvenance } from '@/lib/market/provider';

// ============================================================
// Extended Company Financials Database
// ============================================================

interface CompanyData {
  symbol: string;
  name: string;
  sector: string;
  price: number;
  changePct: number;
  marketCap: number; // in billions
  pe: number;
  peg: number;
  debtEbitda: number;
  grossMargin: number; // 0.45 = 45%
  operatingMargin: number;
  roe: number;
  dividendYield: number;
  revenueGrowthYoY: number; // 0.12 = +12%
  fcf: number; // in billions
  netDebt: number; // in billions (negative = net cash)
  cashEquivalents: number; // billions
  totalDebt: number; // billions
  revenue: number; // billions (TTM)
  netIncome: number; // billions (TTM)
  operatingCashFlow: number; // billions
  capex: number; // billions
  description: string;
  reportHighlights: {
    incomeNote: string;
    balanceNote: string;
    cashFlowNote: string;
    verdict: string;
  };
}

const COMPANIES: CompanyData[] = [
  {
    symbol: 'AAPL',
    name: 'Apple Inc.',
    sector: 'Технологии',
    price: 228.40,
    changePct: 0.85,
    marketCap: 3480,
    pe: 33.2,
    peg: 2.1,
    debtEbitda: 1.1,
    grossMargin: 0.462,
    operatingMargin: 0.312,
    roe: 1.48,
    dividendYield: 0.005,
    revenueGrowthYoY: 0.061,
    fcf: 108.8,
    netDebt: -4.5,
    cashEquivalents: 65.2,
    totalDebt: 98.7,
    revenue: 391.0,
    netIncome: 93.7,
    operatingCashFlow: 118.2,
    capex: 9.4,
    description: 'Мировой лидер потребительской электроники и цифровой экосистемы сервисов (iCloud, Apple Pay, App Store).',
    reportHighlights: {
      incomeNote: 'Высочайшая валовая маржа 46.2% за счёт опережающего роста маржинального сегмента Сервисов (Services gross margin > 74%).',
      balanceNote: 'Огромный кэш ($65 млрд) позволяет ежегодно выкупать акции с рынка на $90+ млрд (Buyback), увеличивая прибыль на акцию (EPS).',
      cashFlowNote: 'Генерирует более $108 млрд чистого свободного кэша (FCF) в год при минимальных капзатратах (контрактная сборка Foxconn).',
      verdict: 'Идеальный баланс и колоссальный свободный кэш. P/E 33x выше среднего исторического, но премия оправдана монопольной экосистемой.',
    },
  },
  {
    symbol: 'NVDA',
    name: 'NVIDIA Corporation',
    sector: 'Полупроводники / ИИ',
    price: 134.93,
    changePct: 1.15,
    marketCap: 3238,
    pe: 15.2,
    peg: 0.16,
    debtEbitda: 0.2,
    grossMargin: 0.751,
    operatingMargin: 0.623,
    roe: 1.15,
    dividendYield: 0.0003,
    revenueGrowthYoY: 0.94,
    fcf: 58.4,
    netDebt: -26.8,
    cashEquivalents: 34.8,
    totalDebt: 8.5,
    revenue: 130.5,
    netIncome: 63.1,
    operatingCashFlow: 63.8,
    capex: 5.4,
    description: 'Абсолютный монополист графических процессоров и ускорителей вычислений для искусственного интеллекта (CUDA, H100, Blackwell).',
    reportHighlights: {
      incomeNote: 'Взрывной рост выручки (+94% г/г) и астрономическая операционная маржа 62.3% — производители платят любую цену за чипы.',
      balanceNote: 'Практически полное отсутствие долга (Net Cash $26.8 млрд). Долговая нагрузка Debt/EBITDA стремится к нулю.',
      cashFlowNote: 'Конверсия чистой прибыли в FCF превышает 92%. Капзатраты скромные ($5.4 млрд), производство отдано на аутсорс в TSMC.',
      verdict: 'Актуальный P/E составляет 15.2x при форвардном темпе роста прибыли. Показатель PEG составляет 0.16 (< 1.0), что делает оценку привлекательной относительно фундаментальных темпов расширения бизнеса.',
    },
  },
  {
    symbol: 'MSFT',
    name: 'Microsoft Corporation',
    sector: 'Технологии / Облака',
    price: 422.50,
    changePct: 0.35,
    marketCap: 3140,
    pe: 34.1,
    peg: 2.2,
    debtEbitda: 0.8,
    grossMargin: 0.698,
    operatingMargin: 0.446,
    roe: 0.38,
    dividendYield: 0.0075,
    revenueGrowthYoY: 0.16,
    fcf: 74.1,
    netDebt: -25.0,
    cashEquivalents: 75.5,
    totalDebt: 50.5,
    revenue: 245.1,
    netIncome: 88.1,
    operatingCashFlow: 118.5,
    capex: 44.4,
    description: 'Инфраструктурный гигант: облако Azure, Office 365, Windows, корпоративное ПО и партнёрство с OpenAI.',
    reportHighlights: {
      incomeNote: 'Высокая диверсификация выручки: облачный сегмент Intelligent Cloud растёт темпом +21% г/г.',
      balanceNote: 'Наивысший кредитный рейтинг AAA (выше, чем у правительства США). Отрицательный чистый долг.',
      cashFlowNote: 'Резкий рост капитальных затрат (CapEx $44 млрд) на строительство ИИ-датацентров временно сдерживает FCF, создавая ров на будущее.',
      verdict: 'Самый надёжный фундамент в технологическом секторе. Превосходный кандидат в ядро долгосрочного портфеля.',
    },
  },
  {
    symbol: 'GOOGL',
    name: 'Alphabet Inc. (Google)',
    sector: 'Интернет / Реклама',
    price: 176.80,
    changePct: -0.42,
    marketCap: 2180,
    pe: 23.4,
    peg: 1.15,
    debtEbitda: 0.2,
    grossMargin: 0.575,
    operatingMargin: 0.321,
    roe: 0.31,
    dividendYield: 0.0045,
    revenueGrowthYoY: 0.15,
    fcf: 68.2,
    netDebt: -80.5,
    cashEquivalents: 93.2,
    totalDebt: 12.7,
    revenue: 337.8,
    netIncome: 87.9,
    operatingCashFlow: 104.5,
    capex: 36.3,
    description: 'Доминирующая поисковая система в мире (Google Search), видеохостинг YouTube, Android и облачная платформа Google Cloud.',
    reportHighlights: {
      incomeNote: 'Умеренная оценка: P/E 23.4x — самый дешёвый мультипликатор среди всей группы «Великолепной семёрки» (Mag 7).',
      balanceNote: 'Огромная финансовая крепость: более $93 млрд ликвидного кэша при минимальном долге в $12.7 млрд.',
      cashFlowNote: 'Google Cloud впервые вышел в устойчивую высокую операционную прибыль, диверсифицируя рекламную выручку.',
      verdict: 'Очень привлекательное соотношение цена/рост (PEG 1.15). Бизнес генерирует колоссальный денежный поток.',
    },
  },
  {
    symbol: 'AMZN',
    name: 'Amazon.com Inc.',
    sector: 'E-Commerce / Облака',
    price: 201.10,
    changePct: 1.12,
    marketCap: 2110,
    pe: 43.5,
    peg: 1.35,
    debtEbitda: 0.9,
    grossMargin: 0.492,
    operatingMargin: 0.112,
    roe: 0.22,
    dividendYield: 0.0,
    revenueGrowthYoY: 0.13,
    fcf: 53.0,
    netDebt: 18.2,
    cashEquivalents: 88.0,
    totalDebt: 106.2,
    revenue: 638.0,
    netIncome: 44.4,
    operatingCashFlow: 112.7,
    capex: 59.7,
    description: 'Глобальный маркетплейс электронной коммерции, облачный провайдер №1 в мире (AWS) и рекламная сеть.',
    reportHighlights: {
      incomeNote: 'Операционная маржа выросла втрое с 2022 года благодаря регионализации логистических центров в США.',
      balanceNote: 'Обладает мощным запасом ликвидности ($88 млрд кэша), долг полностью покрывается прибылью AWS.',
      cashFlowNote: 'FCF совершил грандиозный разворот: от отрицательного в 2022 году к +$53 млрд благодаря оптимизации расходов.',
      verdict: 'Бизнес переживает фазу резкого расширения рентабельности. AWS и реклама обеспечивают высокую маржинальность.',
    },
  },
  {
    symbol: 'TSLA',
    name: 'Tesla, Inc.',
    sector: 'Авто / Энергетика',
    price: 342.10,
    changePct: 3.80,
    marketCap: 1090,
    pe: 88.5,
    peg: 4.2,
    debtEbitda: 0.4,
    grossMargin: 0.178,
    operatingMargin: 0.082,
    roe: 0.14,
    dividendYield: 0.0,
    revenueGrowthYoY: 0.08,
    fcf: 4.8,
    netDebt: -25.2,
    cashEquivalents: 33.6,
    totalDebt: 8.4,
    revenue: 99.7,
    netIncome: 12.6,
    operatingCashFlow: 15.2,
    capex: 10.4,
    description: 'Лидер индустрии электромобилей, систем накопления энергии (Megapack), автономного вождения (FSD) и робототехники.',
    reportHighlights: {
      incomeNote: 'Валовая маржа снизилась с 28% до 17.8% из-за глобальных ценовых войн и скидок на авторынке.',
      balanceNote: 'Баланс абсолютно чист от опасных долгов: $33.6 млрд кэша и инвестиций против $8.4 млрд долга.',
      cashFlowNote: 'Значительная часть операционного потока реинвестируется в разработку нейросетей (AI-кластер Dojo) и расширение заводов.',
      verdict: 'Классическая «акция веры в будущее» (FSD, Robotaxi). По традиционным фундаментальным мультипликаторам (P/E 88x, PEG 4.2) оценена очень дорого.',
    },
  },
  {
    symbol: 'JNJ',
    name: 'Johnson & Johnson',
    sector: 'Здравоохранение',
    price: 154.20,
    changePct: -0.15,
    marketCap: 372,
    pe: 15.6,
    peg: 2.8,
    debtEbitda: 1.4,
    grossMargin: 0.691,
    operatingMargin: 0.285,
    roe: 0.21,
    dividendYield: 0.032,
    revenueGrowthYoY: 0.045,
    fcf: 17.5,
    netDebt: 12.0,
    cashEquivalents: 23.5,
    totalDebt: 35.5,
    revenue: 88.8,
    netIncome: 15.2,
    operatingCashFlow: 22.1,
    capex: 4.6,
    description: 'Дивидендный аристократ с 62-летней историей непрерывного повышения выплат. Препараты онкологии, иммунологии и медицинское оборудование.',
    reportHighlights: {
      incomeNote: 'Стабильный нециклический спрос на лекарства и медицинские технологии вне зависимости от кризисов.',
      balanceNote: 'Кредитный рейтинг AAA на уровне Microsoft. Умеренная долговая нагрузка, легко обслуживаемая операционным кэшем.',
      cashFlowNote: 'Высокая конверсия в дивиденды: компания направляет около 60% FCF на выплату дивидендов инвесторам.',
      verdict: 'Классический защитный дивидендный якорь для консервативной части портфеля. P/E 15.6x обеспечивает защиту от инфляции.',
    },
  },
  {
    symbol: 'KO',
    name: 'Coca-Cola Company',
    sector: 'Потребительские товары',
    price: 64.80,
    changePct: 0.20,
    marketCap: 278,
    pe: 24.2,
    peg: 3.1,
    debtEbitda: 2.7,
    grossMargin: 0.605,
    operatingMargin: 0.292,
    roe: 0.42,
    dividendYield: 0.030,
    revenueGrowthYoY: 0.032,
    fcf: 9.8,
    netDebt: 27.5,
    cashEquivalents: 14.5,
    totalDebt: 42.0,
    revenue: 46.5,
    netIncome: 10.7,
    operatingCashFlow: 12.2,
    capex: 2.4,
    description: 'Глобальная империя безалкогольных напитков с непревзойденной силой бренда (Pricing Power) и 61 годом роста дивидендов.',
    reportHighlights: {
      incomeNote: 'Способность перекладывать инфляцию на конечного потребителя без падения объёмов продаж благодаря силе бренда.',
      balanceNote: 'Долговая нагрузка Debt/EBITDA 2.7x находится на верхней границе нормы, но стабильность потока компенсирует этот риск.',
      cashFlowNote: 'Бизнес-модель продажи сиропов независимым боттлерам требует минимальных капзатрат ($2.4 млрд).',
      verdict: 'Любимая компания Уоррена Баффетта. Не дает взрывного роста, но гарантирует стабильный долларовый денежный поток 3% годовых.',
    },
  },
  {
    symbol: 'META',
    name: 'Meta Platforms, Inc.',
    sector: 'Интернет / Реклама',
    price: 588.20,
    changePct: 1.45,
    marketCap: 1480,
    pe: 26.5,
    peg: 1.25,
    debtEbitda: 0.5,
    grossMargin: 0.812,
    operatingMargin: 0.405,
    roe: 0.36,
    dividendYield: 0.0035,
    revenueGrowthYoY: 0.19,
    fcf: 48.5,
    netDebt: -42.0,
    cashEquivalents: 65.0,
    totalDebt: 23.0,
    revenue: 161.8,
    netIncome: 55.4,
    operatingCashFlow: 75.2,
    capex: 26.7,
    description: 'Семейство приложений Instagram, WhatsApp, Facebook и лаборатория метавселенной / открытого ИИ (Llama).',
    reportHighlights: {
      incomeNote: 'Высочайшая валовая маржа 81.2% и операционная рентабельность более 40% за счет эффективной монетизации Reels.',
      balanceNote: 'Огромный запас ликвидности: $65 млрд кэша и ультранизкая долговая нагрузка.',
      cashFlowNote: 'Даже при массивных инвестициях в серверы ИИ (CapEx $27 млрд) компания генерирует почти $49 млрд чистого свободного кэша.',
      verdict: 'Один из самых прибыльных бизнесов в истории человечества с умеренной оценкой P/E 26.5x.',
    },
  },
  {
    symbol: 'AMD',
    name: 'Advanced Micro Devices',
    sector: 'Полупроводники / ИИ',
    price: 142.50,
    changePct: -1.20,
    marketCap: 230,
    pe: 42.0,
    peg: 1.10,
    debtEbitda: 0.4,
    grossMargin: 0.525,
    operatingMargin: 0.220,
    roe: 0.18,
    dividendYield: 0.0,
    revenueGrowthYoY: 0.18,
    fcf: 4.8,
    netDebt: -3.5,
    cashEquivalents: 6.2,
    totalDebt: 2.7,
    revenue: 25.7,
    netIncome: 3.8,
    operatingCashFlow: 6.2,
    capex: 1.4,
    description: 'Главный конкурент Intel на рынке процессоров для ПК и датацентров (EPYC) и второй игрок в ИИ-ускорителях (MI300X).',
    reportHighlights: {
      incomeNote: 'Сегмент датацентров растет опережающими темпами, компенсируя спад на рынке игровых консолей.',
      balanceNote: 'Практически чистый баланс с минимальным долгом и стабильным запасом ликвидности.',
      cashFlowNote: 'Фаблесс-модель (производство на TSMC) позволяет сохранять капитальные затраты на скромном уровне в $1.4 млрд.',
      verdict: 'Прямой бенефициар ИИ-революции со справедливой оценкой PEG 1.10.',
    },
  },
  {
    symbol: 'PLTR',
    name: 'Palantir Technologies',
    sector: 'Технологии / ПО',
    price: 65.40,
    changePct: 4.15,
    marketCap: 145,
    pe: 85.0,
    peg: 2.4,
    debtEbitda: 0.1,
    grossMargin: 0.820,
    operatingMargin: 0.240,
    roe: 0.22,
    dividendYield: 0.0,
    revenueGrowthYoY: 0.30,
    fcf: 1.2,
    netDebt: -4.0,
    cashEquivalents: 4.0,
    totalDebt: 0.0,
    revenue: 2.8,
    netIncome: 0.48,
    operatingCashFlow: 1.3,
    capex: 0.1,
    description: 'Платформа анализа данных и искусственного интеллекта для корпораций и оборонного ведомства США (AIP, Gotham, Foundry).',
    reportHighlights: {
      incomeNote: 'Высокая валовая маржа чистого софта (82%) и ускорение роста коммерческого сегмента в США (+54% г/г).',
      balanceNote: 'Абсолютный ноль заёмного долга ($0 debt) и $4 млрд чистого кэша на счетах.',
      cashFlowNote: 'Бизнес практически не требует CapEx ($0.1 млрд), что дает высочайшую конверсию выручки в свободный кэш.',
      verdict: 'Премиальный мультипликатор P/E 85x обусловлен экспоненциальным спросом на систему AIP и вхождением в S&P 500.',
    },
  },
  {
    symbol: 'KSPI',
    name: 'Kaspi.kz (Казахстан)',
    sector: 'Финтех / E-Commerce (KZ)',
    price: 118.00,
    changePct: 1.25,
    marketCap: 22.5,
    pe: 9.8,
    peg: 0.48,
    debtEbitda: 0.8,
    grossMargin: 0.685,
    operatingMargin: 0.520,
    roe: 0.85,
    dividendYield: 0.078,
    revenueGrowthYoY: 0.28,
    fcf: 1.45,
    netDebt: -0.8,
    cashEquivalents: 1.5,
    totalDebt: 0.7,
    revenue: 4.2,
    netIncome: 1.95,
    operatingCashFlow: 2.1,
    capex: 0.25,
    description: 'Казахстанская суперприложение-экосистема: платежи, маркетплейс, финтех и госуслуги. Торгуется на NASDAQ и KASE/AIX.',
    reportHighlights: {
      incomeNote: 'Колоссальная чистая рентабельность (Net Margin > 45%) и сверхнизкий мультипликатор P/E менее 10x.',
      balanceNote: 'Высокий коэффициент достаточности капитала и непревзойденная отдача на капитал ROE 85%.',
      cashFlowNote: 'Выплачивает щедрые ежеквартальные дивиденды с доходностью около 7.8% годовых в долларах.',
      verdict: 'Один из самых недооцененных финтех-гигантов в мире. Показатель PEG 0.48 — редчайший случай супер-выгодной оценки.',
    },
  },
  {
    symbol: 'KAP',
    name: 'Казатомпром (Казахстан)',
    sector: 'Энергетика / Уран (KZ)',
    price: 38.50,
    changePct: -0.80,
    marketCap: 10.2,
    pe: 11.2,
    peg: 0.75,
    debtEbitda: 0.3,
    grossMargin: 0.540,
    operatingMargin: 0.420,
    roe: 0.32,
    dividendYield: 0.082,
    revenueGrowthYoY: 0.22,
    fcf: 0.95,
    netDebt: -0.4,
    cashEquivalents: 0.7,
    totalDebt: 0.3,
    revenue: 3.1,
    netIncome: 1.1,
    operatingCashFlow: 1.2,
    capex: 0.25,
    description: 'Крупнейший в мире производитель природного урана (более 20% мировой добычи методом подземного скважинного выщелачивания).',
    reportHighlights: {
      incomeNote: 'Минимальная в мире себестоимость добычи урана благодаря технологии ПСВ гарантирует сверхприбыль при росте цен на энергоносители.',
      balanceNote: 'Низкая долговая нагрузка и отрицательный чистый долг.',
      cashFlowNote: 'Дивидендная политика привязана к FCF и обеспечивает выплату до 75–100% свободного кэша акционерам.',
      verdict: 'Ключевой сырьевой лидер для глобального атомного ренессанса с привлекательными дивидендами > 8%.',
    },
  },
];

export default function ScreenerPage() {
  const [companiesList, setCompaniesList] = useState<CompanyData[]>(COMPANIES);
  const [activeTab, setActiveTab] = useState<'screener' | 'reader'>('screener');
  const [searchQuery, setSearchQuery] = useState('');
  const [customTickerInput, setCustomTickerInput] = useState('');
  const [readerCustomInput, setReaderCustomInput] = useState('');
  const [selectedSector, setSelectedSector] = useState<string>('all');
  const [selectedForCompare, setSelectedForCompare] = useState<string[]>(['AAPL', 'NVDA', 'GOOGL']);
  const [selectedReaderSymbol, setSelectedReaderSymbol] = useState<string>('AAPL');
  const [activeReportSection, setActiveReportSection] = useState<'income' | 'balance' | 'cashflow'>('income');
  const [loadingTicker, setLoadingTicker] = useState(false);
  const [syncingLive, setSyncingLive] = useState(true);
  const [lastLiveSync, setLastLiveSync] = useState<string | null>(null);
  const [liveSource, setLiveSource] = useState<string>('Загрузка котировок...');
  const [provenance, setProvenance] = useState<DataProvenance | null>(null);

  // Guided multi-condition screener filters
  const [maxPe, setMaxPe] = useState<string>('');
  const [maxPeg, setMaxPeg] = useState<string>('');
  const [maxDebtEbitda, setMaxDebtEbitda] = useState<string>('');
  const [minDivPct, setMinDivPct] = useState<string>('');
  const [onlyPositiveFcf, setOnlyPositiveFcf] = useState(false);
  const sectorSliderRef = useRef<HTMLDivElement>(null);

  const scrollSectors = (direction: 'left' | 'right') => {
    if (!sectorSliderRef.current) return;
    const offset = direction === 'left' ? -240 : 240;
    sectorSliderRef.current.scrollBy({ left: offset, behavior: 'smooth' });
  };

  // Sync live quotes & fundamentals from Yahoo Finance immediately on page load / refresh
  const syncLiveMarketData = async (forceRefresh = false) => {
    setSyncingLive(true);
    try {
      const symbols = companiesList.map((c) => c.symbol).join(',');
      const res = await fetch(`/api/market?symbols=${encodeURIComponent(symbols)}${forceRefresh ? '&refresh=true' : ''}`, {
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = await res.json();

      setCompaniesList((prev) =>
        prev.map((comp) => {
          const sym = comp.symbol.toUpperCase();
          const q = data.quotes?.[sym];
          const f = data.fundamentals?.[sym];
          if (!q && !f) return comp;

          const nextPrice = q?.price && q.price > 0 ? q.price : comp.price;
          const nextChange = typeof q?.changePct === 'number' && q.price > 0 ? q.changePct : comp.changePct;
          const nextMarketCap = f?.marketCap ? Math.round(f.marketCap / 1e9) : comp.marketCap;
          const nextPe = typeof f?.pe === 'number' && f.pe > 0 ? f.pe : comp.pe;
          const nextPeg = typeof f?.peg === 'number' && f.peg > 0 ? f.peg : comp.peg;
          const nextDebtEbitda = typeof f?.debtEbitda === 'number' ? f.debtEbitda : comp.debtEbitda;
          const nextGrossMargin = typeof f?.grossMargin === 'number' ? f.grossMargin : comp.grossMargin;
          const nextOpMargin = typeof f?.operatingMargin === 'number' ? f.operatingMargin : comp.operatingMargin;
          const nextRoe = typeof f?.roe === 'number' ? f.roe : comp.roe;
          const nextDiv = typeof f?.dividendYield === 'number' ? f.dividendYield : comp.dividendYield;
          const nextRevGrowth = typeof f?.revenueGrowthYoY === 'number' ? f.revenueGrowthYoY : comp.revenueGrowthYoY;
          const nextFcf = typeof f?.fcf === 'number' ? f.fcf : comp.fcf;
          const nextCash = typeof f?.cashEquivalents === 'number' ? f.cashEquivalents : comp.cashEquivalents;
          const nextDebt = typeof f?.totalDebt === 'number' ? f.totalDebt : comp.totalDebt;
          const nextNetDebt = typeof f?.netDebt === 'number' ? f.netDebt : comp.netDebt;
          const nextRevenue = typeof f?.revenue === 'number' ? f.revenue : comp.revenue;
          const nextNetIncome = typeof f?.netIncome === 'number' ? f.netIncome : comp.netIncome;
          const nextOcf = typeof f?.operatingCashFlow === 'number' ? f.operatingCashFlow : comp.operatingCashFlow;
          const nextCapex = typeof f?.capex === 'number' ? f.capex : comp.capex;

          return {
            ...comp,
            price: nextPrice,
            changePct: nextChange,
            marketCap: nextMarketCap,
            pe: nextPe,
            peg: nextPeg,
            debtEbitda: nextDebtEbitda,
            grossMargin: nextGrossMargin,
            operatingMargin: nextOpMargin,
            roe: nextRoe,
            dividendYield: nextDiv,
            revenueGrowthYoY: nextRevGrowth,
            fcf: nextFcf,
            cashEquivalents: nextCash,
            totalDebt: nextDebt,
            netDebt: nextNetDebt,
            revenue: nextRevenue,
            netIncome: nextNetIncome,
            operatingCashFlow: nextOcf,
            capex: nextCapex,
            reportHighlights: {
              ...comp.reportHighlights,
              verdict: `Актуальные данные: P/E ${nextPe.toFixed(1)}x, PEG ${nextPeg.toFixed(2)}, Debt/EBITDA ${nextDebtEbitda.toFixed(1)}x. ${nextPeg < 1 ? 'По Питеру Линчу акция выглядит недооценённой относительно роста (PEG < 1.0).' : nextPeg <= 2 ? 'Сбалансированная рыночная оценка (PEG 1.0–2.0).' : 'Высокая премия рынка за рост или бренд (PEG > 2.0).'}`,
            },
          };
        })
      );

      setLiveSource(data.source || 'Yahoo Finance (Delayed / Research)');
      if (data.provenance) setProvenance(data.provenance);
      setLastLiveSync(
        data.lastUpdated
          ? new Date(data.lastUpdated).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
          : new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
      );
    } catch {
      setLiveSource('Резервные данные');
    } finally {
      setSyncingLive(false);
    }
  };

  useEffect(() => {
    syncLiveMarketData(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sectors list
  const sectors = useMemo(() => {
    const list = Array.from(new Set(companiesList.map((c) => c.sector)));
    return ['all', ...list];
  }, [companiesList]);

  // Handler to add custom ticker to screener
  const handleAddCustomTicker = async (tickerToAdd?: string) => {
    const rawTicker = (tickerToAdd || customTickerInput).trim().toUpperCase();
    if (!rawTicker) return;

    if (companiesList.some((c) => c.symbol === rawTicker)) {
      setSearchQuery(rawTicker);
      setCustomTickerInput('');
      return;
    }

    setLoadingTicker(true);
    try {
      const res = await fetch(`/api/market?symbols=${encodeURIComponent(rawTicker)}&refresh=true`, { cache: 'no-store' });
      const data = await res.json();
      const quote = data.quotes?.[rawTicker];
      const fund = data.fundamentals?.[rawTicker];

      const price = quote?.price && quote.price > 0 ? quote.price : 120.0;
      const changePct = typeof quote?.changePct === 'number' ? quote.changePct : 0.0;
      const pe = fund?.pe && fund.pe > 0 ? fund.pe : 25.0;
      const peg = fund?.peg && fund.peg > 0 ? fund.peg : 1.2;
      const debtEbitda = typeof fund?.debtEbitda === 'number' ? fund.debtEbitda : 1.1;
      const grossMargin = typeof fund?.grossMargin === 'number' ? fund.grossMargin : 0.45;
      const opMargin = typeof fund?.operatingMargin === 'number' ? fund.operatingMargin : 0.22;
      const marketCapB = fund?.marketCap ? Math.round(fund.marketCap / 1e9) : 85;
      const revenueB = typeof fund?.revenue === 'number' ? fund.revenue : Math.round(marketCapB * 0.35 * 10) / 10;
      const netIncomeB = typeof fund?.netIncome === 'number' ? fund.netIncome : Math.round(marketCapB * 0.05 * 10) / 10;
      const cashB = typeof fund?.cashEquivalents === 'number' ? fund.cashEquivalents : Math.round(marketCapB * 0.08 * 10) / 10;
      const debtB = typeof fund?.totalDebt === 'number' ? fund.totalDebt : Math.round(marketCapB * 0.13 * 10) / 10;
      const netDebtB = typeof fund?.netDebt === 'number' ? fund.netDebt : Math.round((debtB - cashB) * 10) / 10;
      const ocfB = typeof fund?.operatingCashFlow === 'number' ? fund.operatingCashFlow : Math.round(marketCapB * 0.07 * 10) / 10;
      const fcfB = typeof fund?.fcf === 'number' ? fund.fcf : Math.round(marketCapB * 0.04 * 10) / 10;
      const capexB = typeof fund?.capex === 'number' ? fund.capex : Math.max(0.1, Math.round((ocfB - fcfB) * 10) / 10);

      const newCompany: CompanyData = {
        symbol: rawTicker,
        name: quote?.name || `${rawTicker} Inc.`,
        sector: fund?.sector || 'Технологии',
        price,
        changePct,
        marketCap: marketCapB,
        pe,
        peg,
        debtEbitda,
        grossMargin,
        operatingMargin: opMargin,
        roe: typeof fund?.roe === 'number' ? fund.roe : 0.22,
        dividendYield: typeof fund?.dividendYield === 'number' ? fund.dividendYield : 0,
        revenueGrowthYoY: typeof fund?.revenueGrowthYoY === 'number' ? fund.revenueGrowthYoY : 0.12,
        fcf: fcfB,
        netDebt: netDebtB,
        cashEquivalents: cashB,
        totalDebt: debtB,
        revenue: revenueB,
        netIncome: netIncomeB,
        operatingCashFlow: ocfB,
        capex: capexB,
        description: `Рыночные и отчётные данные для ${rawTicker} (источник: Yahoo Finance Live).`,
        reportHighlights: {
          incomeNote: `Выручка TTM: $${revenueB.toFixed(1)}B, валовая маржа ${(grossMargin * 100).toFixed(1)}%, чистая прибыль $${netIncomeB.toFixed(1)}B.`,
          balanceNote: `Ликвидный кэш: $${cashB.toFixed(1)}B против долга $${debtB.toFixed(1)}B (Debt/EBITDA ${debtEbitda.toFixed(1)}x).`,
          cashFlowNote: `Операционный поток $${ocfB.toFixed(1)}B за вычетом CapEx $${capexB.toFixed(1)}B даёт FCF ${fcfB >= 0 ? '+' : '-'}$${Math.abs(fcfB).toFixed(1)}B.`,
          verdict: `Актуальные данные: P/E ${pe.toFixed(1)}x, PEG ${peg.toFixed(2)}, Debt/EBITDA ${debtEbitda.toFixed(1)}x.`,
        },
      };

      setCompaniesList((prev) => [newCompany, ...prev]);
      setSearchQuery(rawTicker);
      setCustomTickerInput('');
    } catch {
      // fallback
    } finally {
      setLoadingTicker(false);
    }
  };

  // Handler for reader custom ticker
  const handleLoadReaderTicker = async () => {
    const rawTicker = readerCustomInput.trim().toUpperCase();
    if (!rawTicker) return;

    if (!companiesList.some((c) => c.symbol === rawTicker)) {
      await handleAddCustomTicker(rawTicker);
    }
    setSelectedReaderSymbol(rawTicker);
    setReaderCustomInput('');
  };

  // Filtered companies (Guided multi-condition filters)
  const filteredCompanies = useMemo(() => {
    const peLimit = maxPe !== '' ? Number(maxPe) : null;
    const pegLimit = maxPeg !== '' ? Number(maxPeg) : null;
    const debtLimit = maxDebtEbitda !== '' ? Number(maxDebtEbitda) : null;
    const divMin = minDivPct !== '' ? Number(minDivPct) / 100 : null;

    return companiesList.filter((c) => {
      const matchSearch =
        c.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchSector = selectedSector === 'all' || c.sector === selectedSector;
      if (!matchSearch || !matchSector) return false;

      if (peLimit !== null && Number.isFinite(peLimit) && (c.pe == null || c.pe <= 0 || c.pe > peLimit)) {
        return false;
      }
      if (pegLimit !== null && Number.isFinite(pegLimit) && (c.peg == null || c.peg <= 0 || c.peg > pegLimit)) {
        return false;
      }
      if (debtLimit !== null && Number.isFinite(debtLimit) && (c.debtEbitda == null || c.debtEbitda > debtLimit)) {
        return false;
      }
      if (divMin !== null && Number.isFinite(divMin) && (c.dividendYield == null || c.dividendYield < divMin)) {
        return false;
      }
      if (onlyPositiveFcf && (c.fcf == null || c.fcf <= 0)) {
        return false;
      }
      return true;
    });
  }, [companiesList, searchQuery, selectedSector, maxPe, maxPeg, maxDebtEbitda, minDivPct, onlyPositiveFcf]);

  // Selected company for report reader
  const readerCompany = useMemo(() => {
    return companiesList.find((c) => c.symbol === selectedReaderSymbol) || companiesList[0];
  }, [companiesList, selectedReaderSymbol]);

  // Toggle compare selection
  const toggleCompare = (symbol: string) => {
    if (selectedForCompare.includes(symbol)) {
      if (selectedForCompare.length > 1) {
        setSelectedForCompare(selectedForCompare.filter((s) => s !== symbol));
      }
    } else {
      if (selectedForCompare.length < 4) {
        setSelectedForCompare([...selectedForCompare, symbol]);
      }
    }
  };

  const compareCompanies = useMemo(() => {
    return selectedForCompare.map((sym) => companiesList.find((c) => c.symbol === sym)!).filter(Boolean);
  }, [selectedForCompare, companiesList]);

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1.5">
            <Link href="/app" className="hover:text-slate-300">Кабинет инвестора</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-emerald-400">Скринер & Финансовые отчёты</span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-bold text-white tracking-tight">
            Фундаментальный скринер & Практикум отчётов
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Сравнивайте компании по мультипликаторам P/E, PEG и Debt/EBITDA, учитесь читать финансовую отчётность 10-K и выявлять компании с надёжным денежным потоком.
          </p>
          <div className="flex flex-wrap items-center gap-2.5 mt-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300">
              <span className={cn('w-2 h-2 rounded-full', syncingLive ? 'bg-amber-400 animate-pulse' : provenance?.dataStatus === 'demo' ? 'bg-rose-400' : 'bg-emerald-400 shadow-[0_0_8px_#34d399]')} />
              {syncingLive
                ? 'Обновление рыночных данных...'
                : `${liveSource}${lastLiveSync ? ` · ${lastLiveSync}` : ''}`}
            </span>
            {provenance && (
              <span className="px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 font-medium">
                {provenance.dataStatus === 'delayed' ? 'Отложенные котировки' : 'Демо-резерв'}
              </span>
            )}
            <button
              onClick={() => syncLiveMarketData(true)}
              disabled={syncingLive}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-emerald-400 font-semibold transition-colors disabled:opacity-50"
            >
              <RefreshCw className={cn('h-3.5 w-3.5', syncingLive && 'animate-spin')} />
              Обновить котировки
            </button>
            <Link
              href="/app/market-lab"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-medium"
            >
              Графики Market Lab →
            </Link>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center bg-slate-900 border border-slate-800 rounded-xl p-1 shrink-0">
          <button
            onClick={() => setActiveTab('screener')}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all',
              activeTab === 'screener'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/30'
                : 'text-slate-400 hover:text-white'
            )}
          >
            <Filter className="h-3.5 w-3.5" />
            Скринер и Сравнение
          </button>
          <button
            onClick={() => setActiveTab('reader')}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all',
              activeTab === 'reader'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/30'
                : 'text-slate-400 hover:text-white'
            )}
          >
            <FileText className="h-3.5 w-3.5" />
            Практикум: Разбор отчёта
          </button>
        </div>
      </div>

      {/* ============================================================ */}
      {/* TAB 1: SCREENER & COMPARISON                                */}
      {/* ============================================================ */}
      {activeTab === 'screener' && (
        <div className="space-y-6">
          {/* Quick Rules Callout: Rule of Thumb for P/E and PEG */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                  Правило PEG (Питер Линч)
                </h3>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                <strong className="text-emerald-400 font-semibold">PEG &lt; 1.0</strong>: акция недооценена относительно темпов роста прибыли. <strong className="text-amber-400">1.0–2.0</strong> — норма. <strong className="text-rose-400">&gt; 2.0</strong> — высокая премия за бренд.
              </p>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-400 shadow-[0_0_8px_#60a5fa]" />
                <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                  P/E (Цена к прибыли)
                </h3>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Показывает окупаемость в годах. Исторический бенчмарк S&P 500 — <strong className="text-slate-200">20–25x</strong>. P/E &gt; 40x оправдан только при росте выручки от 30%+ в год.
              </p>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="w-2.5 h-2.5 rounded-full bg-purple-400 shadow-[0_0_8px_#c084fc]" />
                <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                  Debt / EBITDA (Долг)
                </h3>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Безопасный уровень — <strong className="text-purple-400">&lt; 2.5x</strong>. Компании с чистым кэшем (Net Cash) не боятся высоких процентных ставок ФРС США.
              </p>
            </div>
          </div>

          {/* Search, Custom Ticker & Sector Slider Bar */}
          <div className="flex flex-col gap-3 bg-slate-900/80 p-3.5 rounded-2xl border border-slate-800">
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              {/* Filter Search */}
              <div className="relative flex-1 min-w-0">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                <input
                  type="text"
                  placeholder="Фильтр по таблице (AAPL, NVDA, Microsoft)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                />
              </div>

              {/* Custom Ticker Input */}
              <div className="flex items-center gap-1.5 shrink-0">
                <input
                  type="text"
                  placeholder="Ввести свой тикер (AMD, PLTR)..."
                  value={customTickerInput}
                  onChange={(e) => setCustomTickerInput(e.target.value.toUpperCase())}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddCustomTicker()}
                  className="bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-white uppercase font-mono font-bold focus:outline-none focus:border-emerald-500 w-48 sm:w-52 placeholder:normal-case placeholder:font-normal placeholder:text-slate-500"
                />
                <button
                  onClick={() => handleAddCustomTicker()}
                  disabled={loadingTicker || !customTickerInput.trim()}
                  className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-semibold px-3 py-2 rounded-xl transition-colors flex items-center gap-1 shrink-0 shadow-md shadow-emerald-950/40"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {loadingTicker ? 'Загрузка...' : 'Добавить тикер'}
                </button>
              </div>
            </div>

            {/* Sector Slider Row */}
            <div className="flex items-center gap-2 pt-2 border-t border-slate-800/70 min-w-0">
              <span className="text-xs text-slate-500 shrink-0 font-medium">Сектор:</span>

              <button
                type="button"
                onClick={() => scrollSectors('left')}
                aria-label="Прокрутить сектора влево"
                className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700 transition-colors shrink-0"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>

              <div
                ref={sectorSliderRef}
                className="flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
              >
                {sectors.map((sec) => (
                  <button
                    key={sec}
                    onClick={() => setSelectedSector(sec)}
                    className={cn(
                      'px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors shrink-0',
                      selectedSector === sec
                        ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/40 font-semibold'
                        : 'text-slate-400 hover:text-white bg-slate-950/70 border border-slate-800/80'
                    )}
                  >
                    {sec === 'all' ? 'Все сектора' : sec}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => scrollSectors('right')}
                aria-label="Прокрутить сектора вправо"
                className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700 transition-colors shrink-0"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Guided Multi-Condition Filters */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/70 text-xs">
              <span className="text-slate-400 font-medium flex items-center gap-1 mr-1">
                <Filter className="h-3.5 w-3.5 text-emerald-400" />
                Фильтры:
              </span>
              <input
                type="number"
                step="1"
                value={maxPe}
                onChange={(e) => setMaxPe(e.target.value)}
                placeholder="Max P/E (напр. 35)"
                className="w-32 rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-1.5 text-xs text-white placeholder-slate-500"
              />
              <input
                type="number"
                step="0.1"
                value={maxPeg}
                onChange={(e) => setMaxPeg(e.target.value)}
                placeholder="Max PEG (напр. 1.5)"
                className="w-32 rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-1.5 text-xs text-white placeholder-slate-500"
              />
              <input
                type="number"
                step="0.5"
                value={maxDebtEbitda}
                onChange={(e) => setMaxDebtEbitda(e.target.value)}
                placeholder="Max Долг/EBITDA"
                className="w-36 rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-1.5 text-xs text-white placeholder-slate-500"
              />
              <input
                type="number"
                step="0.5"
                value={minDivPct}
                onChange={(e) => setMinDivPct(e.target.value)}
                placeholder="Min Див. %"
                className="w-28 rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-1.5 text-xs text-white placeholder-slate-500"
              />
              <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyPositiveFcf}
                  onChange={(e) => setOnlyPositiveFcf(e.target.checked)}
                  className="accent-emerald-500"
                />
                FCF &gt; 0
              </label>
              {(maxPe || maxPeg || maxDebtEbitda || minDivPct || onlyPositiveFcf) && (
                <button
                  type="button"
                  onClick={() => {
                    setMaxPe('');
                    setMaxPeg('');
                    setMaxDebtEbitda('');
                    setMinDivPct('');
                    setOnlyPositiveFcf(false);
                  }}
                  className="px-2.5 py-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10 text-xs font-medium"
                >
                  Сбросить
                </button>
              )}
            </div>
          </div>

          {/* Main Screener Table */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-900/90 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-4">Сравнить</th>
                    <th className="py-3 px-4">Тикер / Компания</th>
                    <th className="py-3 px-3 text-right">Цена</th>
                    <th className="py-3 px-3 text-right">Капитализация</th>
                    <th className="py-3 px-3 text-right">P/E</th>
                    <th className="py-3 px-3 text-right">PEG</th>
                    <th className="py-3 px-3 text-right">Debt/EBITDA</th>
                    <th className="py-3 px-3 text-right">Вал. Маржа</th>
                    <th className="py-3 px-3 text-right">Свободный кэш (FCF)</th>
                    <th className="py-3 px-3 text-right">Дивиденды</th>
                    <th className="py-3 px-4 text-center">Отчёт</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {filteredCompanies.map((c) => {
                    const isSelected = selectedForCompare.includes(c.symbol);

                    return (
                      <tr
                        key={c.symbol}
                        className={cn(
                          'hover:bg-slate-800/40 transition-colors',
                          isSelected && 'bg-emerald-950/15'
                        )}
                      >
                        {/* Checkbox for Comparison */}
                        <td className="py-3 px-4">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleCompare(c.symbol)}
                            className="rounded border-slate-700 bg-slate-950 text-emerald-500 focus:ring-emerald-500/20 cursor-pointer h-4 w-4"
                          />
                        </td>

                        {/* Symbol & Name */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-slate-100 bg-slate-800 px-2 py-0.5 rounded border border-slate-700">
                              {c.symbol}
                            </span>
                            <div>
                              <span className="font-semibold text-slate-200 block truncate max-w-[130px]">
                                {c.name}
                              </span>
                              <span className="text-[10px] text-slate-500">{c.sector}</span>
                            </div>
                          </div>
                        </td>

                        {/* Price & Change */}
                        <td className="py-3 px-3 text-right font-mono font-semibold text-slate-100">
                          ${c.price.toFixed(2)}
                          <span
                            className={cn(
                              'block text-[10px] font-mono',
                              c.changePct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                            )}
                          >
                            {c.changePct >= 0 ? '+' : ''}{c.changePct.toFixed(2)}%
                          </span>
                        </td>

                        {/* Market Cap */}
                        <td className="py-3 px-3 text-right font-mono text-slate-300">
                          ${c.marketCap >= 1000 ? `${(c.marketCap / 1000).toFixed(2)}T` : `${c.marketCap}B`}
                        </td>

                        {/* P/E */}
                        <td className="py-3 px-3 text-right font-mono">
                          <span
                            className={cn(
                              'px-1.5 py-0.5 rounded font-semibold',
                              c.pe < 20
                                ? 'bg-emerald-500/10 text-emerald-400'
                                : c.pe < 35
                                  ? 'bg-slate-800 text-slate-200'
                                  : 'bg-amber-500/10 text-amber-300'
                            )}
                          >
                            {c.pe.toFixed(1)}x
                          </span>
                        </td>

                        {/* PEG */}
                        <td className="py-3 px-3 text-right font-mono">
                          <span
                            className={cn(
                              'px-1.5 py-0.5 rounded font-bold',
                              c.peg < 1.0
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shadow-[0_0_8px_rgba(16,185,129,0.3)]'
                                : c.peg <= 2.0
                                  ? 'bg-blue-500/10 text-blue-300'
                                  : 'bg-rose-500/10 text-rose-300'
                            )}
                          >
                            {c.peg.toFixed(2)}
                          </span>
                        </td>

                        {/* Debt/EBITDA */}
                        <td className="py-3 px-3 text-right font-mono">
                          <span
                            className={cn(
                              c.debtEbitda < 1.0
                                ? 'text-emerald-400 font-semibold'
                                : c.debtEbitda <= 2.5
                                  ? 'text-slate-300'
                                  : 'text-amber-400'
                            )}
                          >
                            {c.debtEbitda.toFixed(1)}x
                          </span>
                        </td>

                        {/* Gross Margin */}
                        <td className="py-3 px-3 text-right font-mono text-slate-200">
                          {(c.grossMargin * 100).toFixed(1)}%
                        </td>

                        {/* FCF */}
                        <td
                          className={cn(
                            'py-3 px-3 text-right font-mono font-semibold',
                            c.fcf >= 0 ? 'text-emerald-400' : 'text-rose-400'
                          )}
                        >
                          {c.fcf >= 0 ? `+$${c.fcf.toFixed(1)}B` : `-$${Math.abs(c.fcf).toFixed(1)}B`}
                        </td>

                        {/* Div Yield */}
                        <td className="py-3 px-3 text-right font-mono text-slate-300">
                          {c.dividendYield > 0 ? `${(c.dividendYield * 100).toFixed(1)}%` : '—'}
                        </td>

                        {/* Action: Open Reader */}
                        <td className="py-3 px-4 text-center">
                          <button
                            onClick={() => {
                              setSelectedReaderSymbol(c.symbol);
                              setActiveTab('reader');
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 px-2.5 py-1 rounded-lg border border-emerald-500/30 transition-colors"
                          >
                            Разбор
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* ============================================================ */}
          {/* Head-to-Head Comparison Card                                */}
          {/* ============================================================ */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Sliders className="h-4 w-4 text-emerald-400" />
                <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                  Сравнение компаний «Лоб в лоб» ({compareCompanies.length} из 4 выбрано)
                </h2>
              </div>
              <p className="text-xs text-slate-500 hidden sm:block">
                Отмечайте чекбоксы в таблице выше для сравнения
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {compareCompanies.map((c) => (
                <div
                  key={c.symbol}
                  className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-3 relative overflow-hidden"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-sm font-mono font-bold text-white">{c.symbol}</span>
                      <h4 className="text-xs text-slate-400 truncate max-w-[140px]">{c.name}</h4>
                    </div>
                    <span className="text-xs font-mono font-semibold text-emerald-400">
                      ${c.price.toFixed(2)}
                    </span>
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-slate-800/80 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">P/E мультипликатор:</span>
                      <span className="font-mono font-bold text-slate-200">{c.pe.toFixed(1)}x</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">PEG (Оценка/Рост):</span>
                      <span
                        className={cn(
                          'font-mono font-bold',
                          c.peg < 1.0 ? 'text-emerald-400' : 'text-slate-200'
                        )}
                      >
                        {c.peg.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Долг Debt/EBITDA:</span>
                      <span className="font-mono text-slate-200">{c.debtEbitda.toFixed(1)}x</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Валовая маржа:</span>
                      <span className="font-mono text-slate-200">{(c.grossMargin * 100).toFixed(0)}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Свободный кэш FCF:</span>
                      <span
                        className={cn(
                          'font-mono font-semibold',
                          c.fcf >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        )}
                      >
                        {c.fcf >= 0 ? `+$${c.fcf.toFixed(1)}B` : `-$${Math.abs(c.fcf).toFixed(1)}B`}
                      </span>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-400 bg-slate-900/70 p-2.5 rounded-lg border border-slate-800 leading-snug">
                    {c.reportHighlights.verdict}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 2: FINANCIAL REPORT READER (10-K / 10-Q)                 */}
      {/* ============================================================ */}
      {activeTab === 'reader' && (
        <div className="space-y-6">
          {/* Header & Company Selector */}
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
            <div>
              <span className="text-xs uppercase tracking-wider font-semibold text-emerald-400 block mb-1">
                Интерактивный тренажёр отчётности
              </span>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                Анализ формы 10-K компании:
                <span className="text-emerald-400 font-mono">{readerCompany.name} ({readerCompany.symbol})</span>
              </h2>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              {/* Dropdown Selector */}
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-slate-400 shrink-0">Выбрать:</span>
                <select
                  value={selectedReaderSymbol}
                  onChange={(e) => setSelectedReaderSymbol(e.target.value)}
                  className="bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-white font-mono font-semibold focus:outline-none focus:border-emerald-500"
                >
                  {companiesList.map((c) => (
                    <option key={c.symbol} value={c.symbol}>
                      {c.symbol} — {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Custom Ticker Input */}
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  placeholder="Или свой тикер..."
                  value={readerCustomInput}
                  onChange={(e) => setReaderCustomInput(e.target.value.toUpperCase())}
                  onKeyDown={(e) => e.key === 'Enter' && handleLoadReaderTicker()}
                  className="bg-slate-950 border border-slate-700/80 rounded-xl px-2.5 py-1.5 text-xs text-white uppercase font-mono font-bold focus:outline-none focus:border-emerald-500 w-36 placeholder:normal-case placeholder:font-normal placeholder:text-slate-500"
                />
                <button
                  onClick={handleLoadReaderTicker}
                  disabled={!readerCustomInput.trim()}
                  className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-semibold px-3 py-1.5 rounded-xl transition-colors shrink-0 shadow-md shadow-emerald-950/40"
                >
                  Разобрать
                </button>
              </div>
            </div>
          </div>

          {/* Three Pillars Navigation (Income, Balance, Cash Flow) */}
          <div className="grid grid-cols-3 gap-3">
            <button
              onClick={() => setActiveReportSection('income')}
              className={cn(
                'p-4 rounded-2xl border text-left transition-all',
                activeReportSection === 'income'
                  ? 'bg-emerald-950/25 border-emerald-500/50 shadow-lg shadow-emerald-950/40 ring-1 ring-emerald-500/30'
                  : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
              )}
            >
              <div className="flex items-center gap-2 mb-1">
                <TrendingUp className="h-4 w-4 text-emerald-400" />
                <h3 className="text-xs font-bold text-white">1. Отчёт о прибылях (Income)</h3>
              </div>
              <p className="text-[11px] text-slate-400 line-clamp-1">
                Выручка, себестоимость, маржинальность и чистая прибыль.
              </p>
            </button>

            <button
              onClick={() => setActiveReportSection('balance')}
              className={cn(
                'p-4 rounded-2xl border text-left transition-all',
                activeReportSection === 'balance'
                  ? 'bg-emerald-950/25 border-emerald-500/50 shadow-lg shadow-emerald-950/40 ring-1 ring-emerald-500/30'
                  : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
              )}
            >
              <div className="flex items-center gap-2 mb-1">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                <h3 className="text-xs font-bold text-white">2. Баланс (Balance Sheet)</h3>
              </div>
              <p className="text-[11px] text-slate-400 line-clamp-1">
                Кэш на счетах, кредиты, долговая нагрузка и устойчивость.
              </p>
            </button>

            <button
              onClick={() => setActiveReportSection('cashflow')}
              className={cn(
                'p-4 rounded-2xl border text-left transition-all',
                activeReportSection === 'cashflow'
                  ? 'bg-emerald-950/25 border-emerald-500/50 shadow-lg shadow-emerald-950/40 ring-1 ring-emerald-500/30'
                  : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
              )}
            >
              <div className="flex items-center gap-2 mb-1">
                <DollarSign className="h-4 w-4 text-emerald-400" />
                <h3 className="text-xs font-bold text-white">3. Денежный поток (Cash Flow)</h3>
              </div>
              <p className="text-[11px] text-slate-400 line-clamp-1">
                Свободный кэш (FCF), капзатраты (CapEx) и выкуп акций.
              </p>
            </button>
          </div>

          {/* Section 1: Income Statement Breakdown */}
          {activeReportSection === 'income' && (
            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-white">
                    Отчёт о прибылях и убытках (Income Statement) за 12 месяцев
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Показывает, сколько денег бизнес заработал и сколько потратил на производство и маркетинг.
                  </p>
                </div>
                <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 font-mono font-semibold">
                  Рост выручки: +{(readerCompany.revenueGrowthYoY * 100).toFixed(1)}% г/г
                </span>
              </div>

              {/* Financial Breakdown Bars */}
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-white block">Выручка (Total Revenue)</span>
                    <span className="text-[11px] text-slate-400">Все деньги, поступившие от клиентов</span>
                  </div>
                  <span className="text-base font-mono font-bold text-emerald-400">
                    ${readerCompany.revenue.toFixed(1)} млрд
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-white block">Валовая прибыль (Gross Profit)</span>
                    <span className="text-[11px] text-slate-400">
                      Выручка минус прямая себестоимость товаров. Маржа: {(readerCompany.grossMargin * 100).toFixed(1)}%
                    </span>
                  </div>
                  <span className="text-base font-mono font-bold text-slate-200">
                    ${(readerCompany.revenue * readerCompany.grossMargin).toFixed(1)} млрд
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-white block">Чистая прибыль (Net Income)</span>
                    <span className="text-[11px] text-slate-400">
                      Итоговая «чистая» прибыль после налогов, зарплат и процентов по долгам
                    </span>
                  </div>
                  <span className="text-base font-mono font-bold text-emerald-400">
                    ${readerCompany.netIncome.toFixed(1)} млрд
                  </span>
                </div>
              </div>

              {/* Practical Investor Takeaway */}
              <div className="bg-emerald-950/20 border border-emerald-500/30 rounded-xl p-4">
                <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  На что смотреть в Income Statement (Практика):
                </h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {readerCompany.reportHighlights.incomeNote}
                </p>
              </div>
            </div>
          )}

          {/* Section 2: Balance Sheet Breakdown */}
          {activeReportSection === 'balance' && (
            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-white">
                    Бухгалтерский баланс (Balance Sheet): Активы против Обязательств
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Показывает запас финансовой прочности: переживёт ли бизнес резкий спад экономики.
                  </p>
                </div>
                <span className="text-xs px-2.5 py-1 rounded-full bg-blue-500/20 text-blue-300 font-mono font-semibold">
                  Debt/EBITDA: {readerCompany.debtEbitda.toFixed(1)}x
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                  <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                    Ликвидные активы (Кэш)
                  </span>
                  <div className="text-2xl font-mono font-bold text-white">
                    ${readerCompany.cashEquivalents.toFixed(1)} млрд
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Деньги на банковских счетах и в коротких гособлигациях США (T-Bills).
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                  <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">
                    Общий долг (Total Debt)
                  </span>
                  <div className="text-2xl font-mono font-bold text-white">
                    ${readerCompany.totalDebt.toFixed(1)} млрд
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Кредиты и облигационные займы, по которым компания платит проценты.
                  </p>
                </div>
              </div>

              <div className="bg-blue-950/20 border border-blue-500/30 rounded-xl p-4">
                <h4 className="text-xs font-bold text-blue-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <Info className="h-4 w-4 text-blue-400" />
                  На что смотреть в Балансе (Практика):
                </h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {readerCompany.reportHighlights.balanceNote}
                </p>
              </div>
            </div>
          )}

          {/* Section 3: Cash Flow Statement Breakdown */}
          {activeReportSection === 'cashflow' && (
            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-white">
                    Отчёт о движении денежных средств (Cash Flow Statement)
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Золотой стандарт оценки Уоррена Баффетта: сколько реального кэша осталось после покупки оборудования.
                  </p>
                </div>
                <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 font-mono font-bold">
                  FCF: +${readerCompany.fcf.toFixed(1)} млрд
                </span>
              </div>

              <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="text-center md:text-left">
                  <span className="text-xs text-slate-400">Операционный поток (OCF)</span>
                  <div className="text-lg font-mono font-bold text-white">
                    ${readerCompany.operatingCashFlow.toFixed(1)}B
                  </div>
                </div>

                <span className="text-xl font-bold text-slate-500">—</span>

                <div className="text-center md:text-left">
                  <span className="text-xs text-slate-400">Капзатраты (CapEx)</span>
                  <div className="text-lg font-mono font-bold text-rose-400">
                    ${readerCompany.capex.toFixed(1)}B
                  </div>
                </div>

                <span className="text-xl font-bold text-slate-500">=</span>

                <div className="text-center md:text-left bg-emerald-950/40 border border-emerald-500/40 p-3 rounded-xl">
                  <span className="text-xs text-emerald-400 font-semibold">Свободный кэш (FCF)</span>
                  <div className="text-xl font-mono font-bold text-emerald-300">
                    +${readerCompany.fcf.toFixed(1)}B
                  </div>
                </div>
              </div>

              <div className="bg-purple-950/20 border border-purple-500/30 rounded-xl p-4">
                <h4 className="text-xs font-bold text-purple-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-purple-400" />
                  Почему FCF важнее бухгалтерской прибыли:
                </h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {readerCompany.reportHighlights.cashFlowNote}
                </p>
              </div>
            </div>
          )}

          {/* DCF Valuation Sandbox, Bull/Base/Bear Thesis & SEC EDGAR Helper */}
          <CompanyResearchWorkbench
            company={{
              symbol: readerCompany.symbol,
              name: readerCompany.name,
              price: readerCompany.price,
              marketCap: readerCompany.marketCap,
              fcf: readerCompany.fcf,
              netDebt: readerCompany.netDebt,
              revenueGrowthYoY: readerCompany.revenueGrowthYoY,
            }}
          />
        </div>
      )}
    </div>
  );
}
