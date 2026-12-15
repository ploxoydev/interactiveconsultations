import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/auth';
import { getAdminNote, upsertAdminNote } from '@/lib/consulting/store';
import { adminNoteSchema } from '@/lib/validators/schemas';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (user.role !== 'admin') {
    return NextResponse.json(
      { error: 'Доступ запрещён: приватные заметки консультанта закрыты для клиентов' },
      { status: 403 }
    );
  }

  const { id: clientId } = await params;
  const note = await getAdminNote(user.id, clientId);
  return NextResponse.json({ note });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (user.role !== 'admin') {
    return NextResponse.json(
      { error: 'Доступ запрещён: приватные заметки консультанта закрыты для клиентов' },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = adminNoteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Некорректный формат заметки', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { id: clientId } = await params;
    const note = await upsertAdminNote(user.id, clientId, parsed.data.text);
    return NextResponse.json({ note });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}
