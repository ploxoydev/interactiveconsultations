'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useState, useEffect, useRef } from 'react';
import { BlockStepper } from './block-stepper';
import { ClientSync } from '@/components/session/client-sync';
import { SessionProvider } from '@/components/session/session-context';
import type { ModuleStatus, RealtimeEventType } from '@/types';
import type { ModuleContent } from '@/types/blocks';

interface ModuleViewProps {
  content: ModuleContent;
  moduleId: string;
  moduleTitle: string;
  topicSlug: string;
  moduleSlug: string;
  nextModuleSlug?: string;
  prevModuleSlug?: string;
  initialBlockIndex?: number;
  initialStatus?: ModuleStatus;
}

export function ModuleView({
  content,
  moduleId,
  moduleTitle,
  topicSlug,
  moduleSlug,
  nextModuleSlug,
  initialBlockIndex = 0,
  initialStatus = 'not_started',
}: ModuleViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramSession = searchParams.get('session');
  const [sessionId, setSessionId] = useState<string | null>(paramSession);

  // Fallback to sessionStorage so navigating between pages never loses live session
  useEffect(() => {
    if (paramSession) {
      setSessionId(paramSession);
      try {
        sessionStorage.setItem('alpha_live_session_id', paramSession);
      } catch {}
    } else {
      try {
        const stored = sessionStorage.getItem('alpha_live_session_id');
        if (stored) {
          setSessionId(stored);
        }
      } catch {}
    }
  }, [paramSession]);

  const [externalBlockIndex, setExternalBlockIndex] = useState<number | null>(null);
  const [currentBlockIndex, setCurrentBlockIndex] = useState<number>(initialBlockIndex);
  const [currentBlockId, setCurrentBlockId] = useState<string>(
    content.blocks[initialBlockIndex]?.id || content.blocks[0]?.id || ''
  );
  const [isLocked, setIsLocked] = useState<boolean>(false);
  const isDoneRef = useRef<boolean>(initialStatus === 'done');
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const persistProgress = useCallback(
    async (status: ModuleStatus, blockId: string | null) => {
      try {
        const res = await fetch('/api/modules/progress', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            module_id: moduleId,
            status,
            last_block_id: blockId,
          }),
        });
        if (res.ok) {
          if (status === 'done') isDoneRef.current = true;
          window.dispatchEvent(
            new CustomEvent('alpha:progress-updated', {
              detail: { moduleId, status: isDoneRef.current ? 'done' : status },
            })
          );
        }
      } catch {
        // ignore network errors silently
      }
    },
    [moduleId]
  );

  // Mark module as in_progress on first visit
  useEffect(() => {
    isDoneRef.current = initialStatus === 'done';
    if (initialStatus === 'not_started') {
      const startBlockId =
        content.blocks[initialBlockIndex]?.id || content.blocks[0]?.id || null;
      void persistProgress('in_progress', startBlockId);
    }
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [moduleId, initialStatus, initialBlockIndex, content.blocks, persistProgress]);

  // Restore target block index when navigated across modules by host
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('alpha_live_target_block');
      if (!raw) return;
      const parsed = JSON.parse(raw) as { moduleSlug?: string; blockIndex?: number };
      if (parsed.moduleSlug === moduleSlug && typeof parsed.blockIndex === 'number') {
        setExternalBlockIndex(parsed.blockIndex);
        sessionStorage.removeItem('alpha_live_target_block');
      }
    } catch {
      // ignore
    }
  }, [moduleSlug]);

  const sendEvent = useCallback(
    async (type: RealtimeEventType, payload: Record<string, unknown>) => {
      if (!sessionId) return;
      try {
        await fetch(`/api/sessions/${sessionId}/events`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type, actor: 'client', payload }),
        });
      } catch {
        // ignore
      }
    },
    [sessionId]
  );

  const handleBlockChange = useCallback(
    (blockIndex: number, blockId: string) => {
      setCurrentBlockIndex(blockIndex);
      setCurrentBlockId(blockId);

      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        void persistProgress(isDoneRef.current ? 'done' : 'in_progress', blockId);
      }, 600);
    },
    [persistProgress]
  );

  async function handleComplete() {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    await persistProgress('done', currentBlockId || null);

    try {
      const stored = localStorage.getItem('alpha_completed_modules');
      const list: string[] = stored ? JSON.parse(stored) : [];
      if (!list.includes(moduleSlug)) {
        list.push(moduleSlug);
        localStorage.setItem('alpha_completed_modules', JSON.stringify(list));
      }
    } catch {
      // ignore
    }

    const sessionParam = sessionId ? `?session=${sessionId}` : '';
    router.refresh();
    if (nextModuleSlug) {
      router.push(`/app/${topicSlug}/${nextModuleSlug}${sessionParam}`);
    } else {
      router.push(`/app/${topicSlug}${sessionParam}`);
    }
  }

  const handleSessionNavigate = useCallback((blockIndex: number) => {
    setExternalBlockIndex(blockIndex);
  }, []);

  const currentBlockTitle = content.blocks[currentBlockIndex]?.title || currentBlockId;

  return (
    <SessionProvider
      sessionId={sessionId}
      role="client"
      isLocked={isLocked}
      sendEvent={sendEvent}
    >
      <div className="min-h-[400px]">
        <BlockStepper
          key={moduleId}
          blocks={content.blocks}
          moduleTitle={moduleTitle}
          topicSlug={topicSlug}
          moduleSlug={moduleSlug}
          initialBlockIndex={initialBlockIndex}
          onBlockChange={handleBlockChange}
          onComplete={handleComplete}
          externalBlockIndex={externalBlockIndex ?? undefined}
          isLocked={isLocked}
        />
        {sessionId && (
          <ClientSync
            sessionId={sessionId}
            topicSlug={topicSlug}
            moduleSlug={moduleSlug}
            moduleTitle={moduleTitle}
            currentBlockIndex={currentBlockIndex}
            currentBlockId={currentBlockId}
            currentBlockTitle={currentBlockTitle}
            onNavigate={handleSessionNavigate}
            onLockChange={setIsLocked}
          />
        )}
      </div>
    </SessionProvider>
  );
}
