import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/auth';
import {
  listMaterialsForUser,
  createMaterial,
  toggleMaterialAssignment,
} from '@/lib/consulting/store';
import { createMaterialSchema, assignMaterialSchema } from '@/lib/validators/schemas';

export async function GET(request: NextRequest) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const clientId = request.nextUrl.searchParams.get('clientId') ?? undefined;
  const materials = await listMaterialsForUser(
    user.id,
    user.role,
    user.role === 'admin' ? clientId : undefined
  );

  return NextResponse.json({ materials });
}

export async function POST(request: NextRequest) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (user.role !== 'admin') {
    return NextResponse.json(
      { error: 'Только консультант может добавлять материалы' },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = createMaterialSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Некорректные данные материала', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const material = await createMaterial({
      title: parsed.data.title,
      description: parsed.data.description,
      category: parsed.data.category,
      kind: parsed.data.kind,
      url: parsed.data.url,
      createdBy: user.id,
      clientIds: parsed.data.client_ids,
    });

    return NextResponse.json({ material }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (user.role !== 'admin') {
    return NextResponse.json(
      { error: 'Только консультант может назначать материалы клиентам' },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = assignMaterialSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Некорректные параметры назначения', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const material = await toggleMaterialAssignment(
      parsed.data.material_id,
      parsed.data.client_id,
      user.id,
      parsed.data.action
    );

    if (!material) {
      return NextResponse.json({ error: 'Материал не найден' }, { status: 404 });
    }

    return NextResponse.json({ material });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}
