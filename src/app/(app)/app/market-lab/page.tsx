import { requireAuth, IS_DEV_MOCK } from '@/lib/auth';
import { listSessions } from '@/lib/realtime/session-store';
import { MarketLabClient } from '@/components/market/market-lab-client';

export default async function MarketLabPage() {
  const user = await requireAuth();
  const activeSession = listSessions().find(
    (s) => s.status === 'active' && (IS_DEV_MOCK || user.role === 'admin' || s.client_id === user.id)
  );

  return <MarketLabClient activeSessionId={activeSession?.id ?? null} />;
}
