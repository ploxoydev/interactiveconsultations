'use client';

/**
 * Host Panel — the admin's real-time session control center.
 * Features:
 * - Module/block navigation with preview
 * - Client connection status with live heartbeat
 * - Real-time Client Mirror (see what client sees, quiz answers, reflections, sliders)
 * - Two-way sync: "Перейти к клиенту" or "Привязать клиента сюда"
 * - Lock/unlock client navigation
 * - Live event activity stream
 */
import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { useSession } from '@/lib/realtime/use-session';
import { DEFAULT_WORKSPACE_STATE } from '@/lib/realtime/workspace-defaults';
import { SharedWorkspacePanel } from '@/components/session/shared-workspace-panel';
import { BlockRenderer } from '@/components/module/block-stepper';
import {
  ClientMirrorProvider,
  type MirroredQuizState,
  type MirroredReflectionState,
} from '@/components/session/mirror-context';
import type { ContentBlock } from '@/types/blocks';
import type { CollaborationMode, WorkspaceSharedState } from '@/types';
import { preloadTopicContent, getModuleContentSync } from '@/content/registry';
import type { RealtimeEvent } from '@/types';
import {
  Radio,
  WifiOff,
  ChevronLeft,
  ChevronRight,
  Lock,
  Unlock,
  Eye,
  Activity,
  ArrowLeft,
  UserCheck,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Send,
  MessageSquare,
  Sparkles,
  Copy,
  Check,
  Users,
} from 'lucide-react';
import Link from 'next/link';

interface TopicConfig {
  id: string;
  topicSlug: string;
  title: string;
  modules: Array<{ id: string; slug: string; title: string }>;
}

const TOPIC_CONFIGS: Record<string, TopicConfig> = {
  topic_1: {
    id: 'topic_1',
    topicSlug: 'osnovy-investirovaniya',
    title: 'Основы инвестирования (9 модулей)',
    modules: [
      { id: 'mod-1', slug: 'zachem-investirovat', title: 'Модуль 1: Зачем инвестировать?' },
      { id: 'mod-2', slug: 'sravni-aktivy', title: 'Модуль 2: Сравни активы' },
      { id: 'mod-3', slug: 'risk-i-volatilnost', title: 'Модуль 3: Риск и волатильность' },
      { id: 'mod-4', slug: 'obligatsii-i-stavki', title: 'Модуль 4: Облигации' },
      { id: 'mod-5', slug: 'optsiony-vvedenie', title: 'Модуль 5: Опционы: введение' },
      { id: 'mod-6', slug: 'mashina-vremeni', title: 'Модуль 6: Машина времени' },
      { id: 'mod-7', slug: 'nalogi-kazakhstan', title: 'Модуль 7: Налоги (Казахстан)' },
      { id: 'mod-8', slug: 'bezopasnost', title: 'Модуль 8: Безопасность' },
      { id: 'mod-9', slug: 'soberi-portfel', title: 'Модуль 9: Собери портфель' },
    ],
  },
  topic_2: {
    id: 'topic_2',
    topicSlug: 'optsionniy-treyding',
    title: 'Дейтрейдинг опционами: 0–1 DTE (7 модулей)',
    modules: [
      { id: 'mod2-1', slug: 'vvedenie-0-1-dte', title: 'Модуль 1: Введение в 0–1 DTE' },
      { id: 'mod2-2', slug: 'volatilnost-iv-chain', title: 'Модуль 2: Волатильность и Option Chain' },
      { id: 'mod2-3', slug: 'greki-i-theta-decay', title: 'Модуль 3: Греки и распад Теты' },
      { id: 'mod2-4', slug: 'postroenie-urovney-1h', title: 'Модуль 4: Построение уровней 1H' },
      { id: 'mod2-5', slug: 'torgovye-setapy', title: 'Модуль 5: Торговые сетапы 5M/2M' },
      { id: 'mod2-6', slug: 'rynochnyy-kontekst-add-vold', title: 'Модуль 6: Контекст ADD и VOLD' },
      { id: 'mod2-7', slug: 'distsiplina-i-khedzhirovanie', title: 'Модуль 7: Дисциплина и Хеджирование' },
    ],
  },
};

