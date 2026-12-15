// ============================================================
// Block system — типы для пошагового контента модулей
// ============================================================

import type { ReactNode } from 'react';

/** Тип блока контента */
export type BlockType =
  | 'theory'           // Текст + изображение
  | 'comparison'       // Два столбца сравнения
  | 'interactive'      // Интерактивный виджет
  | 'quiz'             // Вопрос с вариантами
  | 'reflection'       // Вопрос для размышления (без правильного ответа)
  | 'summary'          // Итог модуля
  | 'callout'          // Выделенный блок (совет, предупреждение, факт)
  | 'chart'            // График / диаграмма
  | 'table'            // Таблица с данными
  | 'exercise';        // Задание с полем ввода / слайдерами

/** Базовый блок */
export interface BaseBlock {
  id: string;
  type: BlockType;
  /** Заголовок блока (необязательно) */
  title?: string;
  /** Контент не показывается клиенту до разблокировки ведущим (для live session) */
  lockable?: boolean;
}

/** Блок теории */
export interface TheoryBlock extends BaseBlock {
  type: 'theory';
  content: string;             // Markdown/HTML текст
  image?: string;              // URL картинки
  imagePosition?: 'left' | 'right' | 'top' | 'bottom';
  highlight?: string;          // Ключевая фраза (подсветка)
  footnote?: string;           // Сноска / дисклеймер
}

/** Блок сравнения */
export interface ComparisonBlock extends BaseBlock {
  type: 'comparison';
  left: { title: string; items: string[]; accent?: 'positive' | 'negative' | 'neutral' };
  right: { title: string; items: string[]; accent?: 'positive' | 'negative' | 'neutral' };
}

/** Блок с виджетом */
export interface InteractiveBlock extends BaseBlock {
  type: 'interactive';
  widgetKey: string;           // Ключ из widget-registry
  props?: Record<string, unknown>;
  instructions?: string;       // Текст-инструкция для клиента
}

/** Вариант ответа квиза */
export interface QuizOption {
  id: string;
  text: string;
  correct: boolean;
  explanation?: string;
}

/** Блок квиза */
export interface QuizBlock extends BaseBlock {
  type: 'quiz';
  question: string;
  options: QuizOption[];
  multiSelect?: boolean;
  hint?: string;
}

/** Блок рефлексии */
export interface ReflectionBlock extends BaseBlock {
  type: 'reflection';
  question: string;
  placeholder?: string;
}

/** Блок итога */
export interface SummaryBlock extends BaseBlock {
  type: 'summary';
  content: string;
  keyPoints: string[];
  nextModuleSlug?: string;
}

/** Блок callout */
export interface CalloutBlock extends BaseBlock {
  type: 'callout';
  variant: 'info' | 'tip' | 'warning' | 'fact' | 'disclaimer';
  content: string;
  icon?: string;
}

/** Блок графика */
export interface ChartBlock extends BaseBlock {
  type: 'chart';
  chartType: 'line' | 'bar' | 'donut' | 'candlestick' | 'area';
  data: unknown;
  config?: Record<string, unknown>;
  caption?: string;
}

/** Блок таблицы */
export interface TableBlock extends BaseBlock {
  type: 'table';
  headers: string[];
  rows: (string | number)[][];
  caption?: string;
  highlight_rows?: number[];     // Индексы строк для подсветки
}

/** Блок упражнения */
export interface ExerciseBlock extends BaseBlock {
  type: 'exercise';
  instructions: string;
  widgetKey: string;
  props?: Record<string, unknown>;
}

/** Union тип блока */
export type ContentBlock =
  | TheoryBlock
  | ComparisonBlock
  | InteractiveBlock
  | QuizBlock
  | ReflectionBlock
  | SummaryBlock
  | CalloutBlock
  | ChartBlock
  | TableBlock
  | ExerciseBlock;

/** Определение модуля (контентная часть) */
export interface ModuleContent {
  moduleSlug: string;
  topicSlug: string;
  blocks: ContentBlock[];
}
