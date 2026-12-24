import { requireAdmin, IS_DEV_MOCK, MOCK_CLIENT } from '@/lib/auth';
import { createServerClient } from '@/lib/db/supabase-server';
import { createAdminClient } from '@/lib/db/admin';
import { SessionManager, type SessionClientOption } from './session-manager';

export const dynamic = 'force-dynamic';

interface Props {
  searchParams: Promise<{ clientId?: string }>;
}

export default async function SessionsPage({ searchParams }: Props) {
  await requireAdmin();
  const { clientId: initialClientId } = await searchParams;

  let clients: SessionClientOption[] = [];

  if (IS_DEV_MOCK) {
    clients = [
      { id: MOCK_CLIENT.id, full_name: MOCK_CLIENT.full_name, email: MOCK_CLIENT.email },
      { id: 'mock-client-002', full_name: 'Новый Клиент', email: 'client2@test.local' },
    ];
  } else {
    const db = process.env.SUPABASE_SERVICE_ROLE_KEY
      ? createAdminClient()
      : await createServerClient();
    const { data } = await db
      .from('profiles')
      .select('id, full_name, email')
      .eq('role', 'client')
      .order('created_at', { ascending: false });

    clients = (data ?? []).map((c) => ({
      id: String(c.id),
      full_name: String(c.full_name ?? ''),
      email: String(c.email ?? ''),
    }));
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Управление сессиями</h1>
        <p className="text-slate-400 mt-1">
          Выберите клиента и курс — у него в личном кабинете сразу появится кнопка подключения к живой сессии.
        </p>
      </div>
      <SessionManager clients={clients} initialClientId={initialClientId} />
    </div>
  );
}
