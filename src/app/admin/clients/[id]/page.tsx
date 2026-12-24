import { notFound } from 'next/navigation';
import Link from 'next/link';
import { requireAdmin, IS_DEV_MOCK, MOCK_CLIENT, MOCK_ENTITLEMENTS, MOCK_MODULES, MOCK_TOPICS } from '@/lib/auth';
import { createServerClient } from '@/lib/db/supabase-server';
import { createAdminClient } from '@/lib/db/admin';
import { getMockProgressForUser } from '@/lib/progress/mock-progress';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EntitlementActions } from '@/components/admin/entitlement-actions';
import { ClientCrmPanels } from '@/components/admin/client-crm-panels';
import { formatDate, formatRelativeTime } from '@/lib/utils';
import { ArrowLeft } from 'lucide-react';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ id: string }>;
}

export default async function ClientDetailPage({ params }: Props) {
  const { id } = await params;
  await requireAdmin();

  let client: { id: string; email: string; full_name: string; created_at: string; last_seen_at: string | null } | null = null;
  let entitlements: { topic_id: string; expires_at: string | null; granted_at: string }[] = [];
  let topics: { id: string; title: string; order: number }[] = [];
  let modulesList: { id: string; topic_id: string; title: string; order: number }[] = [];
  let progress: { module_id: string; status: string; completed_at: string | null; last_block_id: string | null }[] = [];

  if (IS_DEV_MOCK) {
    if (id === MOCK_CLIENT.id) {
      client = {
        id: MOCK_CLIENT.id,
        email: MOCK_CLIENT.email,
        full_name: MOCK_CLIENT.full_name,
        created_at: MOCK_CLIENT.created_at,
        last_seen_at: MOCK_CLIENT.last_seen_at,
      };
      entitlements = MOCK_ENTITLEMENTS
        .filter((e) => e.user_id === id)
        .map((e) => ({ topic_id: e.topic_id, expires_at: e.expires_at, granted_at: e.granted_at }));
    } else if (id === 'mock-client-002') {
      client = {
        id: 'mock-client-002',
        email: 'client2@test.local',
        full_name: 'Новый Клиент',
        created_at: new Date().toISOString(),
        last_seen_at: null,
      };
    }
    topics = MOCK_TOPICS.map((t) => ({ id: t.id, title: t.title, order: t.order }));
    modulesList = MOCK_MODULES.map((m) => ({ id: m.id, topic_id: m.topic_id, title: m.title, order: m.order }));
    progress = getMockProgressForUser(id).map((p) => ({
      module_id: p.module_id,
      status: p.status,
      completed_at: p.completed_at,
      last_block_id: p.last_block_id,
    }));
  } else {
    const db = process.env.SUPABASE_SERVICE_ROLE_KEY
      ? createAdminClient()
      : await createServerClient();

    const { data: c } = await db
      .from('profiles')
      .select('*')
      .eq('id', id)
      .eq('role', 'client')
      .single();
    client = c;

    if (client) {
      const [{ data: e }, { data: t }, { data: m }, { data: p }] = await Promise.all([
        db
          .from('entitlements')
          .select('topic_id, expires_at, granted_at')
          .eq('user_id', id),
        db
          .from('topics')
          .select('id, title, order')
          .order('order'),
        db
          .from('modules')
          .select('id, topic_id, title, order')
          .order('order'),
        db
          .from('module_progress')
          .select('module_id, status, completed_at, last_block_id')
          .eq('user_id', id),
      ]);

      entitlements = e ?? [];
      topics = t ?? [];
      modulesList = m ?? [];
      progress = p ?? [];
    }
  }

  if (!client) notFound();

  const progressMap = new Map(progress.map((p) => [p.module_id, p]));
  const totalDone = progress.filter((p) => p.status === 'done').length;
  const totalInProgress = progress.filter((p) => p.status === 'in_progress').length;
  const totalModules = modulesList.length;
  const overallPct = totalModules > 0 ? Math.round((totalDone / totalModules) * 100) : 0;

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
      <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
        <div className="flex items-start gap-4">
          <Avatar name={client.full_name || client.email} size="lg" />
          <div>
            <h1 className="text-2xl font-bold text-slate-100">{client.full_name || 'Без имени'}</h1>
            <p className="text-slate-400 text-sm">{client.email}</p>
            <p className="text-xs text-slate-600 mt-1">
              Зарегистрирован {formatDate(client.created_at)} · Последняя активность: {formatRelativeTime(client.last_seen_at)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/admin/sessions?clientId=${encodeURIComponent(id)}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-purple-500/40 bg-purple-500/10 text-purple-300 hover:bg-purple-500/20 text-xs font-semibold transition-colors"
          >
            Начать живую сессию →
          </Link>
          <Link
            href={`/admin/portfolio?clientId=${encodeURIComponent(id)}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-sky-500/40 bg-sky-500/10 text-sky-300 hover:bg-sky-500/20 text-xs font-semibold transition-colors"
          >
            Портфель клиента →
          </Link>
          <Link
            href={`/admin/journal?clientId=${encodeURIComponent(id)}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 text-xs font-semibold transition-colors"
          >
            Торговый журнал клиента →
          </Link>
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
              currentEntitlements={entitlements.map((e) => ({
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
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Прогресс по модулям</CardTitle>
              <span className="text-xs font-mono text-emerald-400">
                {totalDone} / {totalModules} ({overallPct}%)
              </span>
            </div>
          </CardHeader>
          <CardContent>
            {!progress.length ? (
              <p className="text-sm text-slate-500">Клиент ещё не начал обучение</p>
            ) : (
              <div className="space-y-5">
                {/* Summary bar */}
                <div className="space-y-1.5">
                  <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full transition-all"
                      style={{ width: `${overallPct}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Завершено: {totalDone} · В процессе: {totalInProgress} · Не начато: {Math.max(0, totalModules - totalDone - totalInProgress)}
                  </p>
                </div>

                {/* Grouped by topic */}
                {topics.map((topic) => {
                  const topicModules = modulesList
                    .filter((m) => m.topic_id === topic.id)
                    .sort((a, b) => a.order - b.order);
                  if (!topicModules.length) return null;

                  const topicStarted = topicModules.some((m) => progressMap.has(m.id));
                  if (!topicStarted) return null;

                  const topicDone = topicModules.filter(
                    (m) => progressMap.get(m.id)?.status === 'done'
                  ).length;

                  return (
                    <div key={topic.id} className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-200">{topic.title}</span>
                        <span className="text-slate-500 font-mono">
                          {topicDone}/{topicModules.length}
                        </span>
                      </div>
                      <div className="space-y-2 pl-2 border-l border-slate-800">
                        {topicModules.map((mod) => {
                          const entry = progressMap.get(mod.id);
                          const status = (entry?.status ?? 'not_started') as keyof typeof statusLabel;
                          return (
                            <div key={mod.id} className="flex items-center justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <span className="text-xs text-slate-300 block truncate">
                                  {mod.title}
                                </span>
                                {entry?.completed_at && (
                                  <span className="text-[10px] text-slate-600">
                                    {formatDate(entry.completed_at)}
                                  </span>
                                )}
                              </div>
                              <Badge variant={statusVariant[status]} className="shrink-0 text-[10px]">
                                {statusLabel[status]}
                              </Badge>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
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
