import { createServerClient } from '@/lib/db/supabase-server';
import { createAdminClient } from '@/lib/db/admin';
import { requireAdmin, IS_DEV_MOCK, MOCK_CLIENT, MOCK_ENTITLEMENTS, MOCK_MODULES } from '@/lib/auth';
import { getAllMockProgress } from '@/lib/progress/mock-progress';
import {
  Table, TableHeader, TableBody, TableRow, TableHead, TableCell,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { ClientForm } from '@/components/admin/client-form';
import { EntitlementActions } from '@/components/admin/entitlement-actions';
import { formatRelativeTime } from '@/lib/utils';
import { Avatar } from '@/components/ui/avatar';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export default async function ClientsPage() {
  await requireAdmin();

  type ClientRow = {
    id: string;
    email: string;
    full_name: string;
    last_seen_at: string | null;
    created_at: string;
    entitlements: { topic_id: string; expires_at: string | null }[];
    doneCount: number;
    inProgressCount: number;
  };

  let clients: ClientRow[] = [];
  let totalModules = MOCK_MODULES.length;

  if (IS_DEV_MOCK) {
    const allProg = getAllMockProgress();
    const countFor = (userId: string) => ({
      doneCount: allProg.filter((p) => p.user_id === userId && p.status === 'done').length,
      inProgressCount: allProg.filter((p) => p.user_id === userId && p.status === 'in_progress').length,
    });

    clients = [
      {
        id: MOCK_CLIENT.id,
        email: MOCK_CLIENT.email,
        full_name: MOCK_CLIENT.full_name,
        last_seen_at: MOCK_CLIENT.last_seen_at,
        created_at: MOCK_CLIENT.created_at,
        entitlements: MOCK_ENTITLEMENTS
          .filter((e) => e.user_id === MOCK_CLIENT.id)
          .map((e) => ({ topic_id: e.topic_id, expires_at: e.expires_at })),
        ...countFor(MOCK_CLIENT.id),
      },
      {
        id: 'mock-client-002',
        email: 'client2@test.local',
        full_name: 'Новый Клиент',
        last_seen_at: null,
        created_at: new Date().toISOString(),
        entitlements: [],
        ...countFor('mock-client-002'),
      },
    ];
  } else {
    const db = process.env.SUPABASE_SERVICE_ROLE_KEY
      ? createAdminClient()
      : await createServerClient();

    const [
      { data: profilesData },
      { data: entitlementsData },
      { data: progressData },
      { count: modulesCount },
    ] = await Promise.all([
      db
        .from('profiles')
        .select('id, email, full_name, last_seen_at, created_at')
        .eq('role', 'client')
        .order('created_at', { ascending: false }),
      db
        .from('entitlements')
        .select('user_id, topic_id, expires_at'),
      db
        .from('module_progress')
        .select('user_id, status'),
      db
        .from('modules')
        .select('id', { count: 'exact', head: true }),
    ]);

    if (typeof modulesCount === 'number' && modulesCount > 0) {
      totalModules = modulesCount;
    }

    const entMap = new Map<string, { topic_id: string; expires_at: string | null }[]>();
    for (const row of entitlementsData ?? []) {
      const list = entMap.get(row.user_id) ?? [];
      list.push({ topic_id: row.topic_id, expires_at: row.expires_at });
      entMap.set(row.user_id, list);
    }

    const progMap = new Map<string, { doneCount: number; inProgressCount: number }>();
    for (const row of progressData ?? []) {
      const cur = progMap.get(row.user_id) ?? { doneCount: 0, inProgressCount: 0 };
      if (row.status === 'done') cur.doneCount += 1;
      else if (row.status === 'in_progress') cur.inProgressCount += 1;
      progMap.set(row.user_id, cur);
    }

    clients = (profilesData ?? []).map((c) => {
      const counts = progMap.get(c.id) ?? { doneCount: 0, inProgressCount: 0 };
      return {
        ...c,
        full_name: c.full_name ?? '',
        entitlements: entMap.get(c.id) ?? [],
        ...counts,
      };
    });
  }

  const topicLabels: Record<string, string> = {
    topic_1: 'Тема 1',
    topic_2: 'Тема 2',
    bundle: 'Пакет',
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Клиенты</h1>
          <p className="text-sm text-slate-400 mt-1">
            {clients.length} клиентов на платформе
          </p>
        </div>
        <ClientForm />
      </div>

      {!clients.length ? (
        <div className="text-center py-16 text-slate-500">
          <p>Клиентов пока нет.</p>
          <p className="text-sm mt-1">Создайте первого клиента с помощью кнопки выше.</p>
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Клиент</TableHead>
              <TableHead>Доступ к темам</TableHead>
              <TableHead>Прогресс</TableHead>
              <TableHead>Последняя активность</TableHead>
              <TableHead>Управление доступом</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {clients.map((client) => {
              const activeEntitlements = client.entitlements.filter(
                (e) => !e.expires_at || new Date(e.expires_at) > new Date()
              );
              const pct = totalModules > 0 ? Math.round((client.doneCount / totalModules) * 100) : 0;

              return (
                <TableRow key={client.id}>
                  <TableCell>
                    <Link
                      href={`/admin/clients/${client.id}`}
                      className="flex items-center gap-3 hover:text-emerald-400 transition-colors"
                    >
                      <Avatar name={client.full_name || client.email} size="sm" />
                      <div>
                        <div className="font-medium text-slate-100">
                          {client.full_name || '—'}
                        </div>
                        <div className="text-xs text-slate-500">{client.email}</div>
                      </div>
                    </Link>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1.5">
                      {activeEntitlements.length === 0 ? (
                        <Badge variant="secondary">Нет доступа</Badge>
                      ) : (
                        activeEntitlements.map((e) => (
                          <Badge key={e.topic_id} variant="default">
                            {topicLabels[e.topic_id] ?? e.topic_id}
                          </Badge>
                        ))
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    {client.doneCount === 0 && client.inProgressCount === 0 ? (
                      <span className="text-xs text-slate-500">Не начал</span>
                    ) : (
                      <div className="space-y-1 min-w-[90px]">
                        <div className="text-xs font-mono text-emerald-400">
                          {client.doneCount}/{totalModules} ({pct}%)
                        </div>
                        {client.inProgressCount > 0 && (
                          <div className="text-[10px] text-amber-400">
                            В процессе: {client.inProgressCount}
                          </div>
                        )}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <span className="text-sm text-slate-400">
                      {formatRelativeTime(client.last_seen_at)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <EntitlementActions
                      userId={client.id}
                      currentEntitlements={client.entitlements}
                    />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
