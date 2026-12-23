import type { ModuleStatus } from '@/types';

export interface MockProgressEntry {
  user_id: string;
  module_id: string;
  status: ModuleStatus;
  last_block_id: string | null;
  completed_at: string | null;
}

const g = globalThis as typeof globalThis & {
  __alphaMockProgress?: Map<string, MockProgressEntry>;
};

function getStore(): Map<string, MockProgressEntry> {
  if (!g.__alphaMockProgress) {
    g.__alphaMockProgress = new Map();
  }
  return g.__alphaMockProgress;
}

function makeKey(userId: string, moduleId: string) {
  return `${userId}:${moduleId}`;
}

export function getMockProgressForUser(userId: string, moduleId?: string): MockProgressEntry[] {
  const store = getStore();
  const list: MockProgressEntry[] = [];
  for (const entry of store.values()) {
    if (entry.user_id !== userId) continue;
    if (moduleId && entry.module_id !== moduleId) continue;
    list.push(entry);
  }
  return list;
}

export function getAllMockProgress(): MockProgressEntry[] {
  return Array.from(getStore().values());
}

export function upsertMockProgress(params: {
  user_id: string;
  module_id: string;
  status: ModuleStatus;
  last_block_id?: string | null;
}): MockProgressEntry {
  const store = getStore();
  const key = makeKey(params.user_id, params.module_id);
  const existing = store.get(key);

  const isAlreadyDone = existing?.status === 'done';
  const nextStatus: ModuleStatus =
    isAlreadyDone && params.status === 'in_progress' ? 'done' : params.status;

  const nextCompletedAt =
    nextStatus === 'done'
      ? existing?.completed_at ?? new Date().toISOString()
      : null;

  const entry: MockProgressEntry = {
    user_id: params.user_id,
    module_id: params.module_id,
    status: nextStatus,
    last_block_id:
      params.last_block_id !== undefined
        ? params.last_block_id
        : existing?.last_block_id ?? null,
    completed_at: nextCompletedAt,
  };

  store.set(key, entry);
  return entry;
}
