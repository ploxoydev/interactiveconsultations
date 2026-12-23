import fs from 'node:fs/promises';
import path from 'node:path';
import type { TaCourseData } from '@/types/ta-course';
import { DEFAULT_TA_COURSE } from './default-data';

const DATA_FILE = path.join(process.cwd(), 'data', 'ta-course.json');
const PROGRESS_FILE = path.join(process.cwd(), 'data', 'ta-course-progress.json');

export type TaModuleProgressMap = Record<
  string,
  {
    answers: Record<string, { correct: boolean; updatedAt: string }>;
    scorePct: number;
    passed: boolean;
  }
>;

export type TaAllProgress = Record<string, TaModuleProgressMap>;

const g = globalThis as typeof globalThis & {
  __alphaTaCourse?: TaCourseData;
  __alphaTaProgress?: TaAllProgress;
};

export async function getTaCourse(): Promise<TaCourseData> {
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
  try {
    await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify(updated, null, 2), 'utf8');
  } catch {
    // keep in memory if filesystem is read-only
  }
  return updated;
}

async function loadAllProgress(): Promise<TaAllProgress> {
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
  const all = await loadAllProgress();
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
  const all = await loadAllProgress();
  const userMap: TaModuleProgressMap = all[params.userId] ? { ...all[params.userId] } : {};
  const mod = userMap[params.moduleId]
    ? {
        ...userMap[params.moduleId],
        answers: { ...userMap[params.moduleId].answers },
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

  userMap[params.moduleId] = mod;
  all[params.userId] = userMap;
  g.__alphaTaProgress = all;

  try {
    await fs.mkdir(path.dirname(PROGRESS_FILE), { recursive: true });
    await fs.writeFile(PROGRESS_FILE, JSON.stringify(all, null, 2), 'utf8');
  } catch {
    // ignore read-only fs
  }

  return userMap;
}
