import { requireAdmin } from '@/lib/auth';
import { TradingJournalClient } from '@/components/journal/trading-journal-client';

export const dynamic = 'force-dynamic';

interface Props {
  searchParams: Promise<{ clientId?: string }>;
}

export default async function AdminJournalPage({ searchParams }: Props) {
  await requireAdmin();
  const { clientId } = await searchParams;

  return (
    <TradingJournalClient
      clientId={clientId}
      readOnly={Boolean(clientId)}
      heading={clientId ? 'Торговый журнал клиента' : 'Торговый журнал консультанта'}
    />
  );
}
