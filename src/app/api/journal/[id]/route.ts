import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/auth';
import { computeJournalAnalytics } from '@/lib/journal/analytics';
import {
  deleteJournalEntry,
  listJournalEntries,
  updateJournalConsultantComment,
} from '@/lib/journal/store';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (user.role !== 'admin') {
    return NextResponse.json(
      { error: 'Только консультант может оставлять комментарии к сделкам' },
      { status: 403 }
    );
  }

  let body: { consultantComment?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const { id } = await params;
  const comment = String(body.consultantComment ?? '').slice(0, 3000);
  const ok = await updateJournalConsultantComment(id, comment);
  if (!ok) {
    return NextResponse.json({ error: 'Не удалось сохранить комментарий' }, { status: 404 });
  }
  return NextResponse.json({ ok: true, consultantComment: comment });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const deleted = await deleteJournalEntry(id, user.id, user.role);
  if (!deleted) {
    return NextResponse.json({ error: 'Запись не найдена или недоступна' }, { status: 404 });
  }

  const remaining = await listJournalEntries(user.id, user.role);
  const analytics = computeJournalAnalytics(remaining);
  return NextResponse.json({ ok: true, analytics });
}
