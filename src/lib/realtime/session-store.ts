/**
 * Session store for live consultation workspaces.
 * Preserved on globalThis across Next.js dev reloads and persisted to
 * data/dev-sessions-store.json so active/ended sessions & shared workspace
 * state survive server restarts in dev mode.
 */

import fs from 'fs';
import path from 'path';
import type { CollaborationMode, LiveSession, RealtimeEvent, WorkspaceSharedState } from '@/types';
import { DEFAULT_WORKSPACE_STATE } from './workspace-defaults';

export { DEFAULT_WORKSPACE_STATE };

const SESSIONS_FILE = path.join(process.cwd(), 'data', 'dev-sessions-store.json');

// ── In-memory store on globalThis ──

const g = globalThis as unknown as {
  __ALPHA_SESSIONS__?: Map<string, LiveSession>;
  __ALPHA_SESSION_EVENTS__?: Map<string, RealtimeEvent[]>;
  __ALPHA_LISTENERS__?: Map<string, Set<(event: RealtimeEvent) => void>>;
  __ALPHA_SESSION_COUNTER__?: number;
  __ALPHA_SESSIONS_LOADED__?: boolean;
};

if (!g.__ALPHA_SESSIONS__) g.__ALPHA_SESSIONS__ = new Map();
if (!g.__ALPHA_SESSION_EVENTS__) g.__ALPHA_SESSION_EVENTS__ = new Map();
if (!g.__ALPHA_LISTENERS__) g.__ALPHA_LISTENERS__ = new Map();
if (!g.__ALPHA_SESSION_COUNTER__) g.__ALPHA_SESSION_COUNTER__ = 1;

const sessions = g.__ALPHA_SESSIONS__;
const sessionEvents = g.__ALPHA_SESSION_EVENTS__;
const listeners = g.__ALPHA_LISTENERS__;

function ensureLoaded() {
  if (g.__ALPHA_SESSIONS_LOADED__) return;
  g.__ALPHA_SESSIONS_LOADED__ = true;
  try {
    if (fs.existsSync(SESSIONS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(SESSIONS_FILE, 'utf8')) as {
        sessions?: LiveSession[];
        counter?: number;
      };
      if (parsed.sessions) {
        for (const s of parsed.sessions) sessions.set(s.id, s);
      }
      if (parsed.counter) g.__ALPHA_SESSION_COUNTER__ = parsed.counter;
    }
  } catch {
    // ignore corrupted cache
  }
}

function persistSessions() {
  try {
    fs.mkdirSync(path.dirname(SESSIONS_FILE), { recursive: true });
    fs.writeFileSync(
      SESSIONS_FILE,
      JSON.stringify({
        counter: g.__ALPHA_SESSION_COUNTER__,
        sessions: Array.from(sessions.values()),
      }, null, 2),
      'utf8'
    );
  } catch {
    // ignore fs errors
  }
}

function generateId(): string {
  ensureLoaded();
  const current = g.__ALPHA_SESSION_COUNTER__ || 1;
  g.__ALPHA_SESSION_COUNTER__ = current + 1;
  return `session-${Date.now()}-${current}`;
}

// ── CRUD ──

export function createSession(params: {
  hostId: string;
  clientId: string;
  topicId: string;
  mode?: CollaborationMode;
}): LiveSession {
  ensureLoaded();
  const id = generateId();
  const session: LiveSession = {
    id,
    host_id: params.hostId,
    client_id: params.clientId,
    topic_id: params.topicId,
    status: 'active',
    mode: params.mode ?? 'presenter',
    current_module_id: null,
    current_block_id: null,
    state: {
      workspace: { ...DEFAULT_WORKSPACE_STATE },
    },
    started_at: new Date().toISOString(),
    ended_at: null,
  };
  sessions.set(id, session);
  sessionEvents.set(id, []);
  listeners.set(id, new Set());
  persistSessions();
  return session;
}

export function getSession(id: string): LiveSession | null {
  ensureLoaded();
  return sessions.get(id) ?? null;
}

export function listSessions(hostId?: string): LiveSession[] {
  ensureLoaded();
  const all = Array.from(sessions.values());
  if (hostId) return all.filter((s) => s.host_id === hostId);
  return all;
}

export function endSession(id: string): LiveSession | null {
  ensureLoaded();
  const session = sessions.get(id);
  if (!session) return null;
  session.status = 'ended';
  session.ended_at = new Date().toISOString();
  listeners.get(id)?.clear();
  persistSessions();
  return session;
}

export function updateSessionBlock(
  id: string,
  moduleId: string,
  blockId: string
): LiveSession | null {
  ensureLoaded();
  const session = sessions.get(id);
  if (!session || session.status !== 'active') return null;
  session.current_module_id = moduleId;
  session.current_block_id = blockId;
  persistSessions();
  return session;
}

export function updateSessionState(
  id: string,
  state: Record<string, unknown>
): LiveSession | null {
  ensureLoaded();
  const session = sessions.get(id);
  if (!session || session.status !== 'active') return null;
  if (state.mode && (state.mode === 'presenter' || state.mode === 'collaborative' || state.mode === 'independent')) {
    session.mode = state.mode;
  }
  session.state = { ...session.state, ...state };
  persistSessions();
  return session;
}

