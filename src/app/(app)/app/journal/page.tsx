import { requireAuth } from '@/lib/auth';
import { TradingJournalClient } from '@/components/journal/trading-journal-client';

export default async function TradingJournalPage() {
  await requireAuth();
  return <TradingJournalClient />;
}
