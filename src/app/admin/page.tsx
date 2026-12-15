import Link from 'next/link';
import { requireAdmin, IS_DEV_MOCK, MOCK_CLIENT } from '@/lib/auth';
import { createServerClient } from '@/lib/db/supabase-server';
import { Users, Radio, ArrowRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { formatRelativeTime } from '@/lib/utils';

export default async function AdminDashboard() {
  await requireAdmin();

  let clientCount = 0;
  let sessionCount = 0;
  let recentAudit: { id: string; action: string; target_id: string; created_at: string }[] = [];

  if (IS_DEV_MOCK) {
    clientCount = 2;
    sessionCount = 0;
    recentAudit = [
      { id: '1', action: 'grant_entitlement', target_id: MOCK_CLIENT.id, created_at: new Date(Date.now() - 3600000).toISOString() },
      { id: '2', action: 'create_client', target_id: MOCK_CLIENT.id, created_at: new Date(Date.now() - 86400000).toISOString() },
    ];
  } else {
    const supabase = await createServerClient();

    const { count: cc } = await supabase
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .eq('role', 'client');
    clientCount = cc ?? 0;

    const { count: sc } = await supabase
      .from('live_sessions')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'active');
    sessionCount = sc ?? 0;

    const { data: ra } = await supabase
      .from('audit_log')
      .select('id, action, target_id, created_at')
      .order('created_at', { ascending: false })
      .limit(5);
    recentAudit = ra ?? [];
  }

  return (
    <div className="max-w-4xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-100">Обзор</h1>
        <p className="text-sm text-slate-400 mt-1">Панель управления платформой</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 mb-8">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-emerald-500/10">
                <Users className="h-5 w-5 text-emerald-400" />
              </div>
              <div>
                <p className="text-xs text-slate-500">Клиентов</p>
                <p className="text-3xl font-bold font-mono text-slate-100 tabular-nums">
                  {clientCount}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-teal-500/10">
                <Radio className="h-5 w-5 text-teal-400" />
              </div>
              <div>
                <p className="text-xs text-slate-500">Активных сессий</p>
                <p className="text-3xl font-bold font-mono text-slate-100 tabular-nums">
                  {sessionCount}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick actions */}
      <div className="mb-8 flex gap-3">
        <Button asChild>
          <Link href="/admin/clients" className="inline-flex items-center gap-2">
            <Users className="h-4 w-4" />
            <span>Управление клиентами</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/admin/sessions" className="inline-flex items-center gap-2">
            <Radio className="h-4 w-4" />
            <span>Начать сессию</span>
          </Link>
        </Button>
      </div>

      {/* Recent audit */}
      {recentAudit.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">
            Последние действия
          </h2>
          <div className="space-y-2">
            {recentAudit.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between py-2 px-3 rounded-lg bg-slate-900/50 border border-slate-800 text-sm"
              >
                <span className="text-slate-300">{entry.action}</span>
                <span className="text-xs text-slate-500">{formatRelativeTime(entry.created_at)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
