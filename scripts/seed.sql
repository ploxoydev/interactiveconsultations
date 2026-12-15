-- ============================================================
-- SEED DATA — АЛЬФА Investment Platform
-- 1 Admin + 2 Test Clients + Topics + Modules
-- ============================================================

-- Topics (IDs и slug совпадают с src/content/registry.ts и src/lib/dev-mock.ts)
INSERT INTO topics (id, slug, title, description, "order", published) VALUES
  ('topic_1', 'osnovy-investirovaniya', 'Основы инвестирования', 'Всё, что нужно знать начинающему инвестору: от базовых понятий до построения портфеля.', 1, true),
  ('topic_2', 'optsionniy-treyding', 'Дейтрейдинг опционами: 0–1 DTE', 'Практическое руководство по торговле краткосрочными опционами на рынке США — от базовых понятий до реальных сетапов и защиты портфеля.', 2, true)
ON CONFLICT (id) DO UPDATE SET
  slug = EXCLUDED.slug,
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  "order" = EXCLUDED."order",
  published = EXCLUDED.published;

-- Modules for Topic 1
INSERT INTO modules (id, topic_id, slug, title, "order", summary, estimated_minutes) VALUES
  ('mod-1', 'topic_1', 'zachem-investirovat', 'Зачем инвестировать?', 1, 'Инфляция, покупательная способность, почему деньги должны работать.', 15),
  ('mod-2', 'topic_1', 'sravni-aktivy', 'Сравни активы', 2, 'Акции, облигации, ETF, золото, крипто — сравнение и метрики.', 20),
  ('mod-3', 'topic_1', 'risk-i-volatilnost', 'Риск и волатильность', 3, 'Что такое риск, волатильность, просадка. Как их измерять.', 20),
  ('mod-4', 'topic_1', 'obligatsii-i-stavki', 'Облигации и процентные ставки', 4, 'Как работают облигации, связь цены и доходности, кривая ставок.', 15),
  ('mod-5', 'topic_1', 'optsiony-vvedenie', 'Опционы: введение', 5, 'Колл, пут, страйк, premium. Payoff диаграммы.', 25),
  ('mod-6', 'topic_1', 'mashina-vremeni', 'Машина времени', 6, 'Путешествие в кризисы: COVID-2020, тарифы-2025. Как повёл бы себя портфель?', 30),
  ('mod-7', 'topic_1', 'nalogi-kazakhstan', 'Налоги для инвестора (Казахстан)', 7, 'ИПН, дивиденды, конвенции, Sankey-диаграмма налоговых потоков.', 15),
  ('mod-8', 'topic_1', 'bezopasnost', 'Безопасность и мошенничество', 8, 'Как распознать скам, защита аккаунтов, красные флаги.', 15),
  ('mod-9', 'topic_1', 'soberi-portfel', 'Собери свой портфель', 9, 'Финальный интерактив: конструктор портфеля с ребалансировкой.', 35),
  -- Modules for Topic 2
  ('mod2-1', 'topic_2', 'vvedenie-0-1-dte', 'Введение в 0–1 DTE: Call, Put и страйки', 1, 'Что такое опцион, право vs обязательство, покупатель vs продавец, ITM, ATM, OTM.', 15),
  ('mod2-2', 'topic_2', 'volatilnost-iv-chain', 'Волатильность, IV Rank и Option Chain', 2, 'Подразумеваемая волатильность, IV Crush, макро-календарь (FOMC, CPI) и интерактивная сетка опционов.', 20),
  ('mod2-3', 'topic_2', 'greki-i-theta-decay', 'Греки опционов и распад Теты', 3, 'Дельта ~0.30 для дейтрейдинга, Гамма-эффект 0DTE и почасовой симулятор распада теты.', 20),
  ('mod2-4', 'topic_2', 'postroenie-urovney-1h', 'Построение ключевых уровней (1H)', 4, 'Свечные правила: уровни по Open красных и зелёных свечей, удаление пробитых уровней (тренажёр).', 25),
  ('mod2-5', 'topic_2', 'torgovye-setapy', 'Торговые сетапы: Пробой с ретестом и Отскок', 5, 'Вход на 5M и 2M графиках, подтверждение разворота хвостами, примеры сделок QQQ и TSLA.', 25),
  ('mod2-6', 'topic_2', 'rynochnyy-kontekst-add-vold', 'Рыночный контекст: ADD и VOLD', 6, 'Ширина рынка NYSE/NASDAQ и давление объёмов: как фильтровать ложные пробои.', 15),
  ('mod2-7', 'topic_2', 'distsiplina-i-khedzhirovanie', 'Дисциплина, стопы и хеджирование портфеля', 7, 'Правила выхода (50-75% частичный фикс, безубыток), страховка портфеля Put и Covered Call.', 20)
ON CONFLICT (id) DO UPDATE SET
  topic_id = EXCLUDED.topic_id,
  slug = EXCLUDED.slug,
  title = EXCLUDED.title,
  "order" = EXCLUDED."order",
  summary = EXCLUDED.summary,
  estimated_minutes = EXCLUDED.estimated_minutes;

-- NOTE: Profiles are created via Supabase Auth.
-- For local dev, use Supabase CLI `supabase auth admin create-user` or the seed below.
-- The admin and test users need to be created through Supabase Auth first,
-- then their profiles are populated here with matching UUIDs.
--
-- Example (replace UUIDs with actual auth.users UUIDs):
--
-- INSERT INTO profiles (id, email, full_name, role) VALUES
--   ('00000000-0000-0000-0000-000000000001', 'admin@alpha-invest.kz', 'Администратор', 'admin'),
--   ('00000000-0000-0000-0000-000000000002', 'client1@test.kz', 'Тестовый Клиент 1', 'client'),
--   ('00000000-0000-0000-0000-000000000003', 'client2@test.kz', 'Тестовый Клиент 2', 'client')
-- ON CONFLICT (id) DO NOTHING;
--
-- -- Give Client 1 access to Topic 1
-- INSERT INTO entitlements (user_id, topic_id, granted_by) VALUES
--   ('00000000-0000-0000-0000-000000000002', 'topic_1', '00000000-0000-0000-0000-000000000001')
-- ON CONFLICT (user_id, topic_id) DO NOTHING;
