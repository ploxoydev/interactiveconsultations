import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/auth';
import { listAssignments, createAssignment } from '@/lib/consulting/store';
import { createAssignmentSchema } from '@/lib/validators/schemas';

export async function GET(request: NextRequest) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const clientId = request.nextUrl.searchParams.get('clientId') ?? undefined;
  const assignments = await listAssignments(
    user.id,
    user.role,
    user.role === 'admin' ? clientId : undefined
  );

  return NextResponse.json({ assignments });
}

export async function POST(request: NextRequest) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (user.role !== 'admin') {
    return NextResponse.json(
      { error: 'Только консультант может создавать практические задания' },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = createAssignmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Некорректные данные задания', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const assignment = await createAssignment({
      clientId: parsed.data.client_id,
      consultantId: user.id,
      title: parsed.data.title,
      instructions: parsed.data.instructions,
      deliverableType: parsed.data.deliverable_type,
      dueDate: parsed.data.due_date,
    });

    return NextResponse.json({ assignment }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}
