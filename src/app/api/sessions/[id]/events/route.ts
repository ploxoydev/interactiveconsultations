/**
 * API: /api/sessions/[id]/events
 * POST — send event to session { type, actor, payload }
 */
import { NextRequest, NextResponse } from 'next/server';
import { getUser, IS_DEV_MOCK } from '@/lib/auth';
import { getSession, broadcastEvent } from '@/lib/realtime/session-store';
import type { CollaborationMode, RealtimeEvent, RealtimeEventType } from '@/types';

const HOST_ONLY_EVENTS = new Set<RealtimeEventType>([
  'navigate',
  'lock_navigation',
  'unlock_navigation',
  'mode_change',
]);

const SHARED_EDIT_EVENTS = new Set<RealtimeEventType>([
  'shared_notes',
  'shared_chart',
  'shared_portfolio',
  'whiteboard_update',
  'workspace_view',
]);

export async function POST(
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

  if (!IS_DEV_MOCK && user.role !== 'admin' && session.client_id !== user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  // If session is ended, do not reactivate it
  if (session.status === 'ended') {
    return NextResponse.json(
      { ok: false, error: 'Session has ended', sessionStatus: 'ended' },
      { status: 200 }
    );
  }

  try {
    const body = await request.json();
    const { type, actor, payload } = body as {
      type?: RealtimeEventType;
      actor?: 'host' | 'client';
      payload?: Record<string, unknown>;
    };

    if (!type || !actor) {
      return NextResponse.json(
        { error: 'type and actor are required' },
        { status: 400 }
      );
    }

    const isAdmin = user.role === 'admin';
    // Never let a client user spoof host actor
    const effectiveActor: 'host' | 'client' = isAdmin ? actor : 'client';
    const currentMode: CollaborationMode = session.mode ?? 'presenter';

    if (HOST_ONLY_EVENTS.has(type) && effectiveActor !== 'host') {
      return NextResponse.json(
        { error: 'Только консультант может отправлять это событие управления' },
        { status: 403 }
      );
    }

    if (
      SHARED_EDIT_EVENTS.has(type) &&
      effectiveActor === 'client' &&
      currentMode === 'presenter'
    ) {
      return NextResponse.json(
        { error: 'Общее пространство заблокировано для редактирования в режиме «Ведущий»' },
        { status: 403 }
      );
    }

    const event: RealtimeEvent = {
      type,
      actor: effectiveActor,
      payload: payload ?? {},
      timestamp: Date.now(),
    };

    broadcastEvent(id, event);

    return NextResponse.json({ ok: true, event });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}
