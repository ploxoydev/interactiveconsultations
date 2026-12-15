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
  getAdminNote,
  upsertAdminNote,
  listMaterialsForUser,
  createMaterial,
  toggleMaterialAssignment,
  listAssignments,
  createAssignment,
  submitAssignment,
  reviewAssignment,
} from '@/lib/consulting/store';
import {
  createSession,
  getSession,
  endSession,
  updateWorkspaceState,
  broadcastEvent,
} from '@/lib/realtime/session-store';

const DATA_DIR = path.join(process.cwd(), 'data');
const CONSULTING_FILE = path.join(DATA_DIR, 'dev-consulting-store.json');
const SESSIONS_FILE = path.join(DATA_DIR, 'dev-sessions-store.json');

let backupConsulting: string | null = null;
let backupSessions: string | null = null;

beforeAll(() => {
  if (fs.existsSync(CONSULTING_FILE)) backupConsulting = fs.readFileSync(CONSULTING_FILE, 'utf8');
  if (fs.existsSync(SESSIONS_FILE)) backupSessions = fs.readFileSync(SESSIONS_FILE, 'utf8');
});

afterAll(() => {
  if (backupConsulting !== null) {
    fs.writeFileSync(CONSULTING_FILE, backupConsulting, 'utf8');
  } else if (fs.existsSync(CONSULTING_FILE)) {
    fs.unlinkSync(CONSULTING_FILE);
  }
  if (backupSessions !== null) {
    fs.writeFileSync(SESSIONS_FILE, backupSessions, 'utf8');
  } else if (fs.existsSync(SESSIONS_FILE)) {
    fs.unlinkSync(SESSIONS_FILE);
  }
});

describe('Phase 1 Consulting CRM Store & Client Isolation', () => {
  it('stores and retrieves consultant private notes scoped by admin and client', async () => {
    const saved = await upsertAdminNote('mock-admin-001', 'mock-client-001', 'Склонность к риску: умеренная');
    expect(saved.text).toBe('Склонность к риску: умеренная');

    const loaded = await getAdminNote('mock-admin-001', 'mock-client-001');
    expect(loaded?.text).toBe('Склонность к риску: умеренная');

    const otherClient = await getAdminNote('mock-admin-001', 'other-client-999');
    expect(otherClient).toBeNull();
  });

  it('enforces client isolation on assigned materials', async () => {
    const created = await createMaterial({
      title: 'Секретный разбор QQQ 0DTE',
      description: 'Внутренняя методичка',
      category: 'options',
      kind: 'report',
      url: '/app/screener',
      createdBy: 'mock-admin-001',
      clientIds: ['client-A'],
    });

    const clientAMats = await listMaterialsForUser('client-A', 'client');
    expect(clientAMats.some((m) => m.id === created.id)).toBe(true);

    const clientBMats = await listMaterialsForUser('client-B', 'client');
    expect(clientBMats.some((m) => m.id === created.id)).toBe(false);

    await toggleMaterialAssignment(created.id, 'client-B', 'mock-admin-001', 'assign');
    const clientBMatsAfter = await listMaterialsForUser('client-B', 'client');
    expect(clientBMatsAfter.some((m) => m.id === created.id)).toBe(true);
  });

  it('handles full assignment lifecycle and rejects cross-client submissions', async () => {
    const asg = await createAssignment({
      clientId: 'client-X',
      consultantId: 'mock-admin-001',
      title: 'Оценка PEG NVIDIA',
      instructions: 'Сравните P/E и PEG NVDA vs AMD.',
      deliverableType: 'analysis',
      dueDate: null,
    });

    expect(asg.status).toBe('pending');

    // Another client cannot see or submit client-X assignment
    const clientYAssignments = await listAssignments('client-Y', 'client');
    expect(clientYAssignments.some((a) => a.id === asg.id)).toBe(false);

    const unauthorizedSubmit = await submitAssignment({
      assignmentId: asg.id,
      clientId: 'client-Y',
      content: 'Попытка подмены чужого задания',
      attachmentUrl: null,
      toolSnapshot: null,
    });
    expect(unauthorizedSubmit).toBeNull();

    // Owner submits validly
    const submitted = await submitAssignment({
      assignmentId: asg.id,
      clientId: 'client-X',
      content: 'NVDA PEG ниже 1.2 при росте выручки AI-сегмента.',
      attachmentUrl: 'https://example.com/nvda-notes',
      toolSnapshot: null,
    });
    expect(submitted?.assignment.status).toBe('submitted');
    expect(submitted?.submission.content).toContain('NVDA');

    // Consultant reviews and marks completed
    const reviewed = await reviewAssignment({
      assignmentId: asg.id,
      status: 'completed',
      feedback: 'Отличный разбор, учтён FCF.',
    });
    expect(reviewed?.status).toBe('completed');
    expect(reviewed?.feedback).toContain('FCF');
  });
});

describe('Phase 1 Collaborative Workspace Session Store', () => {
  it('synchronizes collaboration modes, shared notes, whiteboard strokes, and ends cleanly', () => {
    const session = createSession({
      hostId: 'mock-admin-001',
      clientId: 'mock-client-001',
      topicId: 'topic_1',
      mode: 'presenter',
    });

    expect(session.mode).toBe('presenter');

    updateWorkspaceState(session.id, {
      mode: 'collaborative',
      sharedNotes: 'Фокус на XLC и XLRE секторах',
      chartSymbol: 'NASDAQ:NVDA',
    });

    broadcastEvent(session.id, {
      type: 'whiteboard_update',
      actor: 'client',
      payload: {
        whiteboardStrokes: [
          {
            id: 'wb-test-1',
            type: 'line',
            x1: 10,
            y1: 20,
            x2: 120,
            y2: 20,
            color: '#10b981',
            author: 'client',
          },
        ],
      },
      timestamp: Date.now(),
    });

    const refreshed = getSession(session.id);
    const ws = refreshed?.state?.workspace as {
      sharedNotes: string;
      chartSymbol: string;
      whiteboardStrokes: unknown[];
    };
    expect(refreshed?.mode).toBe('collaborative');
    expect(ws.sharedNotes).toBe('Фокус на XLC и XLRE секторах');
    expect(ws.chartSymbol).toBe('NASDAQ:NVDA');
    expect(ws.whiteboardStrokes).toHaveLength(1);

    const ended = endSession(session.id);
    expect(ended?.status).toBe('ended');

    const blockedAfterEnd = updateWorkspaceState(session.id, { sharedNotes: 'Нельзя менять' });
    expect(blockedAfterEnd).toBeNull();
  });
});
