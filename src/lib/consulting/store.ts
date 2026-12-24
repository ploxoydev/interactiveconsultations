/**
 * Consulting CRM & Collaborative Data Store
 * Persists Consultant Private Notes, Assigned Materials, Assignments & Submissions.
 * - Production (!IS_DEV_MOCK): reads/writes via Supabase PostgreSQL with RLS.
 * - Dev mock mode (IS_DEV_MOCK): persists to data/dev-consulting-store.json + globalThis.
 */
import fs from 'fs';
import path from 'path';
import { createServerClient } from '@/lib/db/supabase-server';
import { createAdminClient } from '@/lib/db/admin';
import { IS_DEV_MOCK, MOCK_ADMIN, MOCK_CLIENT } from '@/lib/dev-mock';
import type {
  AdminNote,
  AssignmentItem,
  AssignmentStatus,
  DeliverableType,
  MaterialCategory,
  MaterialItem,
  MaterialKind,
  SubmissionItem,
} from '@/types';

interface DevConsultingState {
  adminNotes: AdminNote[];
  materials: MaterialItem[];
  assignments: AssignmentItem[];
  submissions: SubmissionItem[];
}

const STORE_FILE = path.join(process.cwd(), 'data', 'dev-consulting-store.json');

const SEED_MATERIALS: MaterialItem[] = [
  {
    id: 'mat-001',
    title: 'Чек-лист фундаментального разбора отчёта 10-K',
    description: 'Пошаговая методика анализа выручки, валовой маржи, долговой нагрузки Debt/EBITDA и свободного денежного потока (FCF).',
    category: 'fundamental_analysis',
    kind: 'report',
    url: '/app/screener',
    created_by: MOCK_ADMIN.id,
    created_at: '2026-11-20T10:00:00.000Z',
    assigned_client_ids: [MOCK_CLIENT.id],
  },
  {
    id: 'mat-002',
    title: 'Дейтрейдинг опционами 0–1 DTE: методичка по уровням 1H и сетапам',
    description: 'Правила смены цвета на часовых свечах, пробой телом vs ретест хвостами, фильтр ADD/VOLD.',
    category: 'options',
    kind: 'presentation',
    url: '/app/optsionniy-treyding/postroenie-urovney-1h',
    created_by: MOCK_ADMIN.id,
    created_at: '2026-11-23T12:00:00.000Z',
    assigned_client_ids: [MOCK_CLIENT.id],
  },
  {
    id: 'mat-003',
    title: 'Модель распределения капитала: USD + облигации РК (KASE 21–23%)',
    description: 'Калькулятор-симулятор портфеля с ежемесячными купонными выплатами и ребалансировкой.',
    category: 'portfolio',
    kind: 'spreadsheet',
    url: '/app/portfolio',
    created_by: MOCK_ADMIN.id,
    created_at: '2026-11-24T09:00:00.000Z',
    assigned_client_ids: [MOCK_CLIENT.id],
  },
];

const SEED_ASSIGNMENTS: AssignmentItem[] = [
  {
    id: 'asg-001',
    client_id: MOCK_CLIENT.id,
    consultant_id: MOCK_ADMIN.id,
    title: 'Сравнительный анализ NVDA vs AMD по P/E, PEG и FCF',
    instructions:
      'Откройте Фундаментальный скринер, сравните NVDA и AMD по мультипликаторам P/E, PEG, Debt/EBITDA и свободному кэшу (FCF). Опишите тезис на 3–5 предложений: какая бумага выглядит привлекательнее по соотношению цена/рост?',
    deliverable_type: 'analysis',
    due_date: null,
    status: 'pending',
    feedback: null,
    created_at: '2026-12-01T09:00:00.000Z',
    updated_at: '2026-12-01T09:00:00.000Z',
  },
  {
    id: 'asg-002',
    client_id: MOCK_CLIENT.id,
    consultant_id: MOCK_ADMIN.id,
    title: 'Построить защищённый портфель на 5 лет',
    instructions:
      'Сформируйте портфель в Конструкторе портфеля с комбинацией широкого рынка США, золота (GLD) и облигаций (Treasuries / Бонды РК 22%). Приложите целевые доли и обоснуйте выбор на просадке.',
    deliverable_type: 'portfolio',
    due_date: null,
    status: 'pending',
    feedback: null,
    created_at: '2026-12-02T11:00:00.000Z',
    updated_at: '2026-12-02T11:00:00.000Z',
  },
];

