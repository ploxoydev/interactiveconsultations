import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getUser } from '@/lib/auth';
import { computeJournalAnalytics } from '@/lib/journal/analytics';
import { createJournalEntry, listJournalEntries } from '@/lib/journal/store';

const createEntrySchema = z.object({
  tradeDate: z.string().min(4),
  symbol: z.string().min(1).max(20),
  instrument: z.enum(['stock', 'etf', 'option']),
  direction: z.enum(['long', 'short']),
  entryPrice: z.number().nonnegative(),
  exitPrice: z.number().nonnegative(),
  positionSize: z.number().positive(),
  riskUsd: z.number().nonnegative().default(0),
  resultUsd: z.number(),
  strategy: z.string().max(120).optional().default(''),
  setup: z.string().max(120).optional().default(''),
  marketConditions: z.string().max(240).optional().default(''),
  entryReasoning: z.string().max(2000).optional().default(''),
  exitReasoning: z.string().max(2000).optional().default(''),
  mistakes: z.array(z.string().max(100)).optional().default([]),
  lessonsLearned: z.string().max(2000).optional().default(''),
  optionContract: z
    .object({
      optionType: z.enum(['call', 'put']),
      strike: z.number().positive(),
      expiration: z.string(),
    })
    .nullable()
    .optional(),
  screenshotUrl: z.string().max(2000).nullable().optional(),
});

export async function GET(req: NextRequest) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const clientId = req.nextUrl.searchParams.get('clientId') ?? undefined;
  const entries = await listJournalEntries(
    user.id,
    user.role,
    user.role === 'admin' ? clientId : undefined
  );
  const analytics = computeJournalAnalytics(entries);
  return NextResponse.json({ entries, analytics });
}

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = createEntrySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Некорректные данные сделки', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const entry = await createJournalEntry({
      userId: user.id,
      tradeDate: parsed.data.tradeDate,
      symbol: parsed.data.symbol.trim().toUpperCase(),
      instrument: parsed.data.instrument,
      direction: parsed.data.direction,
      entryPrice: parsed.data.entryPrice,
      exitPrice: parsed.data.exitPrice,
      positionSize: parsed.data.positionSize,
      riskUsd: parsed.data.riskUsd,
      resultUsd: parsed.data.resultUsd,
      strategy: parsed.data.strategy,
      setup: parsed.data.setup,
      marketConditions: parsed.data.marketConditions,
      entryReasoning: parsed.data.entryReasoning,
      exitReasoning: parsed.data.exitReasoning,
      mistakes: parsed.data.mistakes,
      lessonsLearned: parsed.data.lessonsLearned,
      optionContract: parsed.data.optionContract ?? null,
      screenshotUrl: parsed.data.screenshotUrl ?? null,
    });

    const all = await listJournalEntries(user.id, user.role);
    const analytics = computeJournalAnalytics(all);
    return NextResponse.json({ entry, analytics }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}
