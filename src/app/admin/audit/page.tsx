import { requireAdmin, IS_DEV_MOCK, MOCK_CLIENT } from '@/lib/auth';
import { createServerClient } from '@/lib/db/supabase-server';
import {
  Table, TableHeader, TableBody, TableRow, TableHead, TableCell,
} from '@/components/ui/table';

export default async function AuditPage() {
  await requireAdmin();

  type AuditRow = { id: string; action: string; target_id: string | null; meta: Record<string, unknown> | null; created_at: string; actor_id: string };
  let logs: AuditRow[] = [];

  if (IS_DEV_MOCK) {
    logs = [
      { id: '1', action: 'grant_entitlement', target_id: MOCK_CLIENT.id, meta: { topic_id: 'topic_1' }, created_at: new Date(Date.now() - 3600000).toISOString(), actor_id: 'mock-admin-001' },
      { id: '2', action: 'create_client', target_id: MOCK_CLIENT.id, meta: { email: MOCK_CLIENT.email }, created_at: new Date(Date.now() - 86400000).toISOString(), actor_id: 'mock-admin-001' },
      { id: '3', action: 'create_client', target_id: 'mock-client-002', meta: { email: 'client2@test.local' }, created_at: new Date(Date.now() - 172800000).toISOString(), actor_id: 'mock-admin-001' },
    ];
  } else {
    const supabase = await createServerClient();
    const { data } = await supabase
      .from('audit_log')
      .select('id, action, target_id, meta, created_at, actor_id')
      .order('created_at', { ascending: false })
      .limit(100);
    logs = (data ?? []) as AuditRow[];
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-100">Лог действий</h1>
        <p className="text-sm text-slate-400 mt-1">Последние 100 записей</p>
      </div>

      {!logs.length ? (
        <p className="text-slate-500">Действий пока не было.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Дата</TableHead>
              <TableHead>Действие</TableHead>
              <TableHead>Цель</TableHead>
              <TableHead>Детали</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {logs.map((log) => (
              <TableRow key={log.id}>
                <TableCell className="text-xs text-slate-500 font-mono whitespace-nowrap">
                  {new Date(log.created_at).toLocaleString('ru-RU')}
                </TableCell>
                <TableCell>
                  <span className="text-sm font-medium text-slate-200">{log.action}</span>
                </TableCell>
                <TableCell className="text-xs text-slate-500 font-mono">
                  {log.target_id ?? '—'}
                </TableCell>
                <TableCell>
                  {log.meta && Object.keys(log.meta).length > 0 ? (
                    <code className="text-xs text-slate-400 bg-slate-950 rounded px-2 py-0.5">
                      {JSON.stringify(log.meta)}
                    </code>
                  ) : '—'}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
