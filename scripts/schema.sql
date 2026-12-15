-- ============================================================
-- АЛЬФА Investment Platform — Database Schema
-- Supabase / PostgreSQL
-- ============================================================

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- PROFILES
-- ============================================================
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'client' CHECK (role IN ('admin', 'client')),
  active_session TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMPTZ
);

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS full_name TEXT NOT NULL DEFAULT '';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'client';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS active_session TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMPTZ;

-- ============================================================
-- TOPICS
-- ============================================================
CREATE TABLE IF NOT EXISTS topics (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  "order" INT NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT false
);

-- ============================================================
-- MODULES
-- ============================================================
CREATE TABLE IF NOT EXISTS modules (
  id TEXT PRIMARY KEY,
  topic_id TEXT NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  "order" INT NOT NULL DEFAULT 0,
  summary TEXT NOT NULL DEFAULT '',
  estimated_minutes INT NOT NULL DEFAULT 15,
  UNIQUE(topic_id, slug)
);

-- ============================================================
-- ENTITLEMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS entitlements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  topic_id TEXT NOT NULL,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ,
  granted_by UUID NOT NULL REFERENCES profiles(id),
  UNIQUE(user_id, topic_id)
);

CREATE INDEX IF NOT EXISTS idx_entitlements_user ON entitlements(user_id);
CREATE INDEX IF NOT EXISTS idx_entitlements_topic ON entitlements(topic_id);

-- ============================================================
-- MODULE PROGRESS
-- ============================================================
CREATE TABLE IF NOT EXISTS module_progress (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  module_id TEXT NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'done')),
  completed_at TIMESTAMPTZ,
  last_block_id TEXT,
  UNIQUE(user_id, module_id)
);

CREATE INDEX IF NOT EXISTS idx_progress_user ON module_progress(user_id);

-- ============================================================
-- INTERACTIVE RESULTS
-- ============================================================
CREATE TABLE IF NOT EXISTS interactive_results (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  module_id TEXT NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
  widget_key TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}',
  score NUMERIC,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_results_user_module ON interactive_results(user_id, module_id);

-- ============================================================
-- LIVE SESSIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS live_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  host_id UUID NOT NULL REFERENCES profiles(id),
  client_id UUID NOT NULL REFERENCES profiles(id),
  topic_id TEXT NOT NULL REFERENCES topics(id),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'ended')),
  current_module_id TEXT REFERENCES modules(id),
  current_block_id TEXT,
  state JSONB NOT NULL DEFAULT '{}',
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at TIMESTAMPTZ,
  -- Max 2 active sessions per host
  CONSTRAINT max_active_sessions CHECK (status = 'ended' OR true)
);

CREATE INDEX IF NOT EXISTS idx_sessions_host ON live_sessions(host_id) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_sessions_client ON live_sessions(client_id) WHERE status = 'active';

-- ============================================================
-- LIVE EVENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS live_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL REFERENCES live_sessions(id) ON DELETE CASCADE,
  actor TEXT NOT NULL CHECK (actor IN ('host', 'client')),
  type TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_events_session ON live_events(session_id, created_at DESC);

-- ============================================================
-- MARKET SNAPSHOTS
-- ============================================================
CREATE TABLE IF NOT EXISTS market_snapshots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  symbol TEXT NOT NULL,
  as_of TIMESTAMPTZ NOT NULL,
  price NUMERIC NOT NULL,
  change_pct NUMERIC NOT NULL DEFAULT 0,
  fundamentals JSONB NOT NULL DEFAULT '{}',
  source TEXT NOT NULL DEFAULT 'fmp',
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(symbol, as_of)
);

CREATE INDEX IF NOT EXISTS idx_snapshots_symbol ON market_snapshots(symbol, fetched_at DESC);

-- ============================================================
-- HISTORICAL SERIES
-- ============================================================
CREATE TABLE IF NOT EXISTS historical_series (
  symbol TEXT NOT NULL,
  date DATE NOT NULL,
  open NUMERIC NOT NULL,
  high NUMERIC NOT NULL,
  low NUMERIC NOT NULL,
  close NUMERIC NOT NULL,
  adj_close NUMERIC NOT NULL,
  PRIMARY KEY (symbol, date)
);

