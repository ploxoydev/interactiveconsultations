import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/auth';
import { deleteJournalEntry } from '@/lib/journal/store';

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
  return NextResponse.json({ ok: true });
}
