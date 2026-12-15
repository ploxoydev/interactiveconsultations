/**
 * API: /api/sessions
 * GET  — list sessions (optional ?host_id=...)
 * POST — create a new session { clientId, topicId }
 */
import { NextRequest, NextResponse } from 'next/server';
import { createSession, listSessions } from '@/lib/realtime/session-store';
import { getUser, IS_DEV_MOCK, MOCK_ADMIN } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const hostId = request.nextUrl.searchParams.get('host_id');
  const all = listSessions(hostId ?? undefined);
  const sessions = user.role === 'admin' ? all : all.filter((s) => s.client_id === user.id);
  return NextResponse.json({ sessions });
}

export async function POST(request: NextRequest) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (user.role !== 'admin') {
    return NextResponse.json({ error: 'Только консультант может запускать сессию' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const clientId = body.clientId ?? body.client_id;
    const topicId = body.topicId ?? body.topic_id;

    if (!clientId || !topicId) {
      return NextResponse.json(
        { error: 'clientId and topicId are required' },
        { status: 400 }
      );
    }

    const hostId = IS_DEV_MOCK ? MOCK_ADMIN.id : user.id;

    const session = createSession({
      hostId,
      clientId,
      topicId,
    });

    return NextResponse.json({ session }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}