const g = globalThis as unknown as { __ALPHA_CONSULTING_DEV__?: DevConsultingState };

function loadDevStore(): DevConsultingState {
  if (g.__ALPHA_CONSULTING_DEV__) return g.__ALPHA_CONSULTING_DEV__;

  try {
    if (fs.existsSync(STORE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8')) as DevConsultingState;
      g.__ALPHA_CONSULTING_DEV__ = {
        adminNotes: parsed.adminNotes || [],
        materials: parsed.materials || SEED_MATERIALS,
        assignments: parsed.assignments || SEED_ASSIGNMENTS,
        submissions: parsed.submissions || [],
      };
      return g.__ALPHA_CONSULTING_DEV__;
    }
  } catch {
    // fallback to seed state
  }

  g.__ALPHA_CONSULTING_DEV__ = {
    adminNotes: [
      {
        admin_id: MOCK_ADMIN.id,
        client_id: MOCK_CLIENT.id,
        text: 'Цель клиента: собрать консервативно-умеренный портфель в USD + купонный поток KASE, изучить риск-менеджмент 0–1 DTE опционов.',
        updated_at: '2026-12-01T10:00:00.000Z',
      },
    ],
    materials: [...SEED_MATERIALS],
    assignments: [...SEED_ASSIGNMENTS],
    submissions: [],
  };
  saveDevStore(g.__ALPHA_CONSULTING_DEV__);
  return g.__ALPHA_CONSULTING_DEV__;
}

function saveDevStore(state: DevConsultingState): void {
  try {
    fs.mkdirSync(path.dirname(STORE_FILE), { recursive: true });
    fs.writeFileSync(STORE_FILE, JSON.stringify(state, null, 2), 'utf8');
  } catch {
    // non-fatal in read-only env
  }
}

// ── Admin Private Notes ──────────────────────────────────────

export async function getAdminNote(adminId: string, clientId: string): Promise<AdminNote | null> {
  if (IS_DEV_MOCK) {
    const store = loadDevStore();
    return store.adminNotes.find((n) => n.client_id === clientId && n.admin_id === adminId) ?? null;
  }

  const supabase = await createServerClient();
  const { data } = await supabase
    .from('admin_notes')
    .select('admin_id, client_id, text, updated_at')
    .eq('admin_id', adminId)
    .eq('client_id', clientId)
    .maybeSingle();

  return data as AdminNote | null;
}

export async function upsertAdminNote(adminId: string, clientId: string, text: string): Promise<AdminNote> {
  const now = new Date().toISOString();
  if (IS_DEV_MOCK) {
    const store = loadDevStore();
    const idx = store.adminNotes.findIndex((n) => n.client_id === clientId && n.admin_id === adminId);
    const note: AdminNote = { admin_id: adminId, client_id: clientId, text, updated_at: now };
    if (idx >= 0) store.adminNotes[idx] = note;
    else store.adminNotes.push(note);
    saveDevStore(store);
    return note;
  }

  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from('admin_notes')
    .upsert({ admin_id: adminId, client_id: clientId, text, updated_at: now }, { onConflict: 'admin_id,client_id' })
    .select('admin_id, client_id, text, updated_at')
    .single();

  if (error) throw new Error(error.message);
  return data as AdminNote;
}

// ── Materials Library ────────────────────────────────────────

export async function listMaterialsForUser(userId: string, role: 'admin' | 'client', filterClientId?: string): Promise<MaterialItem[]> {
  if (IS_DEV_MOCK) {
    const store = loadDevStore();
    if (role === 'admin') {
      if (filterClientId) {
        return store.materials.filter((m) => m.assigned_client_ids.includes(filterClientId));
      }
      return [...store.materials];
    }
    return store.materials.filter((m) => m.assigned_client_ids.includes(userId));
  }

  const supabase = await createServerClient();
  const { data: rows } = await supabase
    .from('materials')
    .select('*, client_material_access(client_id)')
    .order('created_at', { ascending: false });

  const mapped: MaterialItem[] = (rows ?? []).map((r: any) => ({
    id: r.id,
    title: r.title,
    description: r.description,
    category: r.category,
    kind: r.kind,
    url: r.url,
    created_by: r.created_by,
    created_at: r.created_at,
    assigned_client_ids: (r.client_material_access ?? []).map((a: any) => a.client_id),
  }));

  if (role === 'admin' && filterClientId) {
    return mapped.filter((m) => m.assigned_client_ids.includes(filterClientId));
  }
  return mapped;
}

export async function createMaterial(params: {
  title: string;
  description: string;
  category: MaterialCategory;
  kind: MaterialKind;
  url: string;
  createdBy: string;
  clientIds: string[];
}): Promise<MaterialItem> {
  const now = new Date().toISOString();
  if (IS_DEV_MOCK) {
    const store = loadDevStore();
    const item: MaterialItem = {
      id: `mat-${Date.now()}`,
      title: params.title,
      description: params.description,
      category: params.category,
      kind: params.kind,
      url: params.url,
      created_by: params.createdBy,
      created_at: now,
      assigned_client_ids: params.clientIds,
    };
    store.materials.unshift(item);
    saveDevStore(store);
    return item;
  }

  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from('materials')
    .insert({
      title: params.title,
      description: params.description,
      category: params.category,
      kind: params.kind,
      url: params.url,
      created_by: params.createdBy,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  if (params.clientIds.length > 0) {
    await supabase.from('client_material_access').insert(
      params.clientIds.map((clientId) => ({
        material_id: data.id,
        client_id: clientId,
        assigned_by: params.createdBy,
      }))
    );
  }

  return { ...(data as MaterialItem), assigned_client_ids: params.clientIds };
}

export async function toggleMaterialAssignment(
  materialId: string,
  clientId: string,
  assignedBy: string,
  action: 'assign' | 'unassign'
): Promise<MaterialItem | null> {
  if (IS_DEV_MOCK) {
    const store = loadDevStore();
    const mat = store.materials.find((m) => m.id === materialId);
    if (!mat) return null;
    if (action === 'assign') {
      if (!mat.assigned_client_ids.includes(clientId)) mat.assigned_client_ids.push(clientId);
    } else {
      mat.assigned_client_ids = mat.assigned_client_ids.filter((id) => id !== clientId);
    }
    saveDevStore(store);
    return mat;
  }

  const supabase = await createServerClient();
  if (action === 'assign') {
    await supabase.from('client_material_access').upsert(
      { material_id: materialId, client_id: clientId, assigned_by: assignedBy },
      { onConflict: 'material_id,client_id' }
    );
  } else {
    await supabase
      .from('client_material_access')
      .delete()
      .eq('material_id', materialId)
      .eq('client_id', clientId);
  }

  const list = await listMaterialsForUser(assignedBy, 'admin');
  return list.find((m) => m.id === materialId) ?? null;
}

// ── Assignments & Submissions ────────────────────────────────

export async function listAssignments(
  userId: string,
  role: 'admin' | 'client',
  filterClientId?: string
): Promise<AssignmentItem[]> {
  if (IS_DEV_MOCK) {
    const store = loadDevStore();
    const items = store.assignments.filter((a) => {
      if (role === 'client') return a.client_id === userId;
      return filterClientId ? a.client_id === filterClientId : true;
    });
    return items.map((a) => ({
      ...a,
      submissions: store.submissions.filter((s) => s.assignment_id === a.id),
    }));
  }

  const supabase = await createServerClient();
  let query = supabase
    .from('assignments')
    .select('*, submissions(*)')
    .order('created_at', { ascending: false });

  if (role === 'client') {
    query = query.eq('client_id', userId);
  } else if (filterClientId) {
    query = query.eq('client_id', filterClientId);
  }

  const { data } = await query;
  return (data ?? []) as AssignmentItem[];
}

export async function createAssignment(params: {
  clientId: string;
  consultantId: string;
  title: string;
  instructions: string;
  deliverableType: DeliverableType;
  dueDate: string | null;
}): Promise<AssignmentItem> {
  const now = new Date().toISOString();
  if (IS_DEV_MOCK) {
    const store = loadDevStore();
    const item: AssignmentItem = {
      id: `asg-${Date.now()}`,
      client_id: params.clientId,
      consultant_id: params.consultantId,
      title: params.title,
      instructions: params.instructions,
      deliverable_type: params.deliverableType,
      due_date: params.dueDate,
      status: 'pending',
      feedback: null,
      created_at: now,
      updated_at: now,
      submissions: [],
    };
    store.assignments.unshift(item);
    saveDevStore(store);
    return item;
  }

  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from('assignments')
    .insert({
      client_id: params.clientId,
      consultant_id: params.consultantId,
      title: params.title,
      instructions: params.instructions,
      deliverable_type: params.deliverableType,
      due_date: params.dueDate,
      status: 'pending',
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return { ...(data as AssignmentItem), submissions: [] };
}

export async function submitAssignment(params: {
  assignmentId: string;
  clientId: string;
  content: string;
  attachmentUrl: string | null;
  toolSnapshot: Record<string, unknown> | null;
}): Promise<{ assignment: AssignmentItem; submission: SubmissionItem } | null> {
  const now = new Date().toISOString();
  if (IS_DEV_MOCK) {
    const store = loadDevStore();
    const assignment = store.assignments.find((a) => a.id === params.assignmentId);
    if (!assignment || assignment.client_id !== params.clientId) return null;

    const submission: SubmissionItem = {
      id: `sub-${Date.now()}`,
      assignment_id: params.assignmentId,
      client_id: params.clientId,
      content: params.content,
      attachment_url: params.attachmentUrl,
      tool_snapshot: params.toolSnapshot,
      submitted_at: now,
    };
    store.submissions.push(submission);
    assignment.status = 'submitted';
    assignment.updated_at = now;
    saveDevStore(store);
    return {
      assignment: {
        ...assignment,
        submissions: store.submissions.filter((s) => s.assignment_id === assignment.id),
      },
      submission,
    };
  }

  const supabase = await createServerClient();
  const db = process.env.SUPABASE_SERVICE_ROLE_KEY ? createAdminClient() : supabase;

  const { data: existing } = await db
    .from('assignments')
    .select('id, client_id')
    .eq('id', params.assignmentId)
    .single();

  if (!existing || existing.client_id !== params.clientId) return null;

  const { data: sub, error: subErr } = await db
    .from('submissions')
    .insert({
      assignment_id: params.assignmentId,
      client_id: params.clientId,
      content: params.content,
      attachment_url: params.attachmentUrl,
      tool_snapshot: params.toolSnapshot,
    })
    .select()
    .single();

  if (subErr) throw new Error(subErr.message);

  // Use service role (after verifying ownership above) because RLS restricts
  // direct client UPDATE on assignments.
  const { data: updatedAsg, error: asgErr } = await db
    .from('assignments')
    .update({ status: 'submitted', updated_at: now })
    .eq('id', params.assignmentId)
    .select('*, submissions(*)')
    .single();

  if (asgErr) throw new Error(asgErr.message);
  return { assignment: updatedAsg as AssignmentItem, submission: sub as SubmissionItem };
}

export async function reviewAssignment(params: {
  assignmentId: string;
  status: Extract<AssignmentStatus, 'revision_requested' | 'completed'>;
  feedback: string;
}): Promise<AssignmentItem | null> {
  const now = new Date().toISOString();
  if (IS_DEV_MOCK) {
    const store = loadDevStore();
    const assignment = store.assignments.find((a) => a.id === params.assignmentId);
    if (!assignment) return null;
    assignment.status = params.status;
    assignment.feedback = params.feedback;
    assignment.updated_at = now;
    saveDevStore(store);
    return {
      ...assignment,
      submissions: store.submissions.filter((s) => s.assignment_id === assignment.id),
    };
  }

  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from('assignments')
    .update({ status: params.status, feedback: params.feedback, updated_at: now })
    .eq('id', params.assignmentId)
    .select('*, submissions(*)')
    .single();

  if (error) return null;
  return data as AssignmentItem;
}