-- ============================================================
-- AUDIT LOG
-- ============================================================
CREATE TABLE IF NOT EXISTS audit_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  actor_id UUID NOT NULL REFERENCES profiles(id),
  action TEXT NOT NULL,
  target_id TEXT,
  meta JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_actor ON audit_log(actor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_action ON audit_log(action, created_at DESC);

-- ============================================================
-- NOTES (client personal notes per module)
-- ============================================================
CREATE TABLE IF NOT EXISTS notes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  module_id TEXT NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
  text TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, module_id)
);

-- ============================================================
-- ADMIN NOTES (consultant private notes per client)
-- ============================================================
CREATE TABLE IF NOT EXISTS admin_notes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  admin_id UUID NOT NULL REFERENCES profiles(id),
  client_id UUID NOT NULL REFERENCES profiles(id),
  text TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(admin_id, client_id)
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE entitlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE module_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE interactive_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE live_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE live_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE market_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE historical_series ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_notes ENABLE ROW LEVEL SECURITY;

-- Helper function: check if user is admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Helper function: check entitlement for a topic
CREATE OR REPLACE FUNCTION has_entitlement(topic TEXT)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM entitlements
    WHERE user_id = auth.uid()
      AND (topic_id = topic OR topic_id = 'bundle')
      AND (expires_at IS NULL OR expires_at > now())
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- PROFILES: users see own profile; admin sees all
DROP POLICY IF EXISTS profiles_select ON profiles;
CREATE POLICY profiles_select ON profiles FOR SELECT
  USING (id = auth.uid() OR is_admin());

DROP POLICY IF EXISTS profiles_update ON profiles;
CREATE POLICY profiles_update ON profiles FOR UPDATE
  USING (id = auth.uid() OR is_admin());

-- TOPICS: published topics visible to all authenticated users (locked in UI until entitled)
DROP POLICY IF EXISTS topics_select ON topics;
CREATE POLICY topics_select ON topics FOR SELECT
  USING (
    published = true
    OR is_admin()
    OR has_entitlement(id)
  );

DROP POLICY IF EXISTS topics_admin_all ON topics;
CREATE POLICY topics_admin_all ON topics FOR ALL
  USING (is_admin());

-- MODULES: visible if user has entitlement for the topic
DROP POLICY IF EXISTS modules_select ON modules;
CREATE POLICY modules_select ON modules FOR SELECT
  USING (
    is_admin()
    OR has_entitlement(topic_id)
  );

DROP POLICY IF EXISTS modules_admin_all ON modules;
CREATE POLICY modules_admin_all ON modules FOR ALL
  USING (is_admin());

-- ENTITLEMENTS: users see their own; admin manages all
DROP POLICY IF EXISTS entitlements_select ON entitlements;
CREATE POLICY entitlements_select ON entitlements FOR SELECT
  USING (user_id = auth.uid() OR is_admin());

DROP POLICY IF EXISTS entitlements_admin_all ON entitlements;
CREATE POLICY entitlements_admin_all ON entitlements FOR ALL
  USING (is_admin());

-- MODULE PROGRESS: own rows only; admin reads all
DROP POLICY IF EXISTS progress_select ON module_progress;
CREATE POLICY progress_select ON module_progress FOR SELECT
  USING (user_id = auth.uid() OR is_admin());

DROP POLICY IF EXISTS progress_insert ON module_progress;
CREATE POLICY progress_insert ON module_progress FOR INSERT
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS progress_update ON module_progress;
CREATE POLICY progress_update ON module_progress FOR UPDATE
  USING (user_id = auth.uid());

-- INTERACTIVE RESULTS: own rows only; admin reads all
DROP POLICY IF EXISTS results_select ON interactive_results;
CREATE POLICY results_select ON interactive_results FOR SELECT
  USING (user_id = auth.uid() OR is_admin());

DROP POLICY IF EXISTS results_insert ON interactive_results;
CREATE POLICY results_insert ON interactive_results FOR INSERT
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS results_update ON interactive_results;
CREATE POLICY results_update ON interactive_results FOR UPDATE
  USING (user_id = auth.uid());

