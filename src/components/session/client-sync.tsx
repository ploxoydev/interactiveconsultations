'use client';

/**
 * ClientSync — manages client SSE connection and synchronization with host.
 */
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from '@/lib/realtime/use-session';
import { DEFAULT_WORKSPACE_STATE } from '@/lib/realtime/workspace-defaults';
import { SharedWorkspacePanel } from '@/components/session/shared-workspace-panel';
import type { CollaborationMode, RealtimeEvent, WorkspaceSharedState } from '@/types';
import { Radio, WifiOff, Lock, Unlock, Layers, X } from 'lucide-react';

interface ClientSyncProps {
  sessionId: string;
  topicSlug: string;
  moduleSlug: string;
  moduleTitle?: string;
  currentBlockIndex: number;
  currentBlockId?: string;
  currentBlockTitle?: string;
  onNavigate: (blockIndex: number) => void;
  onLockChange?: (locked: boolean) => void;
}

const MODE_LABELS: Record<CollaborationMode, string> = {
  presenter: 'Ведущий',
  collaborative: 'Совместно',
  independent: 'Самостоятельно',
};

export function ClientSync({
  sessionId,
  topicSlug,
  moduleSlug,
  moduleTitle,
  currentBlockIndex,
  currentBlockId,
  currentBlockTitle,
  onNavigate,
  onLockChange,
}: ClientSyncProps) {
  const router = useRouter();
  const [locked, setLocked] = useState(false);
  const [mode, setMode] = useState<CollaborationMode>('presenter');
  const modeRef = useRef<CollaborationMode>('presenter');
  modeRef.current = mode;
  const lastNavigateTsRef = useRef<number>(0);
  const [workspace, setWorkspace] = useState<WorkspaceSharedState>(DEFAULT_WORKSPACE_STATE);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const applyHostNavigate = useCallback(
    (payload: Record<string, unknown>, ts?: number) => {
      if (modeRef.current === 'independent') return;
      if (ts && ts <= lastNavigateTsRef.current) return;
      if (ts) lastNavigateTsRef.current = ts;

      const targetModuleSlug = payload.moduleSlug ? String(payload.moduleSlug) : undefined;
      const blockIndex = typeof payload.blockIndex === 'number' ? payload.blockIndex : undefined;

      if (targetModuleSlug && targetModuleSlug !== moduleSlug) {
        try {
          sessionStorage.setItem(
            'alpha_live_target_block',
            JSON.stringify({
              moduleSlug: targetModuleSlug,
              blockIndex: blockIndex ?? 0,
            })
          );
        } catch {
          // ignore
        }
        router.push(`/app/${topicSlug}/${targetModuleSlug}?session=${sessionId}`);
        return;
      }

      if (typeof blockIndex === 'number') {
        onNavigate(blockIndex);
      }
    },
    [moduleSlug, onNavigate, router, sessionId, topicSlug]
  );

  const handleEvent = useCallback(
    (event: RealtimeEvent) => {
      switch (event.type) {
        case 'navigate': {
          applyHostNavigate(event.payload, event.timestamp);
          break;
        }
        case 'lock_navigation':
          setLocked(true);
          onLockChange?.(true);
          break;
        case 'unlock_navigation':
          setLocked(false);
          onLockChange?.(false);
          break;
        case 'mode_change': {
          const nextMode = event.payload.mode as CollaborationMode | undefined;
          if (nextMode) {
            setMode(nextMode);
            if (nextMode === 'presenter') {
              setLocked(true);
              onLockChange?.(true);
            } else {
              setLocked(false);
              onLockChange?.(false);
            }
          }
          break;
        }
        case 'workspace_view':
          if (event.payload.activeView) {
            setWorkspace((prev) => ({
              ...prev,
              activeView: event.payload.activeView as WorkspaceSharedState['activeView'],
            }));
          }
          break;
        case 'shared_notes':
          if (typeof event.payload.sharedNotes === 'string') {
            setWorkspace((prev) => ({ ...prev, sharedNotes: String(event.payload.sharedNotes) }));
          }
          break;
        case 'shared_chart':
          setWorkspace((prev) => ({
            ...prev,
            ...(event.payload.chartSymbol ? { chartSymbol: String(event.payload.chartSymbol) } : {}),
            ...(event.payload.chartTimeframe ? { chartTimeframe: String(event.payload.chartTimeframe) } : {}),
            ...(Array.isArray(event.payload.chartAnnotations)
              ? { chartAnnotations: event.payload.chartAnnotations as WorkspaceSharedState['chartAnnotations'] }
              : {}),
          }));
          break;
        case 'whiteboard_update':
          if (Array.isArray(event.payload.whiteboardStrokes)) {
            setWorkspace((prev) => ({
              ...prev,
              whiteboardStrokes: event.payload.whiteboardStrokes as WorkspaceSharedState['whiteboardStrokes'],
            }));
          }
          break;
        case 'shared_portfolio':
          if (event.payload.portfolioScenario) {
            setWorkspace((prev) => ({
              ...prev,
              portfolioScenario: event.payload.portfolioScenario as WorkspaceSharedState['portfolioScenario'],
            }));
          }
          break;
        default:
          break;
      }
    },
    [onNavigate, onLockChange, mode]
  );

  const { connected, session, sendEvent } = useSession({
    sessionId,
    role: 'client',
    onEvent: handleEvent,
  });

  // Hydrate initial workspace, mode & catch-up host navigation from session snapshot
  useEffect(() => {
    if (!session) return;
    if (session.mode) setMode(session.mode);
    const ws = session.state?.workspace as WorkspaceSharedState | undefined;
    if (ws) setWorkspace({ ...DEFAULT_WORKSPACE_STATE, ...ws });
    const hostNav = session.state?.hostNavigate as Record<string, unknown> | undefined;
    if (hostNav && typeof hostNav.timestamp === 'number' && hostNav.timestamp > lastNavigateTsRef.current) {
      // Only follow snapshot hostNavigate if it happened after we opened this page
      if (hostNav.timestamp > pageOpenedAtRef.current) {
        applyHostNavigate(hostNav, hostNav.timestamp);
      }
    }
  }, [session, applyHostNavigate]);

  const pageOpenedAtRef = useRef<number>(Date.now());

  // Notify host immediately on mount/connect/block change (even before SSE finished connecting, via POST)
  useEffect(() => {
    void sendEvent('client_block', {
      moduleSlug,
      moduleTitle,
      blockIndex: currentBlockIndex,
      blockId: currentBlockId,
      title: currentBlockTitle,
    });
  }, [connected, moduleSlug, moduleTitle, currentBlockIndex, currentBlockId, currentBlockTitle, sendEvent]);

  // Periodic heartbeat + immediate refresh when tab becomes visible
  useEffect(() => {
    const sendHeartbeat = () => {
      void sendEvent('client_heartbeat', {
        moduleSlug,
        moduleTitle,
        blockIndex: currentBlockIndex,
        blockId: currentBlockId,
        title: currentBlockTitle,
      });
    };

    const interval = setInterval(sendHeartbeat, 8000);
    const onVis = () => {
      if (document.visibilityState === 'visible') {
        sendHeartbeat();
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [moduleSlug, moduleTitle, currentBlockIndex, currentBlockId, currentBlockTitle, sendEvent]);

  return (
    <>
      {drawerOpen && (
        <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-50 w-[min(94vw,860px)] max-h-[75vh] overflow-y-auto shadow-2xl rounded-xl">
          <div className="relative">
            <button
              onClick={() => setDrawerOpen(false)}
              aria-label="Закрыть общее рабочее пространство"
              className="absolute top-3 right-3 z-10 p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
            >
              <X className="h-4 w-4" />
            </button>
            <SharedWorkspacePanel
              sessionId={sessionId}
              role="client"
              mode={mode}
              workspace={workspace}
              onWorkspaceUpdate={(next) => setWorkspace(next)}
            />
          </div>
        </div>
      )}

      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 pointer-events-none">
        <div
          className={`pointer-events-auto flex flex-wrap items-center gap-2.5 px-4 py-2 rounded-full backdrop-blur-xl border shadow-xl transition-all ${
            connected
              ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-300'
              : 'bg-rose-950/90 border-rose-500/40 text-rose-300'
          }`}
        >
          {connected ? (
            <Radio className="h-4 w-4 animate-pulse text-emerald-400" />
          ) : (
            <WifiOff className="h-4 w-4 text-rose-400" />
          )}
          <span className="text-xs font-semibold">
            {connected ? 'Консультация онлайн' : 'Переподключение...'}
          </span>
          <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-900/80 border border-slate-700 text-slate-200">
            Режим: {MODE_LABELS[mode]}
          </span>
          {locked ? (
            <span className="flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
              <Lock className="h-3 w-3" />
              Заблокировано
            </span>
          ) : (
            connected && (
              <span className="flex items-center gap-1 text-[11px] text-slate-400 hidden sm:flex">
                <Unlock className="h-3 w-3" />
                Свободно
              </span>
            )
          )}
          <button
            onClick={() => setDrawerOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full transition-colors ${
              drawerOpen
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-200 border border-emerald-500/40'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Рабочее поле
          </button>
        </div>
      </div>
    </>
  );
}
