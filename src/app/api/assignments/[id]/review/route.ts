import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/auth';
import { reviewAssignment } from '@/lib/consulting/store';
import { reviewAssignmentSchema } from '@/lib/validators/schemas';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (user.role !== 'admin') {
    return NextResponse.json(
      { error: 'Только консультант может проверять и оценивать задания' },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = reviewAssignmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Некорректные данные проверки', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { id: assignmentId } = await params;
    const assignment = await reviewAssignment({
      assignmentId,
      status: parsed.data.status,
      feedback: parsed.data.feedback,
    });

    if (!assignment) {
      return NextResponse.json({ error: 'Задание не найдено' }, { status: 404 });
    }

    return NextResponse.json({ assignment });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}