-- LIVE SESSIONS: host and client see their sessions; admin sees all
DROP POLICY IF EXISTS sessions_select ON live_sessions;
CREATE POLICY sessions_select ON live_sessions FOR SELECT
  USING (host_id = auth.uid() OR client_id = auth.uid() OR is_admin());

DROP POLICY IF EXISTS sessions_admin_all ON live_sessions;
CREATE POLICY sessions_admin_all ON live_sessions FOR ALL
  USING (is_admin());

-- LIVE EVENTS: visible to session participants
DROP POLICY IF EXISTS events_select ON live_events;
CREATE POLICY events_select ON live_events FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM live_sessions
      WHERE live_sessions.id = live_events.session_id
        AND (host_id = auth.uid() OR client_id = auth.uid())
    )
    OR is_admin()
  );

DROP POLICY IF EXISTS events_insert ON live_events;
CREATE POLICY events_insert ON live_events FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM live_sessions
      WHERE live_sessions.id = live_events.session_id
        AND (host_id = auth.uid() OR client_id = auth.uid())
        AND status = 'active'
    )
  );

-- MARKET SNAPSHOTS: readable by all authenticated
DROP POLICY IF EXISTS snapshots_select ON market_snapshots;
CREATE POLICY snapshots_select ON market_snapshots FOR SELECT
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS snapshots_admin_all ON market_snapshots;
CREATE POLICY snapshots_admin_all ON market_snapshots FOR ALL
  USING (is_admin());

-- HISTORICAL SERIES: readable by all authenticated
DROP POLICY IF EXISTS historical_select ON historical_series;
CREATE POLICY historical_select ON historical_series FOR SELECT
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS historical_admin_all ON historical_series;
CREATE POLICY historical_admin_all ON historical_series FOR ALL
  USING (is_admin());

-- AUDIT LOG: admin only
DROP POLICY IF EXISTS audit_admin ON audit_log;
CREATE POLICY audit_admin ON audit_log FOR ALL
  USING (is_admin());

-- NOTES: own only; admin reads all
DROP POLICY IF EXISTS notes_select ON notes;
CREATE POLICY notes_select ON notes FOR SELECT
  USING (user_id = auth.uid() OR is_admin());

DROP POLICY IF EXISTS notes_insert ON notes;
CREATE POLICY notes_insert ON notes FOR INSERT
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS notes_update ON notes;
CREATE POLICY notes_update ON notes FOR UPDATE
  USING (user_id = auth.uid());

-- ADMIN NOTES: admin only
DROP POLICY IF EXISTS admin_notes_all ON admin_notes;
CREATE POLICY admin_notes_all ON admin_notes FOR ALL
  USING (is_admin());

-- ============================================================
-- FUNCTION: enforce max 2 active sessions per host
-- ============================================================
CREATE OR REPLACE FUNCTION check_max_active_sessions()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'active' THEN
    IF (SELECT COUNT(*) FROM live_sessions WHERE host_id = NEW.host_id AND status = 'active') >= 2 THEN
      RAISE EXCEPTION 'Maximum 2 active sessions per host';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_max_sessions ON live_sessions;
CREATE TRIGGER trg_max_sessions
  BEFORE INSERT ON live_sessions
  FOR EACH ROW
  EXECUTE FUNCTION check_max_active_sessions();

-- ============================================================
-- FUNCTION: auto-update updated_at
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_results_updated_at ON interactive_results;
CREATE TRIGGER trg_results_updated_at
  BEFORE UPDATE ON interactive_results
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS trg_notes_updated_at ON notes;
CREATE TRIGGER trg_notes_updated_at
  BEFORE UPDATE ON notes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS trg_admin_notes_updated_at ON admin_notes;
CREATE TRIGGER trg_admin_notes_updated_at
  BEFORE UPDATE ON admin_notes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- FUNCTION: auto-create profile on Supabase Auth signup
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    LOWER(NEW.email),
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    CASE
      WHEN LOWER(NEW.email) = 'voorhiz6@gmail.com' THEN 'admin'
      ELSE 'client'
    END
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = CASE
      WHEN public.profiles.full_name = '' THEN EXCLUDED.full_name
      ELSE public.profiles.full_name
    END;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
