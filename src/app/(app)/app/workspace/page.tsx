import { requireAuth, IS_DEV_MOCK } from '@/lib/auth';
import { listSessions } from '@/lib/realtime/session-store';
import { ClientWorkspace } from '@/components/workspace/client-workspace';

export default async function ClientWorkspacePage() {
  const user = await requireAuth();
  const allSessions = listSessions();

  const activeSession =
    allSessions.find(
      (s) =>
        s.status === 'active' &&
        (IS_DEV_MOCK || user.role === 'admin' || s.client_id === user.id)
    ) ?? null;

  return (
    <ClientWorkspace
      userId={user.id}
      clientName={user.full_name}
      userRole={user.role}
      activeSession={activeSession}
    />
  );
}
