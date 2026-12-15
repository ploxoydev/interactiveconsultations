import { notFound } from 'next/navigation';
import Link from 'next/link';
import { requireAdmin, IS_DEV_MOCK, MOCK_CLIENT, MOCK_ENTITLEMENTS } from '@/lib/auth';
import { createServerClient } from '@/lib/db/supabase-server';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EntitlementActions } from '@/components/admin/entitlement-actions';
import { ClientCrmPanels } from '@/components/admin/client-crm-panels';
import { formatDate, formatRelativeTime } from '@/lib/utils';
import { ArrowLeft } from 'lucide-react';

interface Props {
  params: Promise<{ id: string }>;
}

export default async function ClientDetailPage({ params }: Props) {
  const { id } = await params;
  await requireAdmin();

  let client: { id: string; email: string; full_name: string; created_at: string; last_seen_at: string | null } | null = null;
  let entitlements: { topic_id: string; expires_at: string | null; granted_at: string }[] = [];
  let progress: { module_id: string; status: string; completed_at: string | null; modules: { title: string; order: number } | null }[] = [];

  if (IS_DEV_MOCK) {
    if (id === MOCK_CLIENT.id) {
      client = { id: MOCK_CLIENT.id, email: MOCK_CLIENT.email, full_name: MOCK_CLIENT.full_name, created_at: MOCK_CLIENT.created_at, last_seen_at: MOCK_CLIENT.last_seen_at };
      entitlements = MOCK_ENTITLEMENTS
        .filter((e) => e.user_id === id)
        .map((e) => ({ topic_id: e.topic_id, expires_at: e.expires_at, granted_at: e.granted_at }));
    } else if (id === 'mock-client-002') {
      client = { id: 'mock-client-002', email: 'client2@test.local', full_name: 'Новый Клиент', created_at: new Date().toISOString(), last_seen_at: null };
    }
    progress = [];
  } else {
    const supabase = await createServerClient();

    const { data: c } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', id)
      .eq('role', 'client')
      .single();
    client = c;

    if (client) {
      const { data: e } = await supabase
        .from('entitlements')
        .select('topic_id, expires_at, granted_at')
        .eq('user_id', id);
      entitlements = e ?? [];

      const { data: p } = await supabase
        .from('module_progress')
        .select('module_id, status, completed_at, modules(title, order)')
        .eq('user_id', id);
      progress = (p ?? []) as unknown as typeof progress;
    }
  }

  if (!client) notFound();

  const statusLabel = {
    done: 'Завершён',
    in_progress: 'В процессе',
    not_started: 'Не начат',
  } as const;

  const statusVariant = {
    done: 'default' as const,
    in_progress: 'amber' as const,
    not_started: 'secondary' as const,
  };

  return (
    <div className="max-w-4xl">
      <Link
        href="/admin/clients"
        className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200 transition-colors mb-6"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Все клиенты
      </Link>

      {/* Header */}
      <div className="flex items-start gap-4 mb-8">
        <Avatar name={client.full_name || client.email} size="lg" />
        <div>
          <h1 className="text-2xl font-bold text-slate-100">{client.full_name || 'Без имени'}</h1>
          <p className="text-slate-400 text-sm">{client.email}</p>
          <p className="text-xs text-slate-600 mt-1">
            Зарегистрирован {formatDate(client.created_at)} · Последняя активность: {formatRelativeTime(client.last_seen_at)}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Entitlements */}
        <Card>
          <CardHeader>
            <CardTitle>Доступ к темам</CardTitle>
          </CardHeader>
          <CardContent>
            <EntitlementActions
              userId={id}
              currentEntitlements={entitlements.map(e => ({
                topic_id: e.topic_id,
                expires_at: e.expires_at,
              }))}
            />
            {entitlements.length > 0 && (
              <div className="mt-4 space-y-2">
                {entitlements.map((e) => (
                  <div key={e.topic_id} className="text-xs text-slate-500">
                    {e.topic_id} — открыт {formatDate(e.granted_at)}
                    {e.expires_at && ` · истекает ${formatDate(e.expires_at)}`}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Progress */}
        <Card>
          <CardHeader>
            <CardTitle>Прогресс по модулям</CardTitle>
          </CardHeader>
          <CardContent>
            {!progress.length ? (
              <p className="text-sm text-slate-500">Клиент ещё не начал обучение</p>
            ) : (
              <div className="space-y-3">
                {progress.map((p) => (
                  <div key={p.module_id} className="flex items-center justify-between gap-2">
                    <span className="text-sm text-slate-300 flex-1 min-w-0 truncate">
                      {p.modules?.title ?? p.module_id}
                    </span>
                    <Badge variant={statusVariant[p.status as keyof typeof statusVariant]}>
                      {statusLabel[p.status as keyof typeof statusLabel]}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Consultant Notes, Assigned Materials & Assignments */}
      <ClientCrmPanels clientId={id} />
    </div>
  );
}
