-- ============================================================
-- SEED DATA — АЛЬФА Investment Platform
-- 1 Admin + 2 Test Clients + Topics + Modules
-- ============================================================

-- Topics
INSERT INTO topics (id, slug, title, description, "order", published) VALUES
  ('topic_1', 'investment-basics', 'Основы инвестирования', 'Полное руководство по основным инструментам инвестирования, налогам для инвестора из Казахстана и построению сбалансированного портфеля', 1, true),
  ('topic_2', 'options-trading', 'Основы опционного трейдинга', 'Дейтрейдинг и среднесрочные позиции с опционами', 2, false)
ON CONFLICT (id) DO NOTHING;

-- Modules for Topic 1
INSERT INTO modules (id, topic_id, slug, title, "order", summary, estimated_minutes) VALUES
  ('t1-m01', 'topic_1', 'how-exchange-works', 'Как устроена биржа', 1, 'Биржа, участники рынка, стакан ордеров, типы заявок, клиринг T+2, расширенные сессии', 20),
  ('t1-m02', 'topic_1', 'stocks-and-valuation', 'Акции и быстрая оценка компании', 2, 'Рост/стоимость/дивидендные акции, скрининг за 5 минут: выручка, маржа, Debt/EBITDA, P/E, PEG', 25),
  ('t1-m03', 'topic_1', 'etf', 'ETF', 3, 'Широкорыночные, секторальные, leveraged ETF и volatility decay, доходные covered-call ETF', 25),
  ('t1-m04', 'topic_1', 'bonds', 'Облигации', 4, 'Облигации как долговая расписка, купон, доходность, обратная связь цены и ставки, US Treasuries, корпоративные, UK Gilts', 20),
  ('t1-m05', 'topic_1', 'options-and-hedging', 'Опционы и хеджирование', 5, 'Call/Put, страйк, экспирация, премия, греки, LEAPS, фьючерсы, защитный put, inverse ETF', 30),
  ('t1-m06', 'topic_1', 'drawdowns-psychology', 'Просадки и психология', 6, 'Просадки 2008/2020/2022/2025, ошибки инвестора, DCA, IPS, правило 24 часов. «Машина времени»', 40),
  ('t1-m07', 'topic_1', 'taxes-kazakhstan', 'Налоги инвестора из Казахстана', 7, 'Налог у источника в США, W-8BEN, декларирование в РК, зачёт иностранного налога', 20),
  ('t1-m08', 'topic_1', 'fraud-detection', 'Как распознать мошенничество', 8, 'Красные флаги, проверка брокера, имитация подозрительной переписки', 15),
  ('t1-m09', 'topic_1', 'portfolio-rebalancing', 'Портфель 60/40, ребалансировка, итог', 9, 'Модель 60/40, конструктор портфеля, дрейф и ребалансировка, финальное задание «Мой портфель»', 35)
ON CONFLICT (id) DO NOTHING;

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
