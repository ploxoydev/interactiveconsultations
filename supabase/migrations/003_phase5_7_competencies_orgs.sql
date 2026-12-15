-- ============================================================
-- ALPHA INVEST — Phase 5–7 Additive Migration
-- Competency Map + Multi-Consultant Organizations Readiness
-- ============================================================

CREATE TABLE IF NOT EXISTS public.competency_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  competency_key TEXT NOT NULL CHECK (competency_key IN (
    'financial_markets',
    'fundamental_analysis',
    'technical_analysis',
    'portfolio_construction',
    'risk_management',
    'options',
    'financial_statements',
    'investment_thesis',
    'decision_making'
  )),
  level TEXT NOT NULL DEFAULT 'not_assessed' CHECK (level IN ('not_assessed', 'developing', 'proficient', 'advanced')),
  note TEXT NOT NULL DEFAULT '',
  evidence_ref TEXT,
  assessed_by TEXT,
  history JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (client_id, competency_key)
);

CREATE TABLE IF NOT EXISTS public.organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  plan_tier TEXT NOT NULL DEFAULT 'private_practice' CHECK (plan_tier IN ('private_practice', 'team', 'enterprise')),
  owner_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.organization_members (
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  team_role TEXT NOT NULL DEFAULT 'consultant' CHECK (
    team_role IN ('admin', 'consultant', 'research_analyst', 'assistant_consultant', 'portfolio_analyst', 'client')
  ),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (organization_id, user_id)
);

ALTER TABLE public.competency_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS competency_select_policy ON public.competency_assessments;
CREATE POLICY competency_select_policy ON public.competency_assessments
  FOR SELECT USING (public.is_admin() OR client_id = auth.uid());

DROP POLICY IF EXISTS competency_admin_write_policy ON public.competency_assessments;
CREATE POLICY competency_admin_write_policy ON public.competency_assessments
  FOR ALL USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS org_select_policy ON public.organizations;
CREATE POLICY org_select_policy ON public.organizations
  FOR SELECT USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.organization_members om
      WHERE om.organization_id = id AND om.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS org_members_select_policy ON public.organization_members;
CREATE POLICY org_members_select_policy ON public.organization_members
  FOR SELECT USING (public.is_admin() OR user_id = auth.uid());
