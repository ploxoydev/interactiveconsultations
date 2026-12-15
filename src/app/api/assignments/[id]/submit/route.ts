import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/auth';
import { submitAssignment } from '@/lib/consulting/store';
import { submitAssignmentSchema } from '@/lib/validators/schemas';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = submitAssignmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Некорректные данные ответа', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { id: assignmentId } = await params;
    const result = await submitAssignment({
      assignmentId,
      clientId: user.id,
      content: parsed.data.content,
      attachmentUrl: parsed.data.attachment_url,
      toolSnapshot: parsed.data.tool_snapshot,
    });

    if (!result) {
      return NextResponse.json(
        { error: 'Задание не найдено или недоступно для вашего профиля' },
        { status: 404 }
      );
    }

    return NextResponse.json(result, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}
