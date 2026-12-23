import fs from 'node:fs/promises';
import path from 'node:path';
import type { TaCourseData } from '@/types/ta-course';
import { DEFAULT_TA_COURSE } from './default-data';
import { createAdminClient } from '@/lib/db/admin';
import { IS_DEV_MOCK } from '@/lib/dev-mock';

const DATA_FILE = path.join(process.cwd(), 'data', 'ta-course.json');
const PROGRESS_FILE = path.join(process.cwd(), 'data', 'ta-course-progress.json');
const CONFIG_ROW_ID = 'topic_ta_free';

export type TaModuleProgressMap = Record<
  string,
  {
    answers: Record<string, { correct: boolean; updatedAt: string }>;
    scorePct: number;
    passed: boolean;
  }
>;

export type TaAllProgress = Record<string, TaModuleProgressMap>;

export interface TaFunnelSummary {
  totalLearners: number;
  completedCourse: number;
  byModule: {
    moduleId: string;
    order: number;
    title: string;
    started: number;
    passed: number;
  }[];
}

const g = globalThis as typeof globalThis & {
  __alphaTaCourse?: TaCourseData;
  __alphaTaProgress?: TaAllProgress;
};

function hasSupabaseAdmin() {
  return Boolean(!IS_DEV_MOCK && process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export async function getTaCourse(): Promise<TaCourseData> {
  if (hasSupabaseAdmin()) {
    try {
      const db = createAdminClient();
      const { data } = await db
        .from('ta_course_config')
        .select('course_data')
        .eq('id', CONFIG_ROW_ID)
        .maybeSingle();
      if (data?.course_data && Array.isArray((data.course_data as TaCourseData).modules)) {
        g.__alphaTaCourse = data.course_data as TaCourseData;
        return g.__alphaTaCourse;
      }
    } catch {
      // Fallback cleanly if migration 004 hasn't been executed yet
    }
  }

  if (g.__alphaTaCourse) return g.__alphaTaCourse;
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as TaCourseData;
    if (parsed && Array.isArray(parsed.modules) && parsed.modules.length > 0) {
      g.__alphaTaCourse = parsed;
      return parsed;
    }
  } catch {
    // fallback to default seed
  }
  g.__alphaTaCourse = DEFAULT_TA_COURSE;
  return DEFAULT_TA_COURSE;
}

export async function saveTaCourse(course: TaCourseData): Promise<TaCourseData> {
  const updated: TaCourseData = {
    ...course,
    updatedAt: new Date().toISOString(),
  };
  g.__alphaTaCourse = updated;

  if (hasSupabaseAdmin()) {
    try {
      const db = createAdminClient();
      await db.from('ta_course_config').upsert({
        id: CONFIG_ROW_ID,
        course_data: updated,
        updated_at: updated.updatedAt,
      });
    } catch {
      // fallback to local file/memory if table doesn't exist yet
    }
  }

  try {
    await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify(updated, null, 2), 'utf8');
  } catch {
    // keep in memory if filesystem is read-only
  }
  return updated;
}

async function loadAllProgressLocal(): Promise<TaAllProgress> {
  if (g.__alphaTaProgress) return g.__alphaTaProgress;
  try {
    const raw = await fs.readFile(PROGRESS_FILE, 'utf8');
    const parsed = JSON.parse(raw) as TaAllProgress;
    if (parsed && typeof parsed === 'object') {
      g.__alphaTaProgress = parsed;
      return parsed;
    }
  } catch {
    // empty initially
  }
  g.__alphaTaProgress = {};
  return g.__alphaTaProgress;
}

export async function getTaProgressForUser(userId: string): Promise<TaModuleProgressMap> {
  if (hasSupabaseAdmin()) {
    try {
      const db = createAdminClient();
      const { data, error } = await db
        .from('ta_course_progress')
        .select('module_id, answers, score_pct, passed')
        .eq('user_id', userId);
      if (!error && data) {
        const map: TaModuleProgressMap = {};
        for (const row of data) {
          map[String(row.module_id)] = {
            answers: (row.answers as TaModuleProgressMap[string]['answers']) ?? {},
            scorePct: Number(row.score_pct ?? 0),
            passed: Boolean(row.passed),
          };
        }
        return map;
      }
    } catch {
      // fall back to local store
    }
  }

  const all = await loadAllProgressLocal();
  return all[userId] ?? {};
}

