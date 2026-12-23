import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/auth';
import { getTaCourse, getTaProgressForUser, recordTaTaskResult } from '@/lib/ta-course/store';

export async function GET() {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const progress = await getTaProgressForUser(user.id);
  return NextResponse.json({ progress });
}

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      moduleId?: string;
      taskId?: string;
      correct?: boolean;
    };
    if (!body.moduleId || !body.taskId || typeof body.correct !== 'boolean') {
      return NextResponse.json({ error: 'Некорректные данные результата' }, { status: 400 });
    }

    const course = await getTaCourse();
    const mod = course.modules.find((m) => m.id === body.moduleId);
    if (!mod) {
      return NextResponse.json({ error: 'Модуль не найден' }, { status: 404 });
    }

    const progress = await recordTaTaskResult({
      userId: user.id,
      moduleId: body.moduleId,
      taskId: body.taskId,
      correct: body.correct,
      totalTasksInModule: mod.tasks.length,
      passScorePct: mod.passScorePct || 70,
    });

    return NextResponse.json({ progress });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
