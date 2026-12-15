import { requireAuth } from '@/lib/auth';
import { SimulatorsClient } from '@/components/simulators/simulators-client';

export default async function SimulatorsPage() {
  await requireAuth();
  return <SimulatorsClient />;
}
