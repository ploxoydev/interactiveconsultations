/**
 * PHASE 7 ARCHITECTURAL BOUNDARY — Multi-Consultant & Organization Readiness
 *
 * Extends existing `'admin' | 'client'` roles with future team capability checks
 * without altering existing authentication flows or adding premature billing.
 */

export type TeamRole =
  | 'admin'
  | 'consultant'
  | 'research_analyst'
  | 'assistant_consultant'
  | 'portfolio_analyst'
  | 'client';

export type PlatformCapability =
  | 'manage_clients'
  | 'host_live_session'
  | 'edit_private_notes'
  | 'review_assignments'
  | 'assess_competencies'
  | 'publish_research_materials'
  | 'analyze_portfolios'
  | 'manage_organization'
  | 'submit_assignments';

const ROLE_CAPABILITIES: Record<TeamRole, Set<PlatformCapability>> = {
  admin: new Set([
    'manage_clients',
    'host_live_session',
    'edit_private_notes',
    'review_assignments',
    'assess_competencies',
    'publish_research_materials',
    'analyze_portfolios',
    'manage_organization',
  ]),
  consultant: new Set([
    'manage_clients',
    'host_live_session',
    'edit_private_notes',
    'review_assignments',
    'assess_competencies',
    'publish_research_materials',
    'analyze_portfolios',
  ]),
  research_analyst: new Set([
    'publish_research_materials',
    'analyze_portfolios',
  ]),
  assistant_consultant: new Set([
    'manage_clients',
    'review_assignments',
    'publish_research_materials',
  ]),
  portfolio_analyst: new Set([
    'analyze_portfolios',
    'publish_research_materials',
  ]),
  client: new Set(['submit_assignments']),
};

export function hasCapability(role: TeamRole | string | null | undefined, cap: PlatformCapability): boolean {
  if (!role || !(role in ROLE_CAPABILITIES)) return false;
  return ROLE_CAPABILITIES[role as TeamRole].has(cap);
}

export interface OrganizationRef {
  id: string;
  name: string;
  planTier: 'private_practice' | 'team' | 'enterprise';
  maxClientsSoftLimit: number;
}
