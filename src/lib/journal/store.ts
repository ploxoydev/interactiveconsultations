import fs from 'fs';
import path from 'path';
import { createServerClient } from '@/lib/db/supabase-server';
import { createAdminClient } from '@/lib/db/admin';
import { IS_DEV_MOCK } from '@/lib/dev-mock';
import type { JournalEntry } from './analytics';

const JOURNAL_FILE = path.join(process.cwd(), 'data', 'dev-journal-store.json');

const g = globalThis as unknown as {
  __ALPHA_JOURNAL_CACHE__?: JournalEntry[];
};

function loadDevJournal(): JournalEntry[] {
  if (g.__ALPHA_JOURNAL_CACHE__) return g.__ALPHA_JOURNAL_CACHE__;
  try {
    if (fs.existsSync(JOURNAL_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(JOURNAL_FILE, 'utf8'));
      if (Array.isArray(parsed)) {
        g.__ALPHA_JOURNAL_CACHE__ = parsed;
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  g.__ALPHA_JOURNAL_CACHE__ = [];
  return [];
}

function saveDevJournal(items: JournalEntry[]) {
  g.__ALPHA_JOURNAL_CACHE__ = items;
  try {
    fs.mkdirSync(path.dirname(JOURNAL_FILE), { recursive: true });
    fs.writeFileSync(JOURNAL_FILE, JSON.stringify(items, null, 2), 'utf8');
  } catch {
    // ignore
  }
}

export async function listJournalEntries(
  userId: string,
  role: 'admin' | 'client',
  filterClientId?: string
): Promise<JournalEntry[]> {
  if (IS_DEV_MOCK) {
    const items = loadDevJournal();
    return items
      .filter((e) => {
        if (role === 'client') return e.userId === userId;
        return filterClientId ? e.userId === filterClientId : e.userId === userId;
      })
      .sort((a, b) => b.tradeDate.localeCompare(a.tradeDate) || b.createdAt.localeCompare(a.createdAt));
  }

  const db =
    role === 'admin' && process.env.SUPABASE_SERVICE_ROLE_KEY
      ? createAdminClient()
      : await createServerClient();
  const targetId = role === 'admin' && filterClientId ? filterClientId : userId;
  const { data } = await db
    .from('trading_journal_entries')
    .select('*')
    .eq('user_id', targetId)
    .order('trade_date', { ascending: false });

  return (data ?? []).map((row: Record<string, unknown>) => ({
    id: String(row.id),
    userId: String(row.user_id),
    tradeDate: String(row.trade_date),
    symbol: String(row.symbol),
    instrument: row.instrument as JournalEntry['instrument'],
    direction: row.direction as JournalEntry['direction'],
    entryPrice: Number(row.entry_price),
    exitPrice: Number(row.exit_price),
    positionSize: Number(row.position_size),
    riskUsd: Number(row.risk_usd),
    resultUsd: Number(row.result_usd),
    strategy: String(row.strategy ?? ''),
    setup: String(row.setup ?? ''),
    marketConditions: String(row.market_conditions ?? ''),
    entryReasoning: String(row.entry_reasoning ?? ''),
    exitReasoning: String(row.exit_reasoning ?? ''),
    mistakes: Array.isArray(row.mistakes) ? (row.mistakes as string[]) : [],
    lessonsLearned: String(row.lessons_learned ?? ''),
    optionContract: (row.option_contract as JournalEntry['optionContract']) ?? null,
    screenshotUrl: row.screenshot_url ? String(row.screenshot_url) : null,
    consultantComment: row.consultant_comment ? String(row.consultant_comment) : null,
    createdAt: String(row.created_at),
  }));
}

export async function createJournalEntry(
  entry: Omit<JournalEntry, 'id' | 'createdAt'>
): Promise<JournalEntry> {
  const now = new Date().toISOString();
  if (IS_DEV_MOCK) {
    const items = loadDevJournal();
    const created: JournalEntry = {
      ...entry,
      id: `jrn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: now,
    };
    saveDevJournal([created, ...items]);
    return created;
  }

  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from('trading_journal_entries')
    .insert({
      user_id: entry.userId,
      trade_date: entry.tradeDate,
      symbol: entry.symbol,
      instrument: entry.instrument,
      direction: entry.direction,
      entry_price: entry.entryPrice,
      exit_price: entry.exitPrice,
      position_size: entry.positionSize,
      risk_usd: entry.riskUsd,
      result_usd: entry.resultUsd,
      strategy: entry.strategy,
      setup: entry.setup,
      market_conditions: entry.marketConditions,
      entry_reasoning: entry.entryReasoning,
      exit_reasoning: entry.exitReasoning,
      mistakes: entry.mistakes,
      lessons_learned: entry.lessonsLearned,
      option_contract: entry.optionContract ?? null,
      screenshot_url: entry.screenshotUrl ?? null,
      consultant_comment: entry.consultantComment ?? null,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return { ...entry, id: String(data.id), createdAt: String(data.created_at) };
}

export async function deleteJournalEntry(
  id: string,
  userId: string,
  role: 'admin' | 'client'
): Promise<boolean> {
  if (IS_DEV_MOCK) {
    const items = loadDevJournal();
    const target = items.find((e) => e.id === id);
    if (!target) return false;
    if (role !== 'admin' && target.userId !== userId) return false;
    saveDevJournal(items.filter((e) => e.id !== id));
    return true;
  }

  const supabase = await createServerClient();
  let query = supabase.from('trading_journal_entries').delete().eq('id', id);
  if (role !== 'admin') query = query.eq('user_id', userId);
  const { error } = await query;
  return !error;
}

export async function updateJournalConsultantComment(
  id: string,
  comment: string
): Promise<boolean> {
  if (IS_DEV_MOCK) {
    const items = loadDevJournal();
    const idx = items.findIndex((e) => e.id === id);
    if (idx === -1) return false;
    items[idx] = { ...items[idx], consultantComment: comment };
    saveDevJournal(items);
    return true;
  }

  const db = process.env.SUPABASE_SERVICE_ROLE_KEY
    ? createAdminClient()
    : await createServerClient();
  const { error } = await db
    .from('trading_journal_entries')
    .update({ consultant_comment: comment })
    .eq('id', id);
  return !error;
}
