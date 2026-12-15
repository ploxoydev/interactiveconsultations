/**
 * Admin: Host Session Control Panel
 * Real-time session management with module navigation
 */
import { requireAdmin } from '@/lib/auth';
import { HostPanel } from './host-panel';

export default async function HostSessionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;

  return <HostPanel sessionId={id} />;
}
