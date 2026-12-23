'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/toast';
import { FileUploadButton } from '@/components/ui/file-upload-button';
import { useSession } from '@/lib/realtime/use-session';
import { DEFAULT_WORKSPACE_STATE } from '@/lib/realtime/workspace-defaults';
import { SharedWorkspacePanel } from '@/components/session/shared-workspace-panel';
import { CompetencyMapPanel } from '@/components/competencies/competency-map-panel';
import {
  extractAttachmentFromInstructions,
  isImageUrl,
  getFileDisplayName,
} from '@/lib/attachments';
import type {
  AssignmentItem,
  CollaborationMode,
  LiveSession,
  MaterialItem,
  RealtimeEvent,
  WorkspaceSharedState,
} from '@/types';
import {
  BookOpen,
  ClipboardCheck,
  Radio,
  Search,
  Clock,
  Send,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Loader2,
  ArrowRight,
} from 'lucide-react';

interface ClientWorkspaceProps {
  userId: string;
  clientName: string;
  userRole: 'admin' | 'client';
  activeSession: LiveSession | null;
}

const STATUS_LABEL: Record<AssignmentItem['status'], string> = {
  pending: 'К выполнению',
  submitted: 'На проверке',
  revision_requested: 'Нужна доработка',
  completed: 'Выполнено',
};

function ActiveSessionSyncCard({ initialSession }: { initialSession: LiveSession }) {
  const [mode, setMode] = useState<CollaborationMode>(initialSession.mode ?? 'presenter');
  const [workspace, setWorkspace] = useState<WorkspaceSharedState>(() => ({
    ...DEFAULT_WORKSPACE_STATE,
    ...((initialSession.state?.workspace as WorkspaceSharedState | undefined) ?? {}),
  }));

  const handleEvent = useCallback((event: RealtimeEvent) => {
    if (event.type === 'mode_change' && event.payload.mode) {
      setMode(event.payload.mode as CollaborationMode);
    } else if (event.type === 'workspace_view' && event.payload.activeView) {
      setWorkspace((prev) => ({
        ...prev,
        activeView: event.payload.activeView as WorkspaceSharedState['activeView'],
      }));
    } else if (event.type === 'shared_notes' && typeof event.payload.sharedNotes === 'string') {
      setWorkspace((prev) => ({ ...prev, sharedNotes: String(event.payload.sharedNotes) }));
    } else if (event.type === 'shared_chart') {
      setWorkspace((prev) => ({
        ...prev,
        ...(event.payload.chartSymbol ? { chartSymbol: String(event.payload.chartSymbol) } : {}),
        ...(event.payload.chartTimeframe ? { chartTimeframe: String(event.payload.chartTimeframe) } : {}),
        ...(Array.isArray(event.payload.chartAnnotations)
          ? { chartAnnotations: event.payload.chartAnnotations as WorkspaceSharedState['chartAnnotations'] }
          : {}),
      }));
    } else if (event.type === 'whiteboard_update' && Array.isArray(event.payload.whiteboardStrokes)) {
      setWorkspace((prev) => ({
        ...prev,
        whiteboardStrokes: event.payload.whiteboardStrokes as WorkspaceSharedState['whiteboardStrokes'],
      }));
    } else if (event.type === 'shared_portfolio' && event.payload.portfolioScenario) {
      setWorkspace((prev) => ({
        ...prev,
        portfolioScenario: event.payload.portfolioScenario as WorkspaceSharedState['portfolioScenario'],
      }));
    }
  }, []);

  const { connected, session } = useSession({
    sessionId: initialSession.id,
    role: 'client',
    onEvent: handleEvent,
  });

  useEffect(() => {
    if (!session) return;
    if (session.mode) setMode(session.mode);
    const ws = session.state?.workspace as WorkspaceSharedState | undefined;
    if (ws) setWorkspace({ ...DEFAULT_WORKSPACE_STATE, ...ws });
  }, [session]);

  const joinPath =
    initialSession.topic_id === 'topic_2'
      ? `/app/optsionniy-treyding/vvedenie-v-optsiony?session=${initialSession.id}`
      : `/app/osnovy-investirovaniya/zachem-investirovat?session=${initialSession.id}`;

  return (
    <div className="space-y-3">
      <div className="p-4 rounded-xl border border-emerald-500/40 bg-emerald-950/20 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Radio className={`h-5 w-5 ${connected ? 'text-emerald-400 animate-pulse' : 'text-amber-400'}`} />
          <div>
            <div className="text-sm font-bold text-slate-100">
              Активная консультационная сессия #{initialSession.id.replace(/^session-/, '').slice(-8)}
            </div>
            <div className="text-xs text-slate-400">
              {connected
                ? 'Синхронизация рабочего поля с консультантом активна в реальном времени'
                : 'Подключение к живому потоку консультации...'}
            </div>
          </div>
        </div>
        <Link
          href={joinPath}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
        >
          Открыть слайды сессии
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <SharedWorkspacePanel
        sessionId={initialSession.id}
        role="client"
        mode={mode}
        workspace={workspace}
        onWorkspaceUpdate={(next) => setWorkspace(next)}
      />
    </div>
  );
}

