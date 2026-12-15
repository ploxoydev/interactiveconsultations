/**
 * API: /api/sessions/[id]
 * GET    — get session by ID
 * PATCH  — update session (navigate, state)
 * DELETE — end session
 */
import { NextRequest, NextResponse } from 'next/server';
import { getUser, IS_DEV_MOCK } from '@/lib/auth';
import {
  getSession,
  endSession,
  updateSessionBlock,
  updateSessionState,
  updateWorkspaceState,
  broadcastEvent,
} from '@/lib/realtime/session-store';
import { workspaceUpdateSchema } from '@/lib/validators/schemas';
import type { CollaborationMode, RealtimeEvent } from '@/types';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const session = getSession(id);
  if (!session) {
    return NextResponse.json({ error: 'Session not found' }, { status: 404 });
  }

  if (!IS_DEV_MOCK && user.role !== 'admin' && session.client_id !== user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  return NextResponse.json({ session });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const session = getSession(id);
  if (!session) {
    return NextResponse.json({ error: 'Session not found' }, { status: 404 });
  }
  if (session.status !== 'active') {
    return NextResponse.json({ error: 'Сессия завершена' }, { status: 409 });
  }

  if (!IS_DEV_MOCK && user.role !== 'admin' && session.client_id !== user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { moduleId, blockId, state, mode, workspace } = body;
    const isAdmin = user.role === 'admin';
    const currentMode: CollaborationMode = session.mode ?? 'presenter';

    // Only consultant/admin may navigate session or change collaboration mode/lock
    if ((moduleId || blockId || mode !== undefined || state?.locked !== undefined) && !isAdmin) {
      return NextResponse.json(
        { error: 'Только консультант может управлять навигацией и режимом сессии' },
        { status: 403 }
      );
    }

    if (moduleId && blockId) {
      updateSessionBlock(id, moduleId, blockId);

      const event: RealtimeEvent = {
        type: 'navigate',
        actor: 'host',
        payload: { moduleId, blockId },
        timestamp: Date.now(),
      };
      broadcastEvent(id, event);
    }

    if (state && typeof state === 'object') {
      updateSessionState(id, state);
    }

    if (mode !== undefined || workspace !== undefined) {
      const parsed = workspaceUpdateSchema.safeParse({
        ...(workspace && typeof workspace === 'object' ? workspace : {}),
        ...(mode !== undefined ? { mode } : {}),
      });
      if (!parsed.success) {
        return NextResponse.json(
          { error: 'Некорректные данные рабочего пространства', details: parsed.error.flatten() },
          { status: 400 }
        );
      }

      const data = parsed.data;

      // In presenter mode (or locked state), client cannot mutate shared workspace fields
      if (!isAdmin && currentMode === 'presenter') {
        const hasSharedPatch = Object.keys(data).some((k) => k !== 'mode');
        if (hasSharedPatch) {
          return NextResponse.json(
            { error: 'Редактирование заблокировано в режиме «Ведущий»' },
            { status: 403 }
          );
        }
      }

      updateWorkspaceState(id, data);

      const actor: 'host' | 'client' = isAdmin ? 'host' : 'client';
      if (data.mode) {
        broadcastEvent(id, {
          type: 'mode_change',
          actor: 'host',
          payload: { mode: data.mode },
          timestamp: Date.now(),
        });
      }
      if (data.activeView) {
        broadcastEvent(id, {
          type: 'workspace_view',
          actor,
          payload: { activeView: data.activeView },
          timestamp: Date.now(),
        });
      }
      if (data.sharedNotes !== undefined) {
        broadcastEvent(id, {
          type: 'shared_notes',
          actor,
          payload: { sharedNotes: data.sharedNotes },
          timestamp: Date.now(),
        });
      }
      if (data.chartSymbol || data.chartTimeframe || data.chartAnnotations) {
        broadcastEvent(id, {
          type: 'shared_chart',
          actor,
          payload: {
            ...(data.chartSymbol ? { chartSymbol: data.chartSymbol } : {}),
            ...(data.chartTimeframe ? { chartTimeframe: data.chartTimeframe } : {}),
            ...(data.chartAnnotations ? { chartAnnotations: data.chartAnnotations } : {}),
          },
          timestamp: Date.now(),
        });
      }
      if (data.whiteboardStrokes) {
        broadcastEvent(id, {
          type: 'whiteboard_update',
          actor,
          payload: { whiteboardStrokes: data.whiteboardStrokes },
          timestamp: Date.now(),
        });
      }
      if (data.portfolioScenario) {
        broadcastEvent(id, {
          type: 'shared_portfolio',
          actor,
          payload: { portfolioScenario: data.portfolioScenario },
          timestamp: Date.now(),
        });
      }
    }

    const updated = getSession(id);
    return NextResponse.json({ session: updated, sharedMutationAllowed: isAdmin || currentMode !== 'presenter' });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (user.role !== 'admin') {
    return NextResponse.json({ error: 'Только консультант может завершить сессию' }, { status: 403 });
  }

  const { id } = await params;
  const session = endSession(id);
  if (!session) {
    return NextResponse.json({ error: 'Session not found' }, { status: 404 });
  }
  return NextResponse.json({ session });
}
