/**
 * Dev-only mock data for running without Supabase.
 * Activated when DEV_MOCK_AUTH=true in .env.local.
 * 
 * NEVER use in production.
 */
import type { Profile, Topic, Module } from '@/types';

export const IS_DEV_MOCK = process.env.DEV_MOCK_AUTH === 'true';

export const MOCK_ADMIN: Profile = {
  id: 'mock-admin-001',
  email: 'admin@test.local',
  full_name: 'Администратор',
  role: 'admin',
  created_at: '2024-01-01T00:00:00Z',
  last_seen_at: new Date().toISOString(),
};

export const MOCK_CLIENT: Profile = {
  id: 'mock-client-001',
  email: 'client1@test.local',
  full_name: 'Тестовый Клиент',
  role: 'client',
  created_at: '2024-06-01T00:00:00Z',
  last_seen_at: new Date().toISOString(),
};

export const MOCK_TOPICS: Topic[] = [
  {
    id: 'topic_1',
    slug: 'osnovy-investirovaniya',
    title: 'Основы инвестирования',
    description: 'Всё, что нужно знать начинающему инвестору: от базовых понятий до построения портфеля.',
    order: 1,
    published: true,
  },
  {
    id: 'topic_2',
    slug: 'optsionniy-treyding',
    title: 'Дейтрейдинг опционами: 0–1 DTE',
    description: 'Практическое руководство по торговле краткосрочными опционами на рынке США — от базовых понятий до реальных сетапов и защиты портфеля.',
    order: 2,
    published: true,
  },
];

export const MOCK_MODULES: Module[] = [
  // === Тема 1: Основы инвестирования ===
  { id: 'mod-1', topic_id: 'topic_1', slug: 'zachem-investirovat', title: 'Зачем инвестировать?', order: 1, summary: 'Инфляция, покупательная способность, почему деньги должны работать.', estimated_minutes: 15 },
  { id: 'mod-2', topic_id: 'topic_1', slug: 'sravni-aktivy', title: 'Сравни активы', order: 2, summary: 'Акции, облигации, ETF, золото, крипто — сравнение и метрики.', estimated_minutes: 20 },
  { id: 'mod-3', topic_id: 'topic_1', slug: 'risk-i-volatilnost', title: 'Риск и волатильность', order: 3, summary: 'Что такое риск, волатильность, просадка. Как их измерять.', estimated_minutes: 20 },
  { id: 'mod-4', topic_id: 'topic_1', slug: 'obligatsii-i-stavki', title: 'Облигации и процентные ставки', order: 4, summary: 'Как работают облигации, связь цены и доходности, кривая ставок.', estimated_minutes: 15 },
  { id: 'mod-5', topic_id: 'topic_1', slug: 'optsiony-vvedenie', title: 'Опционы: введение', order: 5, summary: 'Колл, пут, страйк, premium. Payoff диаграммы.', estimated_minutes: 25 },
  { id: 'mod-6', topic_id: 'topic_1', slug: 'mashina-vremeni', title: 'Машина времени', order: 6, summary: 'Путешествие в кризисы: COVID-2020, тарифы-2025. Как повёл бы себя портфель?', estimated_minutes: 30 },
  { id: 'mod-7', topic_id: 'topic_1', slug: 'nalogi-kazakhstan', title: 'Налоги для инвестора (Казахстан)', order: 7, summary: 'ИПН, дивиденды, конвенции, Sankey-диаграмма налоговых потоков.', estimated_minutes: 15 },
  { id: 'mod-8', topic_id: 'topic_1', slug: 'bezopasnost', title: 'Безопасность и мошенничество', order: 8, summary: 'Как распознать скам, защита аккаунтов, красные флаги.', estimated_minutes: 15 },
  { id: 'mod-9', topic_id: 'topic_1', slug: 'soberi-portfel', title: 'Собери свой портфель', order: 9, summary: 'Финальный интерактив: конструктор портфеля с ребалансировкой.', estimated_minutes: 35 },

  // === Тема 2: Дейтрейдинг опционами: 0–1 DTE ===
  { id: 'mod2-1', topic_id: 'topic_2', slug: 'vvedenie-0-1-dte', title: 'Введение в 0–1 DTE: Call, Put и страйки', order: 1, summary: 'Что такое опцион, право vs обязательство, покупатель vs продавец, ITM, ATM, OTM.', estimated_minutes: 15 },
  { id: 'mod2-2', topic_id: 'topic_2', slug: 'volatilnost-iv-chain', title: 'Волатильность, IV Rank и Option Chain', order: 2, summary: 'Подразумеваемая волатильность, IV Crush, макро-календарь (FOMC, CPI) и интерактивная сетка опционов.', estimated_minutes: 20 },
  { id: 'mod2-3', topic_id: 'topic_2', slug: 'greki-i-theta-decay', title: 'Греки опционов и распад Теты', order: 3, summary: 'Дельта ~0.30 для дейтрейдинга, Гамма-эффект 0DTE и почасовой симулятор распада теты.', estimated_minutes: 20 },
  { id: 'mod2-4', topic_id: 'topic_2', slug: 'postroenie-urovney-1h', title: 'Построение ключевых уровней (1H)', order: 4, summary: 'Свечные правила: уровни по Open красных и зелёных свечей, удаление пробитых уровней (тренажёр).', estimated_minutes: 25 },
  { id: 'mod2-5', topic_id: 'topic_2', slug: 'torgovye-setapy', title: 'Торговые сетапы: Пробой с ретестом и Отскок', order: 5, summary: 'Вход на 5M и 2M графиках, подтверждение разворота хвостами, примеры сделок QQQ и TSLA.', estimated_minutes: 25 },
  { id: 'mod2-6', topic_id: 'topic_2', slug: 'rynochnyy-kontekst-add-vold', title: 'Рыночный контекст: ADD и VOLD', order: 6, summary: 'Ширина рынка NYSE/NASDAQ и давление объёмов: как фильтровать ложные пробои.', estimated_minutes: 15 },
  { id: 'mod2-7', topic_id: 'topic_2', slug: 'distsiplina-i-khedzhirovanie', title: 'Дисциплина, стопы и хеджирование портфеля', order: 7, summary: 'Правила выхода (50-75% частичный фикс, безубыток), страховка портфеля Put и Covered Call.', estimated_minutes: 20 },
];

export const MOCK_ENTITLEMENTS = [
  { id: 'ent-1', user_id: 'mock-client-001', topic_id: 'topic_1', granted_at: '2024-06-01T00:00:00Z', expires_at: null, granted_by: 'mock-admin-001' },
  { id: 'ent-2', user_id: 'mock-client-001', topic_id: 'topic_2', granted_at: '2024-06-01T00:00:00Z', expires_at: null, granted_by: 'mock-admin-001' },
];

/**
 * Returns mock user based on cookie or default.
 * In dev mode, use ?role=admin or ?role=client in URL to switch.
 */
export function getMockUser(role?: 'admin' | 'client'): Profile {
  return role === 'admin' ? MOCK_ADMIN : MOCK_CLIENT;
}