export function ClientWorkspace({ userId, clientName, userRole, activeSession }: ClientWorkspaceProps) {
  const { success, error } = useToast();
  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [drafts, setDrafts] = useState<Record<string, { content: string; attachment: string }>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  const loadWorkspaceData = useCallback(async () => {
    setLoading(true);
    try {
      const [matsRes, asgRes] = await Promise.all([
        fetch('/api/materials'),
        fetch('/api/assignments'),
      ]);
      if (matsRes.ok) {
        const md = await matsRes.json();
        setMaterials(md.materials ?? []);
      }
      if (asgRes.ok) {
        const ad = await asgRes.json();
        setAssignments(ad.assignments ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkspaceData();
  }, [loadWorkspaceData]);

  async function handleSubmitAssignment(assignmentId: string) {
    const draft = drafts[assignmentId] ?? { content: '', attachment: '' };
    if (draft.content.trim().length < 5) {
      error('Слишком короткий ответ', 'Напишите хотя бы 5 символов с вашими выводами');
      return;
    }

    setSubmittingId(assignmentId);
    try {
      const res = await fetch(`/api/assignments/${assignmentId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: draft.content.trim(),
          attachment_url: draft.attachment.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Не удалось отправить ответ');
      setAssignments((prev) =>
        prev.map((a) => (a.id === assignmentId ? data.assignment : a))
      );
      setDrafts((prev) => ({ ...prev, [assignmentId]: { content: '', attachment: '' } }));
      success('Работа отправлена консультанту', 'Вы увидите обратную связь сразу после проверки');
    } catch (e: unknown) {
      error('Ошибка отправки', e instanceof Error ? e.message : 'Не удалось отправить ответ');
    } finally {
      setSubmittingId(null);
    }
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
            ALPHA INVEST · Private Consulting &amp; Research
          </span>
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-100 mt-1">
            Рабочее пространство{clientName ? `: ${clientName}` : ''}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Ваши персональные исследования, практические задания от консультанта и живая совместная сессия.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/app/screener">
            <Button variant="outline" size="sm" className="gap-1.5">
              <Search className="h-3.5 w-3.5 text-emerald-400" />
              Скринер &amp; 10-K
            </Button>
          </Link>
          <Link href="/app/portfolio">
            <Button variant="outline" size="sm" className="gap-1.5">
              <Clock className="h-3.5 w-3.5 text-blue-400" />
              Портфель &amp; Машина времени
            </Button>
          </Link>
        </div>
      </div>

      {/* Live Collaboration Workspace (if active session exists) */}
      {activeSession ? (
        <ActiveSessionSyncCard initialSession={activeSession} />
      ) : (
        <Card className="border-slate-800 bg-slate-900/60">
          <CardContent className="p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center">
                <Radio className="h-5 w-5 text-slate-400" />
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-200">Нет активной живой консультации</div>
                <div className="text-xs text-slate-400">
                  Когда консультант запустит сессию и отправит ссылку, здесь появится общая доска, заметки и сценарий портфеля.
                </div>
              </div>
            </div>
            <Link href="/app">
              <Button variant="ghost" size="sm">
                К программам консультаций →
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
          Загрузка материалов и заданий...
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Assigned Research Materials */}
          <div className="lg:col-span-5 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <BookOpen className="h-4 w-4 text-emerald-400" />
                  Назначенные материалы ({materials.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {materials.length === 0 ? (
                  <p className="text-sm text-slate-500">Консультант ещё не назначил вам материалы.</p>
                ) : (
                  materials.map((mat) => (
                    <div
                      key={mat.id}
                      className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-100">{mat.title}</span>
                        <Badge variant="outline" className="text-[11px] shrink-0">
                          {mat.kind}
                        </Badge>
                      </div>
                      {mat.description && (
                        <p className="text-xs text-slate-400 leading-relaxed">{mat.description}</p>
                      )}
                      {mat.url && (
                        <Link
                          href={mat.url}
                          className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:underline pt-1"
                        >
                          Открыть материал <ExternalLink className="h-3 w-3" />
                        </Link>
                      )}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          {/* Practical Assignments */}
          <div className="lg:col-span-7 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <ClipboardCheck className="h-4 w-4 text-blue-400" />
                  Практические задания ({assignments.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {assignments.length === 0 ? (
                  <p className="text-sm text-slate-500">Пока нет назначенных заданий.</p>
                ) : (
                  assignments.map((asg) => {
                    const draft = drafts[asg.id] ?? { content: '', attachment: '' };
                    const latestSub = asg.submissions?.[asg.submissions.length - 1];
                    const canSubmit = userRole === 'client' && asg.status !== 'completed';
                    const parsedAsg = extractAttachmentFromInstructions(asg.instructions);

                    return (
                      <div
                        key={asg.id}
                        className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-sm font-bold text-slate-100">{asg.title}</h3>
                          <Badge
                            variant={
                              asg.status === 'completed'
                                ? 'default'
                                : asg.status === 'submitted'
                                  ? 'secondary'
                                  : 'outline'
                            }
                          >
                            {asg.status === 'completed' && <CheckCircle2 className="h-3 w-3 mr-1" />}
                            {asg.status === 'revision_requested' && <AlertCircle className="h-3 w-3 mr-1 text-amber-400" />}
                            {STATUS_LABEL[asg.status]}
                          </Badge>
                        </div>

                        <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">{parsedAsg.text}</p>

                        {parsedAsg.attachmentUrl && (
                          <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 space-y-1.5">
                            <a
                              href={parsedAsg.attachmentUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 hover:underline"
                            >
                              Файл от консультанта: {getFileDisplayName(parsedAsg.attachmentUrl)} <ExternalLink className="h-3 w-3" />
                            </a>
                            {isImageUrl(parsedAsg.attachmentUrl) && (
                              <div className="rounded-md overflow-hidden border border-slate-800 max-h-56 bg-slate-950">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={parsedAsg.attachmentUrl} alt="Материал задания" className="max-h-56 w-auto object-contain" />
                              </div>
                            )}
                          </div>
                        )}

                        {asg.feedback && (
                          <div className="p-3 rounded-lg bg-emerald-950/30 border border-emerald-500/30 text-xs space-y-1">
                            <div className="font-semibold text-emerald-300">Обратная связь консультанта:</div>
                            <p className="text-slate-200 whitespace-pre-wrap">{asg.feedback}</p>
                          </div>
                        )}

                        {latestSub && (
                          <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 text-xs space-y-1.5">
                            <div className="text-slate-400 font-medium">
                              Ваш последний ответ ({new Date(latestSub.submitted_at).toLocaleString('ru-RU')}):
                            </div>
                            <p className="text-slate-200 whitespace-pre-wrap">{latestSub.content}</p>
                            {latestSub.attachment_url && (
                              <div className="space-y-1.5 pt-1">
                                <a
                                  href={latestSub.attachment_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-xs text-emerald-400 hover:underline"
                                >
                                  Прикреплённый файл: {getFileDisplayName(latestSub.attachment_url)} <ExternalLink className="h-3 w-3" />
                                </a>
                                {isImageUrl(latestSub.attachment_url) && (
                                  <div className="rounded-md overflow-hidden border border-slate-800 max-h-56 bg-slate-950">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={latestSub.attachment_url} alt="Ваш файл" className="max-h-56 w-auto object-contain" />
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}

                        {canSubmit ? (
                          <div className="pt-2 border-t border-slate-800 space-y-2.5">
                            <textarea
                              value={draft.content}
                              onChange={(e) =>
                                setDrafts((prev) => ({
                                  ...prev,
                                  [asg.id]: { ...draft, content: e.target.value },
                                }))
                              }
                              rows={3}
                              placeholder="Введите ваши аналитические выводы, расчёты P/E / PEG, уровни или обоснование..."
                              className="w-full rounded-lg bg-slate-900 border border-slate-800 px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                            />
                            <FileUploadButton
                              value={draft.attachment}
                              onUploadComplete={(uploadedUrl) =>
                                setDrafts((prev) => ({
                                  ...prev,
                                  [asg.id]: { ...draft, attachment: uploadedUrl },
                                }))
                              }
                              onClear={() =>
                                setDrafts((prev) => ({
                                  ...prev,
                                  [asg.id]: { ...draft, attachment: '' },
                                }))
                              }
                              label="Прикрепить свой файл на проверку (PDF / Скриншот графика / Документ)"
                            />
                            <div className="flex flex-wrap items-center gap-2">
                              <input
                                value={draft.attachment}
                                onChange={(e) =>
                                  setDrafts((prev) => ({
                                    ...prev,
                                    [asg.id]: { ...draft, attachment: e.target.value },
                                  }))
                                }
                                placeholder="Или вставьте ссылку на график/документ (необязательно)"
                                className="flex-1 min-w-[200px] rounded-lg bg-slate-900 border border-slate-800 px-3 py-1.5 text-xs text-slate-100"
                              />
                              <Button
                                size="sm"
                                disabled={submittingId === asg.id}
                                onClick={() => handleSubmitAssignment(asg.id)}
                                className="gap-1.5"
                              >
                                {submittingId === asg.id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Send className="h-3.5 w-3.5" />
                                )}
                                Отправить на проверку
                              </Button>
                            </div>
                          </div>
                        ) : (
                          userRole === 'admin' && asg.status !== 'completed' && (
                            <p className="text-[11px] text-slate-500 pt-1">
                              Режим просмотра консультанта — клиент отправляет ответ со своего аккаунта, а проверка выполняется в карточке клиента.
                            </p>
                          )
                        )}
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Client Read-Only Competency Map */}
      <CompetencyMapPanel clientId={userId} canEdit={false} />
    </div>
  );
}
