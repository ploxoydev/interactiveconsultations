import { NextRequest, NextResponse } from 'next/server';
import { getUser, IS_DEV_MOCK } from '@/lib/auth';
import {
  DEFAULT_WORKSPACE_STATE,
  broadcastEvent,
  getSession,
  updateSessionState,
  updateWorkspaceState,
} from '@/lib/realtime/session-store';
import type { CollaborationMode, WorkspaceSharedState } from '@/types';

export interface SessionSnapshotItem {
  id: string;
  label: string;
  createdBy: string;
  createdAt: string;
  mode: CollaborationMode;
  workspace: WorkspaceSharedState;
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const session = getSession(id);
  if (!session) return NextResponse.json({ error: 'Session not found' }, { status: 404 });
  if (!IS_DEV_MOCK && user.role !== 'admin' && session.client_id !== user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const snapshots = (session.state?.snapshots as SessionSnapshotItem[] | undefined) ?? [];
  return NextResponse.json({ snapshots });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const session = getSession(id);
  if (!session) return NextResponse.json({ error: 'Session not found' }, { status: 404 });
  if (!IS_DEV_MOCK && user.role !== 'admin' && session.client_id !== user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const snapshots = (session.state?.snapshots as SessionSnapshotItem[] | undefined) ?? [];

    // Restore an existing snapshot back into the live workspace (consultant only)
    if (body.action === 'restore' && body.snapshotId) {
      if (user.role !== 'admin') {
        return NextResponse.json(
          { error: 'Только консультант может восстанавливать снимок сессии' },
          { status: 403 }
        );
      }
      const target = snapshots.find((s) => s.id === body.snapshotId);
      if (!target) return NextResponse.json({ error: 'Снимок не найден' }, { status: 404 });

      updateWorkspaceState(id, { ...target.workspace, mode: target.mode });
      broadcastEvent(id, {
        type: 'shared_notes',
        actor: 'host',
        payload: { sharedNotes: target.workspace.sharedNotes },
        timestamp: Date.now(),
      });
      broadcastEvent(id, {
        type: 'whiteboard_update',
        actor: 'host',
        payload: { whiteboardStrokes: target.workspace.whiteboardStrokes },
        timestamp: Date.now(),
      });
      broadcastEvent(id, {
        type: 'shared_chart',
        actor: 'host',
        payload: {
          chartSymbol: target.workspace.chartSymbol,
          chartTimeframe: target.workspace.chartTimeframe,
          chartAnnotations: target.workspace.chartAnnotations,
        },
        timestamp: Date.now(),
      });
      broadcastEvent(id, {
        type: 'shared_portfolio',
        actor: 'host',
        payload: { portfolioScenario: target.workspace.portfolioScenario },
        timestamp: Date.now(),
      });

      return NextResponse.json({ session: getSession(id), restored: target });
    }

    // Save current state as a named snapshot
    if (user.role !== 'admin' && (session.mode ?? 'presenter') === 'presenter') {
      return NextResponse.json(
        { error: 'Сохранение снимков недоступно клиенту в режиме «Ведущий»' },
        { status: 403 }
      );
    }

    const currentWs = (session.state?.workspace as WorkspaceSharedState | undefined) ?? DEFAULT_WORKSPACE_STATE;
    const snap: SessionSnapshotItem = {
      id: `snap-${Date.now()}`,
      label: String(body.label || `Снимок от ${new Date().toLocaleTimeString('ru-RU')}`).slice(0, 120),
      createdBy: user.full_name || user.email,
      createdAt: new Date().toISOString(),
      mode: session.mode ?? 'presenter',
      workspace: JSON.parse(JSON.stringify(currentWs)) as WorkspaceSharedState,
    };

    const nextSnapshots = [snap, ...snapshots].slice(0, 20);
    updateSessionState(id, { snapshots: nextSnapshots });
    return NextResponse.json({ snapshot: snap, snapshots: nextSnapshots }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}
