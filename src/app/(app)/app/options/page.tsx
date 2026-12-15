import { requireAuth } from '@/lib/auth';
import { OptionsPlaygroundClient } from '@/components/options/options-playground-client';

export default async function OptionsPlaygroundPage() {
  await requireAuth();
  return <OptionsPlaygroundClient />;
}
