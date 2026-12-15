'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useState, useEffect } from 'react';
import { BlockStepper } from './block-stepper';
import { ClientSync } from '@/components/session/client-sync';
import { SessionProvider } from '@/components/session/session-context';
import type { RealtimeEvent, RealtimeEventType } from '@/types';
import type { ModuleContent } from '@/types/blocks';

interface ModuleViewProps {
  content: ModuleContent;
  moduleTitle: string;
  topicSlug: string;
  moduleSlug: string;
  nextModuleSlug?: string;
  prevModuleSlug?: string;
}

export function ModuleView({
  content,
  moduleTitle,
  topicSlug,
  moduleSlug,
  nextModuleSlug,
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
  const [currentBlockIndex, setCurrentBlockIndex] = useState<number>(0);
  const [currentBlockId, setCurrentBlockId] = useState<string>(content.blocks[0]?.id || '');
  const [isLocked, setIsLocked] = useState<boolean>(false);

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

  const handleBlockChange = useCallback((blockIndex: number, blockId: string) => {
    setCurrentBlockIndex(blockIndex);
    setCurrentBlockId(blockId);
  }, []);

  function handleComplete() {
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
          blocks={content.blocks}
          moduleTitle={moduleTitle}
          topicSlug={topicSlug}
          moduleSlug={moduleSlug}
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
