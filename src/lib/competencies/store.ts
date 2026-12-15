import fs from 'fs';
import path from 'path';
import { createServerClient } from '@/lib/db/supabase-server';
import { IS_DEV_MOCK } from '@/lib/dev-mock';

export type CompetencyKey =
  | 'financial_markets'
  | 'fundamental_analysis'
  | 'technical_analysis'
  | 'portfolio_construction'
  | 'risk_management'
  | 'options'
  | 'financial_statements'
  | 'investment_thesis'
  | 'decision_making';

export type CompetencyLevel = 'not_assessed' | 'developing' | 'proficient' | 'advanced';

export interface CompetencyDefinition {
  key: CompetencyKey;
  title: string;
  description: string;
  criteriaRubric: string;
}

export interface CompetencyHistoryEntry {
  level: CompetencyLevel;
  note: string;
  evidenceRef: string | null;
  assessedBy: string;
  assessedAt: string;
}

export interface ClientCompetencyRecord {
  clientId: string;
  competencyKey: CompetencyKey;
  level: CompetencyLevel;
  note: string;
  evidenceRef: string | null;
  assessedBy: string | null;
  updatedAt: string | null;
  history: CompetencyHistoryEntry[];
}

export const COMPETENCY_CATALOG: CompetencyDefinition[] = [
  {
    key: 'financial_markets',
    title: 'Финансовые рынки и макроструктура',
    description: 'Понимание классов активов, циклов ставок ФРС, отраслевых ETF (SPDR) и рыночной ликвидности.',
    criteriaRubric: 'Уверенно различает корреляции активов и циклы рынка без смешивания ожиданий с гарантией.',
  },
  {
    key: 'fundamental_analysis',
    title: 'Фундаментальный анализ компаний',
    description: 'Оценка бизнеса по P/E, PEG, EV/EBITDA, ROIC и сравнению конкурентов.',
    criteriaRubric: 'Обосновывает оценку компании через темпы роста прибыли и качество капитала.',
  },
  {
    key: 'technical_analysis',
    title: 'Технический анализ и уровни 1H',
    description: 'Построение часовых уровней по смене цвета свечи, пробой телом vs ретест фитилём.',
    criteriaRubric: 'Корректно отмечает активные уровни поддержки/сопротивления и избегает преждевременных входов.',
  },
  {
    key: 'portfolio_construction',
    title: 'Построение портфеля',
    description: 'Баланс акций, ETF, облигаций (вкл. РК KASE) и золота, контроль концентрации HHI.',
    criteriaRubric: 'Формирует диверсифицированный портфель с учётом горизонта, валюты и ребалансировки.',
  },
  {
    key: 'risk_management',
    title: 'Управление рисками и сайзинг',
    description: 'Ограничение риска на сделку, отказ от опасного плеча, понимание просадок и корреляций.',
    criteriaRubric: 'Соблюдает лимиты убытка на сделку и рассчитывает сценарии стресс-просадки заранее.',
  },
  {
    key: 'options',
    title: 'Опционы и 0–1 DTE стратегии',
    description: 'Понимание ITM/ATM/OTM, Greeks (Delta/Gamma/Theta/Vega), фильтров ADD/VOLD и спредов.',
    criteriaRubric: 'Осознанно выбирает страйк, контролирует тета-распад и гамма-риск без ставок на удачу.',
  },
  {
    key: 'financial_statements',
    title: 'Чтение отчётности (10-K / FCF)',
    description: 'Разбор Income Statement, Balance Sheet и Cash Flow Statement, расчёт FCF и Net Debt.',
    criteriaRubric: 'Находит искажения бухгалтерской прибыли через OCF, CapEx и долговую нагрузку.',
  },
  {
    key: 'investment_thesis',
    title: 'Инвестиционный тезис (Bull/Base/Bear)',
    description: 'Формулировка проверяемых драйверов, катализаторов и условий инвалидации идеи.',
    criteriaRubric: 'Заранее фиксирует три сценария и точку выхода при сломе фундаментального тезиса.',
  },
  {
    key: 'decision_making',
    title: 'Дисциплина и принятие решений',
    description: 'Ведение журнала сделок, разбор ошибок, отсутствие FOMO и эмоциональных усреднений.',
    criteriaRubric: 'Регулярно анализирует сделки в журнале и устраняет повторяющиеся поведенческие ошибки.',
  },
];

const COMP_FILE = path.join(process.cwd(), 'data', 'dev-competencies-store.json');

const g = globalThis as unknown as {
  __ALPHA_COMPETENCIES__?: ClientCompetencyRecord[];
};

