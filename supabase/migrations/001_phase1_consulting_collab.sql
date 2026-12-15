-- ============================================================
-- ALPHA INVEST — Phase 1 Additive Migration
-- Extends existing schema with Consulting & Collaboration tables
-- Preserves all existing records & enforces client isolation via RLS
-- ============================================================

-- 1. Extend live_sessions with collaboration modes & persistent workspace state
ALTER TABLE live_sessions
  ADD COLUMN IF NOT EXISTS mode TEXT NOT NULL DEFAULT 'presenter'
    CHECK (mode IN ('presenter', 'collaborative', 'independent')),
  ADD COLUMN IF NOT EXISTS workspace_state JSONB NOT NULL DEFAULT '{}';

-- Allow session participants (client & host) to read/write session updates where permitted
DROP POLICY IF EXISTS sessions_participant_update ON live_sessions;
CREATE POLICY sessions_participant_update ON live_sessions
  FOR UPDATE
  USING (host_id = auth.uid() OR client_id = auth.uid() OR is_admin());

-- Allow authenticated participants to insert live events into their own sessions
DROP POLICY IF EXISTS events_participant_insert ON live_events;
CREATE POLICY events_participant_insert ON live_events
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM live_sessions
      WHERE live_sessions.id = live_events.session_id
        AND (live_sessions.host_id = auth.uid() OR live_sessions.client_id = auth.uid() OR is_admin())
    )
  );

-- 2. Consultation Materials Library
CREATE TABLE IF NOT EXISTS materials (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL CHECK (category IN (
    'fundamentals', 'equity_research', 'portfolio', 'options',
    'technical_analysis', 'fundamental_analysis', 'risk_management', 'markets'
  )),
  kind TEXT NOT NULL CHECK (kind IN (
    'pdf', 'presentation', 'image', 'spreadsheet', 'report', 'link', 'video', 'exercise'
  )),
  url TEXT NOT NULL DEFAULT '',
  created_by UUID NOT NULL REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS client_material_access (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  material_id UUID NOT NULL REFERENCES materials(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  assigned_by UUID NOT NULL REFERENCES profiles(id),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(material_id, client_id)
);

-- 3. Practical Assignments & Client Submissions
CREATE TABLE IF NOT EXISTS assignments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  consultant_id UUID NOT NULL REFERENCES profiles(id),
  title TEXT NOT NULL,
  instructions TEXT NOT NULL DEFAULT '',
  deliverable_type TEXT NOT NULL DEFAULT 'analysis'
    CHECK (deliverable_type IN ('analysis', 'portfolio', 'options', 'spreadsheet', 'file', 'exercise')),
  due_date TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'submitted', 'revision_requested', 'completed')),
  feedback TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS submissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  assignment_id UUID NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL DEFAULT '',
  attachment_url TEXT,
  tool_snapshot JSONB,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Shared Consultation Whiteboard & Portfolio Scenarios (per client / session)
CREATE TABLE IF NOT EXISTS workspace_snapshots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID REFERENCES live_sessions(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('shared_notes', 'whiteboard', 'portfolio_scenario', 'chart_annotations')),
  payload JSONB NOT NULL DEFAULT '{}',
  updated_by UUID REFERENCES profiles(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- ROW LEVEL SECURITY (Strict Client Data Isolation)
-- ============================================================
ALTER TABLE materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_material_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_snapshots ENABLE ROW LEVEL SECURITY;

-- Private admin notes (preserve strict admin isolation)
DROP POLICY IF EXISTS admin_notes_admin_only ON admin_notes;
CREATE POLICY admin_notes_admin_only ON admin_notes
  FOR ALL USING (is_admin() AND admin_id = auth.uid());

-- Client personal module notes
DROP POLICY IF EXISTS notes_owner_all ON notes;
CREATE POLICY notes_owner_all ON notes
  FOR ALL USING (user_id = auth.uid() OR is_admin());

-- Materials: admin full access; clients see only materials assigned to them
DROP POLICY IF EXISTS materials_select ON materials;
CREATE POLICY materials_select ON materials FOR SELECT
  USING (
    is_admin() OR EXISTS (
      SELECT 1 FROM client_material_access cma
      WHERE cma.material_id = materials.id AND cma.client_id = auth.uid()
    )
  );
DROP POLICY IF EXISTS materials_admin_all ON materials;
CREATE POLICY materials_admin_all ON materials FOR ALL USING (is_admin());

DROP POLICY IF EXISTS cma_select ON client_material_access;
CREATE POLICY cma_select ON client_material_access FOR SELECT
  USING (client_id = auth.uid() OR is_admin());
DROP POLICY IF EXISTS cma_admin_all ON client_material_access;
CREATE POLICY cma_admin_all ON client_material_access FOR ALL USING (is_admin());

-- Assignments & Submissions: strict own-client read/submit; consultant review
DROP POLICY IF EXISTS assignments_select ON assignments;
CREATE POLICY assignments_select ON assignments FOR SELECT
  USING (client_id = auth.uid() OR is_admin());
DROP POLICY IF EXISTS assignments_admin_all ON assignments;
CREATE POLICY assignments_admin_all ON assignments FOR ALL USING (is_admin());

DROP POLICY IF EXISTS submissions_select ON submissions;
CREATE POLICY submissions_select ON submissions FOR SELECT
  USING (client_id = auth.uid() OR is_admin());
DROP POLICY IF EXISTS submissions_client_insert ON submissions;
CREATE POLICY submissions_client_insert ON submissions FOR INSERT
  WITH CHECK (client_id = auth.uid());
DROP POLICY IF EXISTS submissions_admin_all ON submissions;
CREATE POLICY submissions_admin_all ON submissions FOR ALL USING (is_admin());

-- Workspace snapshots: shared between client and consultant/admin
DROP POLICY IF EXISTS workspace_snapshots_select ON workspace_snapshots;
CREATE POLICY workspace_snapshots_select ON workspace_snapshots FOR SELECT
  USING (client_id = auth.uid() OR is_admin());
DROP POLICY IF EXISTS workspace_snapshots_write ON workspace_snapshots;
CREATE POLICY workspace_snapshots_write ON workspace_snapshots FOR ALL
  USING (client_id = auth.uid() OR is_admin());
