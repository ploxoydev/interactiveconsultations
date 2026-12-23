-- ============================================================
-- Migration 004: Persistent Storage for Portfolio, Market Lab,
-- Free TA Course, Journal Scouting/Snapshots & Screenshots
-- ============================================================

-- 1. Real Portfolio Tracker positions
CREATE TABLE IF NOT EXISTS portfolio_positions (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  symbol TEXT NOT NULL,
  shares NUMERIC NOT NULL CHECK (shares > 0),
  avg_price NUMERIC NOT NULL CHECK (avg_price > 0),
  sector TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_portfolio_positions_user ON portfolio_positions(user_id);

-- 2. Market Lab user state (levels per symbol, watchlist, chart prefs)
CREATE TABLE IF NOT EXISTS market_lab_state (
  user_id UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  levels_by_symbol JSONB NOT NULL DEFAULT '{}'::jsonb,
  watchlist JSONB NOT NULL DEFAULT '[]'::jsonb,
  prefs JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Free TA course config (edited in /admin/ta-course)
CREATE TABLE IF NOT EXISTS ta_course_config (
  id TEXT PRIMARY KEY,
  course_data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Free TA course progress per user
CREATE TABLE IF NOT EXISTS ta_course_progress (
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  module_id TEXT NOT NULL,
  answers JSONB NOT NULL DEFAULT '{}'::jsonb,
  score_pct INT NOT NULL DEFAULT 0,
  passed BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, module_id)
);
CREATE INDEX IF NOT EXISTS idx_ta_progress_user ON ta_course_progress(user_id);

-- 5. Journal Scouting Ideas (Watchlist / Trade Plans)
CREATE TABLE IF NOT EXISTS journal_scouting_ideas (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  symbol TEXT NOT NULL,
  direction TEXT NOT NULL DEFAULT 'long' CHECK (direction IN ('long', 'short')),
  entry TEXT NOT NULL DEFAULT '',
  stop TEXT NOT NULL DEFAULT '',
  target TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'watching',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_scouting_user ON journal_scouting_ideas(user_id);

-- 6. Journal Mark-to-Market Snapshots
CREATE TABLE IF NOT EXISTS journal_equity_snapshots (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  snapshot_date DATE NOT NULL,
  equity NUMERIC NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_snapshots_user ON journal_equity_snapshots(user_id, snapshot_date);

-- 7. Optional screenshot & consultant comment columns on trading_journal_entries
ALTER TABLE trading_journal_entries
  ADD COLUMN IF NOT EXISTS screenshot_url TEXT,
  ADD COLUMN IF NOT EXISTS consultant_comment TEXT;

-- Enable RLS
ALTER TABLE portfolio_positions ENABLE ROW LEVEL SECURITY;
ALTER TABLE market_lab_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE ta_course_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE ta_course_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE journal_scouting_ideas ENABLE ROW LEVEL SECURITY;
ALTER TABLE journal_equity_snapshots ENABLE ROW LEVEL SECURITY;

-- Policies (own rows or admin)
DROP POLICY IF EXISTS portfolio_positions_own ON portfolio_positions;
CREATE POLICY portfolio_positions_own ON portfolio_positions FOR ALL
  USING (user_id = auth.uid() OR is_admin())
  WITH CHECK (user_id = auth.uid() OR is_admin());

DROP POLICY IF EXISTS market_lab_state_own ON market_lab_state;
CREATE POLICY market_lab_state_own ON market_lab_state FOR ALL
  USING (user_id = auth.uid() OR is_admin())
  WITH CHECK (user_id = auth.uid() OR is_admin());

DROP POLICY IF EXISTS ta_course_config_read ON ta_course_config;
CREATE POLICY ta_course_config_read ON ta_course_config FOR SELECT
  USING (true);

DROP POLICY IF EXISTS ta_course_config_admin ON ta_course_config;
CREATE POLICY ta_course_config_admin ON ta_course_config FOR ALL
  USING (is_admin())
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS ta_course_progress_own ON ta_course_progress;
CREATE POLICY ta_course_progress_own ON ta_course_progress FOR ALL
  USING (user_id = auth.uid() OR is_admin())
  WITH CHECK (user_id = auth.uid() OR is_admin());

DROP POLICY IF EXISTS journal_scouting_own ON journal_scouting_ideas;
CREATE POLICY journal_scouting_own ON journal_scouting_ideas FOR ALL
  USING (user_id = auth.uid() OR is_admin())
  WITH CHECK (user_id = auth.uid() OR is_admin());

DROP POLICY IF EXISTS journal_snapshots_own ON journal_equity_snapshots;
CREATE POLICY journal_snapshots_own ON journal_equity_snapshots FOR ALL
  USING (user_id = auth.uid() OR is_admin())
  WITH CHECK (user_id = auth.uid() OR is_admin());