interface ClientLiveState {
  moduleSlug?: string;
  moduleTitle?: string;
  blockIndex?: number;
  blockId?: string;
  blockTitle?: string;
  lastActive?: number;
  latestQuiz?: {
    blockId?: string;
    question?: string;
    optionId?: string;
    optionText?: string;
    isCorrect?: boolean;
    timestamp?: number;
  };
  latestReflection?: {
    blockId?: string;
    text?: string;
    timestamp?: number;
  };
  latestWidget?: {
    widgetKey?: string;
    payload?: Record<string, unknown>;
    timestamp?: number;
  };
  widgetStates?: Record<string, { payload: Record<string, unknown>; timestamp: number }>;
}

export function HostPanel({ sessionId }: { sessionId: string }) {
  const [locked, setLocked] = useState(false);
  const [autoFollow, setAutoFollow] = useState(true);
  const autoFollowRef = useRef(true);
  autoFollowRef.current = autoFollow;

  const [selectedTopicId, setSelectedTopicId] = useState<string>('topic_1');
  const selectedTopicIdRef = useRef<string>('topic_1');
  selectedTopicIdRef.current = selectedTopicId;
  const lastHostNavigateAtRef = useRef<number>(0);
  const lastClientPosTsRef = useRef<number>(0);
  const topicConfig = TOPIC_CONFIGS[selectedTopicId] || TOPIC_CONFIGS['topic_1'];
  const currentModules = topicConfig.modules;

  const [currentModuleIdx, setCurrentModuleIdx] = useState(0);
  const [currentBlockIdx, setCurrentBlockIdx] = useState(0);
  const [eventLog, setEventLog] = useState<RealtimeEvent[]>([]);
  const [contentLoaded, setContentLoaded] = useState(false);

  // Client live state
  const [clientState, setClientState] = useState<ClientLiveState>({
    lastActive: Date.now(),
  });
  const [copiedLink, setCopiedLink] = useState(false);

  const clientPath = `/app/${topicConfig.topicSlug}/${currentModules[0]?.slug || ''}?session=${sessionId}`;

  const copyClientLink = useCallback(async () => {
    const fullUrl = typeof window !== 'undefined' ? `${window.location.origin}${clientPath}` : clientPath;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // ignore
    }
  }, [clientPath]);

  // Preload all topic content on mount or topic change
  useEffect(() => {
    setContentLoaded(false);
    preloadTopicContent(topicConfig.topicSlug).then(() => {
      setContentLoaded(true);
    });
  }, [topicConfig.topicSlug]);

  const syncHostToClientPosition = useCallback((mSlug: string, bIdx: number) => {
    if (!mSlug) return;
    const activeCfg = TOPIC_CONFIGS[selectedTopicIdRef.current] || TOPIC_CONFIGS['topic_1'];
    const mIdx = activeCfg.modules.findIndex((m) => m.slug === mSlug);
    if (mIdx !== -1) {
      setCurrentModuleIdx(mIdx);
      setCurrentBlockIdx(bIdx);
      return;
    }
    for (const [tKey, cfg] of Object.entries(TOPIC_CONFIGS)) {
      const altIdx = cfg.modules.findIndex((m) => m.slug === mSlug);
      if (altIdx !== -1) {
        setSelectedTopicId(tKey);
        setCurrentModuleIdx(altIdx);
        setCurrentBlockIdx(bIdx);
        break;
      }
    }
  }, []);

  const handleEvent = useCallback((event: RealtimeEvent) => {
    setEventLog((prev) => [...prev.slice(-99), event]);

    if (event.actor === 'client') {
      setClientState((prev) => {
        const next: ClientLiveState = { ...prev, lastActive: event.timestamp || Date.now() };

        if (event.type === 'client_block' || event.type === 'client_connected' || event.type === 'client_heartbeat') {
          if (event.payload.moduleSlug) next.moduleSlug = String(event.payload.moduleSlug);
          if (event.payload.moduleTitle) next.moduleTitle = String(event.payload.moduleTitle);
          if (typeof event.payload.blockIndex === 'number') next.blockIndex = event.payload.blockIndex;
          if (event.payload.blockId) next.blockId = String(event.payload.blockId);
          if (event.payload.title) next.blockTitle = String(event.payload.title);

          if (event.timestamp && event.timestamp > lastClientPosTsRef.current) {
            lastClientPosTsRef.current = event.timestamp;
          }

          // Auto-follow: sync host's central slide viewer to client position (blocks & modules, even across topics)
          const withinHostCooldown = Date.now() - lastHostNavigateAtRef.current < 2000;
          if (autoFollowRef.current && !withinHostCooldown) {
            const mSlug = String(event.payload.moduleSlug || '');
            const bIdx = typeof event.payload.blockIndex === 'number' ? event.payload.blockIndex : 0;
            syncHostToClientPosition(mSlug, bIdx);
          }
        } else if (event.type === 'client_quiz') {
          next.latestQuiz = {
            blockId: String(event.payload.blockId || ''),
            question: String(event.payload.question || ''),
            optionId: String(event.payload.optionId || ''),
            optionText: String(event.payload.optionText || ''),
            isCorrect: Boolean(event.payload.isCorrect),
            timestamp: event.timestamp,
          };
        } else if (event.type === 'client_reflection') {
          next.latestReflection = {
            blockId: String(event.payload.blockId || ''),
            text: String(event.payload.text || ''),
            timestamp: event.timestamp,
          };
        } else if (event.type === 'client_widget' || event.type === 'widget_event') {
          const wKey = String(event.payload.widgetKey || event.payload.widgetType || '');
          next.latestWidget = {
            widgetKey: wKey,
            payload: event.payload,
            timestamp: event.timestamp,
          };
          if (wKey) {
            next.widgetStates = {
              ...(prev.widgetStates ?? {}),
              [wKey]: { payload: event.payload, timestamp: event.timestamp },
            };
          }
        }
        return next;
      });
    }

    // Shared collaborative workspace sync events (from host or client)
    if (event.type === 'mode_change' && event.payload.mode) {
      setCollabMode(event.payload.mode as CollaborationMode);
    } else if (event.type === 'workspace_view' && event.payload.activeView) {
      setWorkspace((prev) => ({ ...prev, activeView: event.payload.activeView as WorkspaceSharedState['activeView'] }));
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
  }, [syncHostToClientPosition]);

  const [collabMode, setCollabMode] = useState<CollaborationMode>('presenter');
  const [workspace, setWorkspace] = useState<WorkspaceSharedState>(DEFAULT_WORKSPACE_STATE);

  const { connected, session, sendEvent } = useSession({
    sessionId,
    role: 'host',
    onEvent: handleEvent,
  });

  // Sync session topic, workspace & catch-up clientPosition snapshot if SSE missed an update
  const initialTopicAppliedRef = useRef(false);
  useEffect(() => {
    if (!session) return;
    if (!initialTopicAppliedRef.current && session.topic_id && TOPIC_CONFIGS[session.topic_id]) {
      initialTopicAppliedRef.current = true;
      setSelectedTopicId(session.topic_id);
    }
    if (session.mode) {
      setCollabMode(session.mode);
    }
    const ws = session.state?.workspace as WorkspaceSharedState | undefined;
    if (ws) {
      setWorkspace({ ...DEFAULT_WORKSPACE_STATE, ...ws });
    }
    const cp = session.state?.clientPosition as {
      moduleSlug?: string;
      moduleTitle?: string;
      blockIndex?: number;
      blockId?: string;
      title?: string;
      timestamp?: number;
    } | undefined;
    if (cp && cp.moduleSlug && typeof cp.timestamp === 'number' && cp.timestamp > lastClientPosTsRef.current) {
      lastClientPosTsRef.current = cp.timestamp;
      setClientState((prev) => ({
        ...prev,
        moduleSlug: cp.moduleSlug,
        moduleTitle: cp.moduleTitle ?? prev.moduleTitle,
        blockIndex: typeof cp.blockIndex === 'number' ? cp.blockIndex : prev.blockIndex,
        blockId: cp.blockId ?? prev.blockId,
        blockTitle: cp.title ?? prev.blockTitle,
        lastActive: cp.timestamp,
      }));
      const withinHostCooldown = Date.now() - lastHostNavigateAtRef.current < 2000;
      if (autoFollowRef.current && !withinHostCooldown) {
        syncHostToClientPosition(cp.moduleSlug, typeof cp.blockIndex === 'number' ? cp.blockIndex : 0);
      }
    }
  }, [session, syncHostToClientPosition]);

  const currentModule = currentModules[currentModuleIdx] || currentModules[0];
  const moduleContent = useMemo(() => {
    if (!currentModule || !contentLoaded) return null;
    try {
      return getModuleContentSync(topicConfig.topicSlug, currentModule.slug);
    } catch {
      return null;
    }
  }, [currentModule, contentLoaded, topicConfig.topicSlug]);

  const blocks = moduleContent?.blocks ?? [];
  const currentBlock = blocks[currentBlockIdx] ?? null;

  // Send navigation event to client
  const goToBlock = useCallback(
    async (moduleIdx: number, blockIdx: number) => {
      lastHostNavigateAtRef.current = Date.now();
      setCurrentModuleIdx(moduleIdx);
      setCurrentBlockIdx(blockIdx);
      const mod = currentModules[moduleIdx];
      if (!mod) return;
      const content = getModuleContentSync(topicConfig.topicSlug, mod.slug);
      const block = content?.blocks[blockIdx];
      await sendEvent('navigate', {
        moduleId: mod.id,
        moduleSlug: mod.slug,
        blockId: block?.id ?? '',
        blockIndex: blockIdx,
      });
    },
    [sendEvent, currentModules, topicConfig.topicSlug]
  );

  const nextBlock = useCallback(() => {
    if (currentBlockIdx < blocks.length - 1) {
      goToBlock(currentModuleIdx, currentBlockIdx + 1);
    } else if (currentModuleIdx < currentModules.length - 1) {
      goToBlock(currentModuleIdx + 1, 0);
    }
  }, [currentBlockIdx, currentModuleIdx, blocks.length, goToBlock, currentModules.length]);

  const prevBlock = useCallback(() => {
    if (currentBlockIdx > 0) {
      goToBlock(currentModuleIdx, currentBlockIdx - 1);
    } else if (currentModuleIdx > 0) {
      const prevModContent = getModuleContentSync(
        topicConfig.topicSlug,
        currentModules[currentModuleIdx - 1].slug
      );
      const prevLen = prevModContent?.blocks.length ?? 1;
      goToBlock(currentModuleIdx - 1, prevLen - 1);
    }
  }, [currentBlockIdx, currentModuleIdx, goToBlock, topicConfig.topicSlug, currentModules]);

  // Sync to client's current location (works across modules & topics)
  const jumpToClientLocation = useCallback(() => {
    if (clientState.moduleSlug) {
      syncHostToClientPosition(
        clientState.moduleSlug,
        typeof clientState.blockIndex === 'number' ? clientState.blockIndex : 0
      );
    }
  }, [clientState.moduleSlug, clientState.blockIndex, syncHostToClientPosition]);

  // Force push host location to client
  const pullClientToHost = useCallback(() => {
    goToBlock(currentModuleIdx, currentBlockIdx);
  }, [goToBlock, currentModuleIdx, currentBlockIdx]);

  const toggleLock = useCallback(async () => {
    const newLocked = !locked;
    setLocked(newLocked);
    await sendEvent(newLocked ? 'lock_navigation' : 'unlock_navigation', {});
  }, [locked, sendEvent]);

  // Client events from the log
  const clientEvents = eventLog.filter((e) => e.actor === 'client');

  const isClientRecentlyActive = clientState.lastActive && (Date.now() - clientState.lastActive < 30000);

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Top Bar */}
      <div className="bg-slate-900 border-b border-slate-800 px-3 sm:px-5 py-3 sticky top-0 z-30">
        <div className="w-full flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <Link
              href="/admin/sessions"
              className="text-slate-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="text-base font-bold flex items-center gap-2">
                Пульт управления консультацией
                <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-normal">
                  Live
                </span>
              </h1>
            </div>
            <div
              className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full ${
                connected
                  ? 'bg-emerald-500/20 text-emerald-400'
                  : 'bg-rose-500/20 text-rose-400'
              }`}
            >
              {connected ? (
                <Radio className="h-3 w-3 animate-pulse" />
              ) : (
                <WifiOff className="h-3 w-3" />
              )}
              {connected ? 'Канал связи активен' : 'Нет связи'}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={copyClientLink}
              className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg transition-all font-medium ${
                copiedLink
                  ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20'
                  : 'bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-emerald-500/30'
              }`}
              title="Скопировать ссылку для отправки клиенту"
            >
              {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedLink ? 'Ссылка скопирована!' : 'Ссылка для клиента'}
            </button>
            <a
              href={clientPath}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-purple-600/30 hover:bg-purple-600/50 text-purple-200 border border-purple-500/30 transition-colors font-medium"
              title="Открыть клиентский экран в новой вкладке для проверки"
            >
              <Users className="h-3.5 w-3.5" />
              Войти как клиент
            </a>
            <button
              onClick={() => {
                const next = !autoFollow;
                setAutoFollow(next);
                if (next && clientState.moduleSlug) {
                  syncHostToClientPosition(
                    clientState.moduleSlug,
                    typeof clientState.blockIndex === 'number' ? clientState.blockIndex : 0
                  );
                }
              }}
              className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg transition-all font-medium ${
                autoFollow
                  ? 'bg-purple-600/30 text-purple-200 border border-purple-500/50 shadow-sm shadow-purple-900/30'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-400 border border-slate-700'
              }`}
              title="Автоматически переключать слайд ведущего вслед за клиентом"
            >
              <Eye className="h-3.5 w-3.5" />
              {autoFollow ? 'Следование за клиентом: ВКЛ' : 'Следование: ВЫКЛ'}
            </button>
            <button
              onClick={toggleLock}
              className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg transition-colors font-medium ${
                locked
                  ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-lg shadow-amber-600/20'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
              }`}
            >
              {locked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
              {locked ? 'Навигация заблокирована' : 'Свободная навигация'}
            </button>
          </div>
        </div>
      </div>

      <div className="w-full px-2 sm:px-4 py-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Module List */}
        <div className="lg:col-span-2 space-y-2.5">
          {/* Topic Switcher */}
          <div className="space-y-1">
            <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
              Тема консультации
            </label>
            <select
              value={selectedTopicId}
              onChange={(e) => {
                setSelectedTopicId(e.target.value);
                setCurrentModuleIdx(0);
                setCurrentBlockIdx(0);
              }}
              className="w-full bg-slate-900 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500 font-medium"
            >
              {Object.values(TOPIC_CONFIGS).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between pt-1">
            <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Модули ({currentModules.length})
            </h2>
          </div>

          <div className="space-y-1.5">
            {currentModules.map((mod, idx) => {
              const isClientHere = clientState.moduleSlug === mod.slug;
              const isHostHere = idx === currentModuleIdx;

              return (
                <button
                  key={mod.id}
                  onClick={() => goToBlock(idx, 0)}
                  className={`w-full text-left px-2.5 py-2 rounded-lg text-xs transition-all relative flex items-center justify-between ${
                    isHostHere
                      ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40 font-semibold'
                      : 'text-slate-400 hover:bg-slate-900 hover:text-white border border-transparent'
                  }`}
                >
                  <span className="truncate">{mod.title}</span>
                  {isClientHere && (
                    <span className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-purple-500/30 text-purple-300 text-[10px] ml-2 shrink-0 border border-purple-500/40 animate-pulse">
                      <UserCheck className="h-2.5 w-2.5" /> Клиент
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Center: Host Controller & Live Full Slide Content */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 sm:p-5 shadow-lg">
            <div className="flex items-center justify-between mb-3 border-b border-slate-800/80 pb-3">
              <div>
                <span className="text-[10px] text-emerald-400 uppercase tracking-wider font-semibold">Ваш текущий слайд</span>
                <h2 className="text-sm font-bold text-white mt-0.5">
                  {currentModule?.title}
                </h2>
              </div>
              <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-mono">
                {currentBlockIdx + 1} / {blocks.length}
              </span>
            </div>

            {/* Full Readable Slide Content (mirrored for consultant-client reading) */}
            {currentBlock && (
              <div className="bg-slate-950/90 rounded-xl p-4 sm:p-6 border border-slate-800 space-y-3 max-h-[68vh] overflow-y-auto">
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider font-semibold ${
                      currentBlock.type === 'theory'
                        ? 'bg-blue-500/20 text-blue-400'
                        : currentBlock.type === 'interactive'
                          ? 'bg-purple-500/20 text-purple-400'
                          : currentBlock.type === 'quiz'
                            ? 'bg-amber-500/20 text-amber-400'
                            : currentBlock.type === 'summary'
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : 'bg-slate-500/20 text-slate-400'
                    }`}
                  >
                    {currentBlock.type}
                  </span>
                  <span className="text-xs text-slate-500 font-mono">ID: {currentBlock.id}</span>
                </div>

                <div className="text-sm text-slate-200">
                  <ClientMirrorProvider
                    value={{
                      latestQuiz: clientState.latestQuiz?.blockId
                        ? (clientState.latestQuiz as MirroredQuizState)
                        : undefined,
                      latestReflection: clientState.latestReflection?.blockId
                        ? (clientState.latestReflection as MirroredReflectionState)
                        : undefined,
                      latestWidgets: clientState.widgetStates,
                    }}
                  >
                    <BlockRenderer key={currentBlock.id} block={currentBlock as ContentBlock} />
                  </ClientMirrorProvider>
                </div>
              </div>
            )}

            {/* Stepper Navigation Buttons */}
            <div className="flex items-center justify-between mt-5 pt-3 border-t border-slate-800">
              <button
                onClick={prevBlock}
                disabled={currentModuleIdx === 0 && currentBlockIdx === 0}
                className="flex items-center gap-1.5 text-xs px-3.5 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-30 rounded-lg transition-colors font-medium text-slate-200"
              >
                <ChevronLeft className="h-4 w-4" />
                Назад
              </button>

              <div className="flex gap-1.5">
                {blocks.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => goToBlock(currentModuleIdx, idx)}
                    className={`w-2.5 h-2.5 rounded-full transition-all ${
                      idx === currentBlockIdx
                        ? 'bg-emerald-400 scale-125'
                        : 'bg-slate-700 hover:bg-slate-500'
                    }`}
                  />
                ))}
              </div>

              <button
                onClick={nextBlock}
                disabled={
                  currentModuleIdx === currentModules.length - 1 &&
                  currentBlockIdx === blocks.length - 1
                }
                className="flex items-center gap-1.5 text-xs px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-30 rounded-lg transition-colors font-semibold text-white shadow-md shadow-emerald-900/30"
              >
                Далее
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Quick Block List */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-2">
              <Eye className="h-3.5 w-3.5 text-slate-400" />
              Слайды текущего модуля
            </h3>
            <div className="space-y-1 max-h-48 overflow-y-auto">
              {blocks.map((block, idx) => (
                <button
                  key={block.id}
                  onClick={() => goToBlock(currentModuleIdx, idx)}
                  className={`w-full text-left px-3 py-1.5 rounded text-xs transition-colors flex items-center justify-between ${
                    idx === currentBlockIdx
                      ? 'bg-emerald-500/20 text-emerald-300 font-medium'
                      : 'text-slate-400 hover:bg-slate-800/60'
                  }`}
                >
                  <span className="truncate">
                    {idx + 1}. {block.title ?? block.id}
                  </span>
                  {clientState.blockIndex === idx && clientState.moduleSlug === currentModule?.slug && (
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-purple-500/30 text-purple-300 border border-purple-500/40">
                      Клиент здесь
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Real-Time Client Mirror (ЭКРАН КЛИЕНТА) */}
        <div className="lg:col-span-3 space-y-4">
          <div className="bg-slate-900 border border-purple-500/30 rounded-xl p-5 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-2xl pointer-events-none" />

            <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2.5 w-2.5">
                  <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${isClientRecentlyActive ? 'bg-emerald-400' : 'bg-amber-400'} opacity-75`} />
                  <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${isClientRecentlyActive ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                </span>
                <h3 className="text-sm font-bold text-white">Экран клиента (Live Mirror)</h3>
              </div>
              <span className="text-[11px] text-slate-400 font-mono">
                {session?.client_id || 'Клиент'}
              </span>
            </div>

            {/* Current Client Position */}
            <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800 space-y-2">
              <div className="text-[11px] text-slate-400 flex items-center justify-between">
                <span>Сейчас просматривает:</span>
                <span className="text-purple-400 font-semibold font-mono">
                  {typeof clientState.blockIndex === 'number' ? `Слайд ${clientState.blockIndex + 1}` : 'Загрузка...'}
                </span>
              </div>
              <p className="text-sm font-semibold text-slate-100">
                {clientState.blockTitle || clientState.blockId || 'Ожидание подключения клиента...'}
              </p>
              {clientState.moduleSlug && (
                <p className="text-xs text-slate-400">
                  Модуль: <span className="text-slate-300 font-mono">{clientState.moduleSlug}</span>
                </p>
              )}

              {!clientState.moduleSlug && (
                <div className="pt-2 border-t border-slate-800/80 space-y-2">
                  <p className="text-[11px] text-slate-400">
                    Отправьте клиенту ссылку для входа в сессию или откройте в соседнем окне для проверки:
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={copyClientLink}
                      className="flex-1 py-1.5 px-2 rounded bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-300 text-[11px] font-medium border border-emerald-500/40 transition-colors flex items-center justify-center gap-1"
                    >
                      {copiedLink ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      {copiedLink ? 'Скопировано!' : 'Скопировать ссылку'}
                    </button>
                    <a
                      href={clientPath}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-1.5 px-2 rounded bg-purple-600/30 hover:bg-purple-600/50 text-purple-200 text-[11px] font-medium border border-purple-500/40 transition-colors flex items-center justify-center gap-1"
                    >
                      <Users className="h-3 w-3" />
                      Открыть как клиент
                    </a>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-2 flex items-center gap-2">
                <button
                  onClick={jumpToClientLocation}
                  disabled={!clientState.moduleSlug}
                  className="flex-1 py-1.5 px-2 rounded bg-purple-600/30 hover:bg-purple-600/50 text-purple-200 text-xs font-medium border border-purple-500/30 transition-colors flex items-center justify-center gap-1"
                >
                  <Eye className="h-3 w-3" />
                  Перейти к клиенту
                </button>
                <button
                  onClick={pullClientToHost}
                  className="flex-1 py-1.5 px-2 rounded bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-200 text-xs font-medium border border-emerald-500/30 transition-colors flex items-center justify-center gap-1"
                >
                  <Send className="h-3 w-3" />
                  Привязать сюда
                </button>
              </div>
            </div>

            {/* Real-Time Quiz Response */}
            {clientState.latestQuiz && (
              <div className="mt-4 p-3 rounded-lg border border-amber-500/30 bg-amber-500/5 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-amber-300 flex items-center gap-1.5">
                    <HelpCircle className="h-3.5 w-3.5" />
                    Ответ на квиз:
                  </span>
                  {clientState.latestQuiz.isCorrect ? (
                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                      <CheckCircle2 className="h-3 w-3" /> Верно
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] text-rose-400 font-bold bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
                      <XCircle className="h-3 w-3" /> Неверно
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-300 leading-snug">
                  Вопрос: <em>{clientState.latestQuiz.question}</em>
                </p>
                <p className="text-xs font-semibold text-white bg-slate-900/80 p-2 rounded border border-slate-800">
                  Выбранный ответ: «{clientState.latestQuiz.optionText}»
                </p>
              </div>
            )}

            {/* Real-Time Reflection / Notes Response */}
            {clientState.latestReflection?.text && (
              <div className="mt-4 p-3 rounded-lg border border-blue-500/30 bg-blue-500/5 space-y-1">
                <div className="text-xs font-semibold text-blue-300 flex items-center gap-1.5">
                  <MessageSquare className="h-3.5 w-3.5" />
                  Текст рефлексии клиента:
                </div>
                <p className="text-xs text-slate-200 bg-slate-900/80 p-2 rounded border border-slate-800 whitespace-pre-wrap font-sans">
                  {clientState.latestReflection.text}
                </p>
              </div>
            )}

            {/* Real-Time Widget State */}
            {clientState.latestWidget?.payload && (
              <div className="mt-4 p-3 rounded-lg border border-purple-500/30 bg-purple-500/5 space-y-2">
                <div className="text-xs font-semibold text-purple-300 flex items-center justify-between gap-1.5">
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5" />
                    Действие клиента в виджете:
                  </span>
                  <span className="font-mono text-[10px] text-purple-400">
                    {clientState.latestWidget.widgetKey}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(clientState.latestWidget.payload)
                    .filter(([k, v]) => k !== 'widgetKey' && k !== 'widgetType' && v !== undefined)
                    .map(([k, v]) => (
                      <span
                        key={k}
                        className="text-[11px] px-2 py-0.5 rounded bg-slate-900/90 border border-slate-800 text-purple-200 font-mono"
                      >
                        {k}: {typeof v === 'object' ? JSON.stringify(v) : String(v)}
                      </span>
                    ))}
                </div>
              </div>
            )}
          </div>

          {/* Activity Log */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-2">
              <Activity className="h-3.5 w-3.5 text-slate-400" />
              Хроника событий ({clientEvents.length})
            </h3>
            <div className="space-y-1 max-h-56 overflow-y-auto">
              {eventLog.length === 0 ? (
                <p className="text-xs text-slate-600 text-center py-4">Событий пока нет</p>
              ) : (
                [...eventLog].reverse().map((evt, idx) => (
                  <div
                    key={idx}
                    className={`text-[11px] px-2.5 py-1.5 rounded flex items-center justify-between ${
                      evt.actor === 'client'
                        ? 'bg-purple-500/10 text-purple-300 border border-purple-500/20'
                        : 'bg-slate-800/60 text-slate-400'
                    }`}
                  >
                    <span className="font-mono truncate mr-2">
                      {evt.actor === 'host' ? '🎓 Ведущий' : '👤 Клиент'}: {evt.type}
                    </span>
                    <span className="text-[10px] text-slate-500 shrink-0 font-mono">
                      {new Date(evt.timestamp).toLocaleTimeString('ru-RU')}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Shared Collaborative Workspace (Notes, Whiteboard, Ticker Levels, Portfolio Scenario) */}
      <div className="w-full px-2 sm:px-4 pb-8">
        <SharedWorkspacePanel
          sessionId={sessionId}
          role="host"
          mode={collabMode}
          workspace={workspace}
          onModeChange={(nextMode) => setCollabMode(nextMode)}
          onWorkspaceUpdate={(next) => setWorkspace(next)}
        />
      </div>
    </div>
  );
}
