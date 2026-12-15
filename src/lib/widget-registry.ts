// ============================================================
// Widget Registry — подключаемые интерактивные виджеты
// ============================================================

import { lazy, type LazyExoticComponent, type ComponentType } from 'react';

export interface WidgetRegistration {
  /** Lazy-loaded React component */
  component: LazyExoticComponent<ComponentType<any>>;
  /** Human-readable display name (Russian) */
  displayName: string;
  /** Which module this widget belongs to */
  moduleId: string;
  /** Whether this widget has a 3D variant */
  has3D: boolean;
}

const registry: Record<string, WidgetRegistration> = {};

/**
 * Register a widget. Called from each module's widget definition file.
 */
export function registerWidget(key: string, reg: WidgetRegistration): void {
  if (registry[key]) {
    console.warn(`Widget "${key}" already registered, overwriting.`);
  }
  registry[key] = reg;
}

/**
 * Get a registered widget by key.
 */
export function getWidget(key: string): WidgetRegistration | undefined {
  return registry[key];
}

/**
 * Get all registered widgets.
 */
export function getAllWidgets(): Record<string, WidgetRegistration> {
  return { ...registry };
}

/**
 * Check if a widget key is registered.
 */
export function hasWidget(key: string): boolean {
  return key in registry;
}

// ============================================================
// Auto-register implemented widgets
// ============================================================

// Module 6: Time Machine
registerWidget('time-machine', {
  component: lazy(() => import('@/components/widgets/time-machine')),
  displayName: 'Машина времени',
  moduleId: 't1-m06',
  has3D: false,
});

// Module 6: DCA vs Lump Sum
registerWidget('dca-vs-lump-sum', {
  component: lazy(() => import('@/components/widgets/dca-vs-lump-sum')),
  displayName: 'DCA vs Разовая покупка',
  moduleId: 't1-m06',
  has3D: false,
});

// Module 3: Volatility Decay Simulator
registerWidget('volatility-decay-sim', {
  component: lazy(() => import('@/components/widgets/volatility-decay-sim')),
  displayName: 'Volatility Decay — затухание плеча',
  moduleId: 't1-m03',
  has3D: false,
});

// Module 9: Portfolio Constructor
registerWidget('portfolio-constructor', {
  component: lazy(() => import('@/components/widgets/portfolio-constructor')),
  displayName: 'Конструктор портфеля',
  moduleId: 't1-m09',
  has3D: false,
});

// Module 2: Compare Stocks
registerWidget('compare-stocks', {
  component: lazy(() => import('@/components/widgets/compare-stocks')),
  displayName: 'Сравни бумаги',
  moduleId: 't1-m02',
  has3D: false,
});

// Module 9: Drift & Rebalancer
registerWidget('drift-rebalancer', {
  component: lazy(() => import('@/components/widgets/drift-rebalancer')),
  displayName: 'Дрейф и ребалансировка',
  moduleId: 't1-m09',
  has3D: false,
});

// Module 1: Order Book (2D, 3D planned later)
registerWidget('order-book-3d', {
  component: lazy(() => import('@/components/widgets/order-book')),
  displayName: 'Стакан ордеров',
  moduleId: 't1-m01',
  has3D: false,
});

// Module 4: Bond Seesaw
registerWidget('bond-seesaw', {
  component: lazy(() => import('@/components/widgets/bond-seesaw')),
  displayName: 'Качели: ставка ↔ цена',
  moduleId: 't1-m04',
  has3D: false,
});

// Module 5: Payoff Diagram
registerWidget('payoff-diagram', {
  component: lazy(() => import('@/components/widgets/payoff-diagram')),
  displayName: 'Payoff опциона',
  moduleId: 't1-m05',
  has3D: false,
});

// Module 5: Greeks Explorer
registerWidget('greeks-explorer', {
  component: lazy(() => import('@/components/widgets/greeks-explorer')),
  displayName: 'Греки опциона',
  moduleId: 't1-m05',
  has3D: false,
});

// Module 7: Tax Calculator
registerWidget('tax-calculator', {
  component: lazy(() => import('@/components/widgets/tax-calculator')),
  displayName: 'Калькулятор налогов',
  moduleId: 't1-m07',
  has3D: false,
});

// Module 8: Fraud Detector
registerWidget('fraud-detector', {
  component: lazy(() => import('@/components/widgets/fraud-detector')),
  displayName: 'Детектор красных флагов',
  moduleId: 't1-m08',
  has3D: false,
});

// Module 8: Broker Checklist
registerWidget('broker-checklist', {
  component: lazy(() => import('@/components/widgets/broker-checklist')),
  displayName: 'Проверь брокера',
  moduleId: 't1-m08',
  has3D: false,
});

// ============================================================
// Тема 2: Дейтрейдинг опционами: 0–1 DTE
// ============================================================

// TradingView Advanced Charting Widget
registerWidget('tradingview-chart', {
  component: lazy(() => import('@/components/widgets/tradingview-chart')),
  displayName: 'График TradingView',
  moduleId: 't2-m04',
  has3D: false,
});

// Option Chain Interactive Table
registerWidget('option-chain', {
  component: lazy(() => import('@/components/widgets/option-chain')),
  displayName: 'Опционная сетка (Option Chain)',
  moduleId: 't2-m02',
  has3D: false,
});

// Level Builder Trainer (1H Candlestick Open Levels)
registerWidget('level-builder-trainer', {
  component: lazy(() => import('@/components/widgets/level-builder-trainer')),
  displayName: 'Тренажёр часовых уровней 1H',
  moduleId: 't2-m04',
  has3D: false,
});

// Options Trade Setup Trainer (Breakout/Retest & Bounce)
registerWidget('options-setup-trainer', {
  component: lazy(() => import('@/components/widgets/options-setup-trainer')),
  displayName: 'Тренажёр торговых сетапов',
  moduleId: 't2-m05',
  has3D: false,
});

// Theta Decay Hourly & Market Context (ADD/VOLD)
registerWidget('theta-decay-hourly', {
  component: lazy(() => import('@/components/widgets/theta-decay-hourly')),
  displayName: 'Распад Теты 0DTE и ADD/VOLD',
  moduleId: 't2-m03',
  has3D: false,
});

// ============================================================
// Planned (not yet implemented):
// 'stock-categorizer'    — Drag-and-drop категории (Module 2)
// 'covered-call-sim'     — Covered call vs ETF (Module 3)
// 'portfolio-insurance'  — Страховка портфеля (Module 5)
// 'my-portfolio-ips'     — Мой портфель + IPS (Module 9)
// ============================================================
