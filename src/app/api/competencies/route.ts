import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getUser } from '@/lib/auth';
import {
  COMPETENCY_CATALOG,
  getClientCompetencyMap,
  updateClientCompetency,
} from '@/lib/competencies/store';

const updateCompetencySchema = z.object({
  clientId: z.string().min(1),
  competencyKey: z.enum([
    'financial_markets',
    'fundamental_analysis',
    'technical_analysis',
    'portfolio_construction',
    'risk_management',
    'options',
    'financial_statements',
    'investment_thesis',
    'decision_making',
  ]),
  level: z.enum(['not_assessed', 'developing', 'proficient', 'advanced']),
  note: z.string().max(2000).default(''),
  evidenceRef: z.string().max(500).nullable().optional(),
});

export async function GET(req: NextRequest) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const reqClientId = req.nextUrl.searchParams.get('clientId');
  const targetClientId =
    user.role === 'admin' && reqClientId ? reqClientId : user.id;

  if (user.role !== 'admin' && reqClientId && reqClientId !== user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const records = await getClientCompetencyMap(targetClientId);
  return NextResponse.json({ catalog: COMPETENCY_CATALOG, records });
}

export async function PUT(req: NextRequest) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (user.role !== 'admin') {
    return NextResponse.json(
      { error: 'Только консультант может оценивать компетенции клиента' },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsed = updateCompetencySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Некорректные данные оценки компетенции', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const record = await updateClientCompetency({
      clientId: parsed.data.clientId,
      competencyKey: parsed.data.competencyKey,
      level: parsed.data.level,
      note: parsed.data.note,
      evidenceRef: parsed.data.evidenceRef,
      assessedBy: user.full_name || user.email,
    });

    return NextResponse.json({ record });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}
