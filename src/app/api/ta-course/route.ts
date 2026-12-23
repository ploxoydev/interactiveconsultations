import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/auth';
import { getTaCourse, saveTaCourse } from '@/lib/ta-course/store';
import type { TaCourseData } from '@/types/ta-course';

export async function GET() {
  const course = await getTaCourse();
  return NextResponse.json({ course });
}

export async function PUT(req: NextRequest) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (user.role !== 'admin') {
    return NextResponse.json({ error: 'Только администратор может редактировать курс' }, { status: 403 });
  }

  try {
    const body = (await req.json()) as { course?: TaCourseData };
    if (!body?.course || !Array.isArray(body.course.modules)) {
      return NextResponse.json({ error: 'Некорректная структура курса' }, { status: 400 });
    }
    const saved = await saveTaCourse(body.course);
    return NextResponse.json({ course: saved });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
