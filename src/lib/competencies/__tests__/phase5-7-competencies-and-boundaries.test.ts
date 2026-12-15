import fs from 'fs';
import path from 'path';
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';

vi.mock('@/lib/dev-mock', async () => {
  const actual = await vi.importActual<typeof import('@/lib/dev-mock')>('@/lib/dev-mock');
  return {
    ...actual,
    IS_DEV_MOCK: true,
  };
});

import {
  COMPETENCY_CATALOG,
  getClientCompetencyMap,
  updateClientCompetency,
} from '@/lib/competencies/store';
import { getResearchSummaryProvider } from '@/lib/ai/boundaries';
import { hasCapability } from '@/lib/platform/tenancy';

const COMP_FILE = path.join(process.cwd(), 'data', 'dev-competencies-store.json');
let backupComp: string | null = null;

beforeAll(() => {
  if (fs.existsSync(COMP_FILE)) backupComp = fs.readFileSync(COMP_FILE, 'utf8');
});

afterAll(() => {
  if (backupComp !== null) {
    fs.writeFileSync(COMP_FILE, backupComp, 'utf8');
  } else if (fs.existsSync(COMP_FILE)) {
    fs.unlinkSync(COMP_FILE);
  }
});

describe('Phase 5 Client Competency Map', () => {
  it('initializes all 9 competencies transparently as not_assessed without arbitrary scores', async () => {
    expect(COMPETENCY_CATALOG).toHaveLength(9);
    const map = await getClientCompetencyMap('fresh-client-001');
    expect(map).toHaveLength(9);
    expect(map.every((r) => r.level === 'not_assessed')).toBe(true);
    expect(map.every((r) => r.history.length === 0)).toBe(true);
  });

  it('persists consultant competency evaluations with immutable assessment history', async () => {
    await updateClientCompetency({
      clientId: 'client-comp-test',
      competencyKey: 'options',
      level: 'developing',
      note: 'Освоил базовые ITM/ATM/OTM и Greeks',
      assessedBy: 'Администратор',
    });

    const updated = await updateClientCompetency({
      clientId: 'client-comp-test',
      competencyKey: 'options',
      level: 'proficient',
      note: 'Уверенно строит уровни 1H и использует фильтр ADD/VOLD',
      assessedBy: 'Администратор',
    });

    expect(updated.level).toBe('proficient');
    expect(updated.history).toHaveLength(2);
    expect(updated.history[0].level).toBe('proficient');
    expect(updated.history[1].level).toBe('developing');
  });
});

describe('Phase 6–7 AI Boundary & Multi-Consultant RBAC Matrix', () => {
  it('keeps AI assistant strictly deferred without fake answers', async () => {
    const provider = getResearchSummaryProvider();
    expect(provider.isConfigured).toBe(false);
    const res = await provider.summarize({
      task: 'financial_report_summary',
      symbol: 'AAPL',
      contextData: {},
      locale: 'ru',
    });
    expect(res.status).toBe('deferred_no_provider');
    expect(res.summaryText).toBeNull();
  });

  it('enforces capability boundaries across future team roles', () => {
    expect(hasCapability('admin', 'manage_organization')).toBe(true);
    expect(hasCapability('consultant', 'host_live_session')).toBe(true);
    expect(hasCapability('consultant', 'manage_organization')).toBe(false);
    expect(hasCapability('research_analyst', 'publish_research_materials')).toBe(true);
    expect(hasCapability('research_analyst', 'edit_private_notes')).toBe(false);
    expect(hasCapability('client', 'submit_assignments')).toBe(true);
    expect(hasCapability('client', 'assess_competencies')).toBe(false);
  });
});