export function updateWorkspaceState(
  id: string,
  patch: Partial<WorkspaceSharedState> & { mode?: CollaborationMode }
): LiveSession | null {
  ensureLoaded();
  const session = sessions.get(id);
  if (!session || session.status !== 'active') return null;

  if (patch.mode) {
    session.mode = patch.mode;
  }
  const currentWs = (session.state?.workspace as WorkspaceSharedState | undefined) ?? { ...DEFAULT_WORKSPACE_STATE };
  const nextWs: WorkspaceSharedState = {
    ...currentWs,
    ...(patch.activeView !== undefined ? { activeView: patch.activeView } : {}),
    ...(patch.sharedNotes !== undefined ? { sharedNotes: patch.sharedNotes } : {}),
    ...(patch.chartSymbol !== undefined ? { chartSymbol: patch.chartSymbol } : {}),
    ...(patch.chartTimeframe !== undefined ? { chartTimeframe: patch.chartTimeframe } : {}),
    ...(patch.chartAnnotations !== undefined ? { chartAnnotations: patch.chartAnnotations } : {}),
    ...(patch.whiteboardStrokes !== undefined ? { whiteboardStrokes: patch.whiteboardStrokes } : {}),
    ...(patch.portfolioScenario !== undefined ? { portfolioScenario: patch.portfolioScenario } : {}),
  };

  session.state = { ...session.state, workspace: nextWs };
  persistSessions();
  return session;
}

// ── Realtime events ──

export function broadcastEvent(sessionId: string, event: RealtimeEvent): void {
  ensureLoaded();
  // Store event
  let events = sessionEvents.get(sessionId);
  if (!events) {
    events = [];
    sessionEvents.set(sessionId, events);
  }
  events.push(event);
  if (events.length > 500) events.splice(0, events.length - 500);

  const session = sessions.get(sessionId);
  if (session && session.status === 'active') {
    if (event.type === 'navigate' || event.type === 'client_block') {
      if (event.payload.moduleId) session.current_module_id = event.payload.moduleId as string;
      if (event.payload.moduleSlug) session.current_module_id = event.payload.moduleSlug as string;
      if (event.payload.blockId) session.current_block_id = event.payload.blockId as string;
    }

    const currentWs = (session.state?.workspace as WorkspaceSharedState | undefined) ?? { ...DEFAULT_WORKSPACE_STATE };
    if (event.type === 'mode_change' && event.payload.mode) {
      session.mode = event.payload.mode as CollaborationMode;
    } else if (event.type === 'workspace_view' && event.payload.activeView) {
      currentWs.activeView = event.payload.activeView as WorkspaceSharedState['activeView'];
    } else if (event.type === 'shared_notes' && typeof event.payload.sharedNotes === 'string') {
      currentWs.sharedNotes = event.payload.sharedNotes;
    } else if (event.type === 'shared_chart') {
      if (event.payload.chartSymbol) currentWs.chartSymbol = String(event.payload.chartSymbol);
      if (event.payload.chartTimeframe) currentWs.chartTimeframe = String(event.payload.chartTimeframe);
      if (Array.isArray(event.payload.chartAnnotations)) {
        currentWs.chartAnnotations = event.payload.chartAnnotations as WorkspaceSharedState['chartAnnotations'];
      }
    } else if (event.type === 'shared_portfolio' && event.payload.portfolioScenario) {
      currentWs.portfolioScenario = event.payload.portfolioScenario as WorkspaceSharedState['portfolioScenario'];
    } else if (event.type === 'whiteboard_update' && Array.isArray(event.payload.whiteboardStrokes)) {
      currentWs.whiteboardStrokes = event.payload.whiteboardStrokes as WorkspaceSharedState['whiteboardStrokes'];
    }

    const nextState: Record<string, unknown> = {
      ...session.state,
      workspace: currentWs,
      lastEvent: event,
      [`client_${event.type}`]: event.payload,
    };

    if (
      event.actor === 'client' &&
      (event.type === 'client_block' || event.type === 'client_connected' || event.type === 'client_heartbeat')
    ) {
      nextState.clientPosition = {
        moduleSlug: event.payload.moduleSlug,
        moduleTitle: event.payload.moduleTitle,
        blockIndex: event.payload.blockIndex,
        blockId: event.payload.blockId,
        title: event.payload.title,
        timestamp: event.timestamp,
      };
    }

    if (event.type === 'navigate') {
      nextState.hostNavigate = {
        ...event.payload,
        timestamp: event.timestamp,
      };
    }

    session.state = nextState;
    persistSessions();
  }

  // Notify active listeners
  const sessionListeners = listeners.get(sessionId);
  if (sessionListeners) {
    for (const listener of sessionListeners) {
      try {
        listener(event);
      } catch {
        // ignore failed listener
      }
    }
  }
}

export function subscribe(
  sessionId: string,
  callback: (event: RealtimeEvent) => void
): () => void {
  let sessionListeners = listeners.get(sessionId);
  if (!sessionListeners) {
    sessionListeners = new Set();
    listeners.set(sessionId, sessionListeners);
  }
  sessionListeners.add(callback);

  // Return unsubscribe function
  return () => {
    sessionListeners!.delete(callback);
  };
}

export function getEvents(
  sessionId: string,
  since?: number
): RealtimeEvent[] {
  const events = sessionEvents.get(sessionId) ?? [];
  if (since) {
    return events.filter((e) => e.timestamp > since);
  }
  return [...events];
}