function loadDevCompetencies(): ClientCompetencyRecord[] {
  if (g.__ALPHA_COMPETENCIES__) return g.__ALPHA_COMPETENCIES__;
  try {
    if (fs.existsSync(COMP_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(COMP_FILE, 'utf8'));
      if (Array.isArray(parsed)) {
        g.__ALPHA_COMPETENCIES__ = parsed;
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  g.__ALPHA_COMPETENCIES__ = [];
  return [];
}

function saveDevCompetencies(records: ClientCompetencyRecord[]) {
  g.__ALPHA_COMPETENCIES__ = records;
  try {
    fs.mkdirSync(path.dirname(COMP_FILE), { recursive: true });
    fs.writeFileSync(COMP_FILE, JSON.stringify(records, null, 2), 'utf8');
  } catch {
    // ignore
  }
}

export async function getClientCompetencyMap(clientId: string): Promise<ClientCompetencyRecord[]> {
  let existing: ClientCompetencyRecord[] = [];

  if (IS_DEV_MOCK) {
    existing = loadDevCompetencies().filter((r) => r.clientId === clientId);
  } else {
    const supabase = await createServerClient();
    const { data } = await supabase
      .from('competency_assessments')
      .select('*')
      .eq('client_id', clientId);

    existing = (data ?? []).map((row: Record<string, unknown>) => ({
      clientId: String(row.client_id),
      competencyKey: row.competency_key as CompetencyKey,
      level: row.level as CompetencyLevel,
      note: String(row.note ?? ''),
      evidenceRef: row.evidence_ref ? String(row.evidence_ref) : null,
      assessedBy: row.assessed_by ? String(row.assessed_by) : null,
      updatedAt: row.updated_at ? String(row.updated_at) : null,
      history: Array.isArray(row.history) ? (row.history as CompetencyHistoryEntry[]) : [],
    }));
  }

  const byKey = new Map(existing.map((r) => [r.competencyKey, r]));
  // Return all 9 competencies transparently; unassessed ones remain 'not_assessed' (never arbitrary scores)
  return COMPETENCY_CATALOG.map(
    (def) =>
      byKey.get(def.key) ?? {
        clientId,
        competencyKey: def.key,
        level: 'not_assessed',
        note: '',
        evidenceRef: null,
        assessedBy: null,
        updatedAt: null,
        history: [],
      }
  );
}

export async function updateClientCompetency(params: {
  clientId: string;
  competencyKey: CompetencyKey;
  level: CompetencyLevel;
  note: string;
  evidenceRef?: string | null;
  assessedBy: string;
}): Promise<ClientCompetencyRecord> {
  const now = new Date().toISOString();
  const entry: CompetencyHistoryEntry = {
    level: params.level,
    note: params.note,
    evidenceRef: params.evidenceRef ?? null,
    assessedBy: params.assessedBy,
    assessedAt: now,
  };

  if (IS_DEV_MOCK) {
    const all = loadDevCompetencies();
    const idx = all.findIndex(
      (r) => r.clientId === params.clientId && r.competencyKey === params.competencyKey
    );
    const prevHistory = idx !== -1 ? all[idx].history : [];
    const updated: ClientCompetencyRecord = {
      clientId: params.clientId,
      competencyKey: params.competencyKey,
      level: params.level,
      note: params.note,
      evidenceRef: params.evidenceRef ?? null,
      assessedBy: params.assessedBy,
      updatedAt: now,
      history: [entry, ...prevHistory],
    };
    if (idx !== -1) all[idx] = updated;
    else all.push(updated);
    saveDevCompetencies(all);
    return updated;
  }

  const supabase = await createServerClient();
  const { data: prev } = await supabase
    .from('competency_assessments')
    .select('history')
    .eq('client_id', params.clientId)
    .eq('competency_key', params.competencyKey)
    .maybeSingle();

  const prevHistory = Array.isArray(prev?.history) ? (prev.history as CompetencyHistoryEntry[]) : [];
  const nextHistory = [entry, ...prevHistory];

  const { error } = await supabase.from('competency_assessments').upsert(
    {
      client_id: params.clientId,
      competency_key: params.competencyKey,
      level: params.level,
      note: params.note,
      evidence_ref: params.evidenceRef ?? null,
      assessed_by: params.assessedBy,
      updated_at: now,
      history: nextHistory,
    },
    { onConflict: 'client_id,competency_key' }
  );

  if (error) throw new Error(error.message);

  return {
    clientId: params.clientId,
    competencyKey: params.competencyKey,
    level: params.level,
    note: params.note,
    evidenceRef: params.evidenceRef ?? null,
    assessedBy: params.assessedBy,
    updatedAt: now,
    history: nextHistory,
  };
}
