'use client';

/**
 * Session Manager — select client & topic, create sessions, list active/ended, link to host panel
 */
import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import type { LiveSession } from '@/types';
import { Plus, Radio, Square, ExternalLink, Loader2, Copy, Check, Users } from 'lucide-react';

export interface SessionClientOption {
  id: string;
  full_name: string;
  email: string;
}

interface SessionManagerProps {
  clients: SessionClientOption[];
  initialClientId?: string;
}

const TOPIC_OPTIONS = [
  { id: 'topic_1', title: 'Основы инвестирования', slug: 'osnovy-investirovaniya', firstModule: 'zachem-investirovat' },
  { id: 'topic_2', title: 'Дейтрейдинг опционами: 0–1 DTE', slug: 'optsionniy-treyding', firstModule: 'vvedenie-0-1-dte' },
];

export function SessionManager({ clients, initialClientId }: SessionManagerProps) {
  const [sessions, setSessions] = useState<LiveSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [clientId, setClientId] = useState(
    () =>
      (initialClientId && clients.some((c) => c.id === initialClientId) ? initialClientId : '') ||
      clients[0]?.id ||
      ''
  );
  const [topicId, setTopicId] = useState('topic_1');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const clientMap = useMemo(() => {
    const map = new Map<string, SessionClientOption>();
    for (const c of clients) map.set(c.id, c);
    return map;
  }, [clients]);

  const fetchSessions = useCallback(async () => {
    try {
      const res = await fetch('/api/sessions', { cache: 'no-store' });
      const data = await res.json();
      setSessions(data.sessions ?? []);
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSessions();
    const interval = setInterval(fetchSessions, 5000);
    return () => clearInterval(interval);
  }, [fetchSessions]);

  const handleCreate = async () => {
    if (!clientId) return;
    setCreating(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId, topicId }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setErrorMsg(d.error || 'Не удалось создать сессию');
        return;
      }
      await fetchSessions();
    } catch {
      setErrorMsg('Ошибка сети при создании сессии');
    } finally {
      setCreating(false);
    }
  };

  const handleEnd = async (id: string) => {
    try {
      await fetch(`/api/sessions/${id}`, { method: 'DELETE' });
      await fetchSessions();
    } catch {
      /* ignore */
    }
  };

  const active = sessions.filter((s) => s.status === 'active');
  const ended = sessions.filter((s) => s.status === 'ended');

  return (
    <div className="space-y-8">
      {/* Create Session */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
        <h2 className="text-lg font-semibold text-white flex items-center gap-2">
          <Plus className="h-5 w-5 text-emerald-500" />
          Новая сессия
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm text-slate-400 mb-1">Клиент</label>
            {clients.length > 0 ? (
              <select
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.full_name || 'Без имени'} ({c.email})
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                placeholder="Нет зарегистрированных клиентов"
              />
            )}
          </div>
          <div>
            <label className="block text-sm text-slate-400 mb-1">Курс / тема разбора</label>
            <select
              value={topicId}
              onChange={(e) => setTopicId(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {TOPIC_OPTIONS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        {errorMsg && (
          <p className="text-xs text-rose-400">{errorMsg}</p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleCreate}
            disabled={creating || !clientId}
            className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white px-6 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
          >
            {creating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            Начать живую сессию
          </button>
          <span className="text-xs text-slate-500">
            Клиент увидит приглашение с кнопкой «Подключиться» прямо у себя в кабинете.
          </span>
        </div>
      </div>

      {/* Active Sessions */}
      <div className="space-y-3">
        <h2 className="text-lg font-semibold text-white flex items-center gap-2">
          <Radio className="h-5 w-5 text-emerald-500 animate-pulse" />
          Активные сессии ({active.length})
        </h2>
        {loading ? (
          <div className="text-slate-400 text-sm flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" /> Загрузка...
          </div>
        ) : active.length === 0 ? (
          <p className="text-slate-500 text-sm">Нет активных сессий</p>
        ) : (
          <div className="space-y-2">
            {active.map((s) => (
              <SessionCard
                key={s.id}
                session={s}
                client={clientMap.get(s.client_id)}
                onEnd={handleEnd}
              />
            ))}
          </div>
        )}
      </div>

      {/* Ended Sessions */}
      {ended.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-400 flex items-center gap-2">
            <Square className="h-5 w-5" />
            Завершённые сессии ({ended.length})
          </h2>
          <div className="space-y-2">
            {ended.map((s) => (
              <SessionCard
                key={s.id}
                session={s}
                client={clientMap.get(s.client_id)}
                onEnd={handleEnd}
                ended
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function SessionCard({
  session,
  client,
  onEnd,
  ended = false,
}: {
  session: LiveSession;
  client?: SessionClientOption;
  onEnd: (id: string) => void;
  ended?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const startedAt = new Date(session.started_at).toLocaleString('ru-RU');
  const endedAt = session.ended_at
    ? new Date(session.ended_at).toLocaleString('ru-RU')
    : null;

  const topicMeta = TOPIC_OPTIONS.find((t) => t.id === session.topic_id) ?? TOPIC_OPTIONS[0];
  const clientPath = `/app/${topicMeta.slug}/${topicMeta.firstModule}?session=${session.id}`;

  const handleCopyLink = async () => {
    try {
      const fullUrl =
        typeof window !== 'undefined' ? `${window.location.origin}${clientPath}` : clientPath;
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* fallback */
    }
  };

  return (
    <div
      className={`border rounded-xl p-5 space-y-3 ${
        ended
          ? 'bg-slate-900/50 border-slate-800/50'
          : 'bg-slate-900 border-slate-700 shadow-md'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="font-mono text-sm font-semibold text-slate-200">
            {client ? `${client.full_name || client.email}` : session.id}
          </span>
          <span
            className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${
              ended
                ? 'bg-slate-800 text-slate-400'
                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
            }`}
          >
            {ended ? 'Завершена' : 'Активна'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {!ended && (
            <>
              <Link
                href={`/admin/sessions/${session.id}`}
                className="bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-sm shadow-emerald-900/50"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Пульт управления
              </Link>
              <button
                onClick={() => onEnd(session.id)}
                className="bg-slate-800 hover:bg-rose-950/80 text-slate-400 hover:text-rose-300 border border-slate-700 hover:border-rose-800 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
              >
                Завершить
              </button>
            </>
          )}
        </div>
      </div>

      <div className="text-xs text-slate-400 flex flex-wrap gap-x-6 gap-y-1">
        <span>
          Клиент:{' '}
          <strong className="text-slate-200">
            {client ? `${client.full_name || 'Без имени'} (${client.email})` : session.client_id}
          </strong>
        </span>
        <span>
          Курс: <strong className="text-emerald-300">{topicMeta.title}</strong>
        </span>
        <span>Начало: {startedAt}</span>
        {endedAt && <span>Конец: {endedAt}</span>}
      </div>

      {!ended && (
        <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-950/60 p-3 rounded-lg border border-slate-800/80">
          <div className="flex-1 min-w-[200px]">
            <span className="text-[11px] text-slate-400 font-medium block mb-0.5">
              Резервная ссылка (у клиента также появляется кнопка автоматически):
            </span>
            <code className="text-xs text-emerald-400 font-mono truncate block">
              {clientPath}
            </code>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleCopyLink}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                copied
                  ? 'bg-emerald-500 text-white'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
              }`}
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-white" />
                  Скопировано!
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Скопировать ссылку
                </>
              )}
            </button>
            <a
              href={clientPath}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-purple-600/30 hover:bg-purple-600/50 text-purple-200 border border-purple-500/40 transition-colors flex items-center gap-1.5"
            >
              <Users className="h-3.5 w-3.5" />
              Войти как клиент
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
