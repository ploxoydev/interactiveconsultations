import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/auth';
import {
  executeReplayTrade,
  finishReplaySession,
  getReplaySession,
  stepReplaySession,
} from '@/lib/replay/store';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const existing = getReplaySession(id);
  if (!existing) {
    return NextResponse.json({ error: 'Replay session not found' }, { status: 404 });
  }
  if (user.role !== 'admin' && existing.userId !== user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const action = String(body.action || '');

    if (action === 'step') {
      const delta = Number(body.delta ?? 1);
      const session = stepReplaySession(id, Number.isFinite(delta) ? Math.trunc(delta) : 1);
      return NextResponse.json({ session });
    }

    if (action === 'open_long' || action === 'open_short' || action === 'close_all') {
      const qty = Number(body.quantity ?? 10);
      const session = executeReplayTrade(id, action, Number.isFinite(qty) ? qty : 10);
      return NextResponse.json({ session });
    }

    if (action === 'finish') {
      const session = finishReplaySession(id);
      return NextResponse.json({ session });
    }

    return NextResponse.json({ error: 'Unsupported replay action' }, { status: 400 });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}
