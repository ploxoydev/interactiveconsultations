-- ============================================================
-- ALPHA INVEST — Phase 4 Additive Migration
-- Market Replay, Trading Journal & Analytical Simulators
-- ============================================================

CREATE TABLE IF NOT EXISTS public.replay_sessions (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  symbol TEXT NOT NULL,
  interval TEXT NOT NULL DEFAULT '1d',
  range TEXT NOT NULL DEFAULT '1y',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'finished')),
  visible_count INT NOT NULL DEFAULT 20,
  total_bars INT NOT NULL DEFAULT 0,
  trades JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.trading_journal_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  trade_date DATE NOT NULL,
  symbol TEXT NOT NULL,
  instrument TEXT NOT NULL CHECK (instrument IN ('stock', 'etf', 'option')),
  direction TEXT NOT NULL CHECK (direction IN ('long', 'short')),
  entry_price NUMERIC NOT NULL,
  exit_price NUMERIC NOT NULL,
  position_size NUMERIC NOT NULL,
  risk_usd NUMERIC NOT NULL DEFAULT 0,
  result_usd NUMERIC NOT NULL,
  strategy TEXT NOT NULL DEFAULT '',
  setup TEXT NOT NULL DEFAULT '',
  market_conditions TEXT NOT NULL DEFAULT '',
  entry_reasoning TEXT NOT NULL DEFAULT '',
  exit_reasoning TEXT NOT NULL DEFAULT '',
  mistakes JSONB NOT NULL DEFAULT '[]'::jsonb,
  lessons_learned TEXT NOT NULL DEFAULT '',
  option_contract JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_journal_user_date ON public.trading_journal_entries(user_id, trade_date DESC);

ALTER TABLE public.replay_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trading_journal_entries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS replay_select_policy ON public.replay_sessions;
CREATE POLICY replay_select_policy ON public.replay_sessions
  FOR SELECT USING (public.is_admin() OR user_id = auth.uid());

DROP POLICY IF EXISTS replay_modify_policy ON public.replay_sessions;
CREATE POLICY replay_modify_policy ON public.replay_sessions
  FOR ALL USING (public.is_admin() OR user_id = auth.uid())
  WITH CHECK (public.is_admin() OR user_id = auth.uid());

DROP POLICY IF EXISTS journal_select_policy ON public.trading_journal_entries;
CREATE POLICY journal_select_policy ON public.trading_journal_entries
  FOR SELECT USING (public.is_admin() OR user_id = auth.uid());

DROP POLICY IF EXISTS journal_modify_policy ON public.trading_journal_entries;
CREATE POLICY journal_modify_policy ON public.trading_journal_entries
  FOR ALL USING (public.is_admin() OR user_id = auth.uid())
  WITH CHECK (public.is_admin() OR user_id = auth.uid());