export async function recordTaTaskResult(params: {
  userId: string;
  moduleId: string;
  taskId: string;
  correct: boolean;
  totalTasksInModule: number;
  passScorePct: number;
}): Promise<TaModuleProgressMap> {
  const currentMap = await getTaProgressForUser(params.userId);
  const mod = currentMap[params.moduleId]
    ? {
        ...currentMap[params.moduleId],
        answers: { ...currentMap[params.moduleId].answers },
      }
    : { answers: {}, scorePct: 0, passed: false };

  mod.answers[params.taskId] = {
    correct: params.correct,
    updatedAt: new Date().toISOString(),
  };

  const correctCount = Object.values(mod.answers).filter((a) => a.correct).length;
  const denom = Math.max(1, params.totalTasksInModule);
  mod.scorePct = Math.round((correctCount / denom) * 100);
  mod.passed = mod.passed || mod.scorePct >= params.passScorePct;

  const updatedMap: TaModuleProgressMap = {
    ...currentMap,
    [params.moduleId]: mod,
  };

  if (hasSupabaseAdmin()) {
    try {
      const db = createAdminClient();
      const { error } = await db.from('ta_course_progress').upsert({
        user_id: params.userId,
        module_id: params.moduleId,
        answers: mod.answers,
        score_pct: mod.scorePct,
        passed: mod.passed,
        updated_at: new Date().toISOString(),
      });
      if (!error) return updatedMap;
    } catch {
      // fall back to local
    }
  }

  const all = await loadAllProgressLocal();
  all[params.userId] = updatedMap;
  g.__alphaTaProgress = all;

  try {
    await fs.mkdir(path.dirname(PROGRESS_FILE), { recursive: true });
    await fs.writeFile(PROGRESS_FILE, JSON.stringify(all, null, 2), 'utf8');
  } catch {
    // ignore read-only fs
  }

  return updatedMap;
}

export async function getTaFunnelSummary(): Promise<TaFunnelSummary> {
  const course = await getTaCourse();
  const lastModId = course.modules[course.modules.length - 1]?.id;

  let allUsersProgress: { userId: string; map: TaModuleProgressMap }[] = [];

  if (hasSupabaseAdmin()) {
    try {
      const db = createAdminClient();
      const { data, error } = await db
        .from('ta_course_progress')
        .select('user_id, module_id, answers, score_pct, passed');
      if (!error && data) {
        const grouped = new Map<string, TaModuleProgressMap>();
        for (const row of data) {
          const uid = String(row.user_id);
          const cur = grouped.get(uid) ?? {};
          cur[String(row.module_id)] = {
            answers: (row.answers as TaModuleProgressMap[string]['answers']) ?? {},
            scorePct: Number(row.score_pct ?? 0),
            passed: Boolean(row.passed),
          };
          grouped.set(uid, cur);
        }
        allUsersProgress = Array.from(grouped.entries()).map(([userId, map]) => ({
          userId,
          map,
        }));
      }
    } catch {
      // fall back to local
    }
  }

  if (allUsersProgress.length === 0) {
    const local = await loadAllProgressLocal();
    allUsersProgress = Object.entries(local).map(([userId, map]) => ({ userId, map }));
  }

  const byModule = course.modules.map((m) => ({
    moduleId: m.id,
    order: m.order,
    title: m.title,
    started: allUsersProgress.filter((u) => Boolean(u.map[m.id])).length,
    passed: allUsersProgress.filter((u) => Boolean(u.map[m.id]?.passed)).length,
  }));

  const completedCourse = lastModId
    ? allUsersProgress.filter((u) => Boolean(u.map[lastModId]?.passed)).length
    : 0;

  return {
    totalLearners: allUsersProgress.length,
    completedCourse,
    byModule,
  };
}
