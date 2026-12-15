import { requireAuth } from '@/lib/auth';
import { MarketReplayClient } from '@/components/replay/market-replay-client';

export default async function MarketReplayPage() {
  await requireAuth();
  return <MarketReplayClient />;
}
