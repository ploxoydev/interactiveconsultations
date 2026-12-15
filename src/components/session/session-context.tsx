'use client';

import React, { createContext, useContext, useCallback } from 'react';
import type { RealtimeEvent, RealtimeEventType } from '@/types';

interface SessionContextType {
  sessionId: string | null;
  role: 'host' | 'client' | null;
  isLive: boolean;
  isLocked: boolean;
  sendEvent: (type: RealtimeEventType, payload: Record<string, unknown>) => Promise<void>;
}

const SessionContext = createContext<SessionContextType>({
  sessionId: null,
  role: null,
  isLive: false,
  isLocked: false,
  sendEvent: async () => {},
});

export function SessionProvider({
  sessionId,
  role,
  isLocked = false,
  sendEvent,
  children,
}: {
  sessionId: string | null;
  role: 'host' | 'client' | null;
  isLocked?: boolean;
  sendEvent: (type: RealtimeEventType, payload: Record<string, unknown>) => Promise<void>;
  children: React.ReactNode;
}) {
  return (
    <SessionContext.Provider
      value={{
        sessionId,
        role,
        isLive: !!sessionId,
        isLocked,
        sendEvent,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useLiveSession() {
  const ctx = useContext(SessionContext);

  const emitQuizAnswer = useCallback(
    async (blockId: string, question: string, optionId: string, optionText: string, isCorrect: boolean) => {
      if (!ctx.sessionId) return;
      await ctx.sendEvent('client_quiz', {
        blockId,
        question,
        optionId,
        optionText,
        isCorrect,
      });
    },
    [ctx]
  );

  const emitReflection = useCallback(
    async (blockId: string, text: string) => {
      if (!ctx.sessionId) return;
      await ctx.sendEvent('client_reflection', {
        blockId,
        text,
      });
    },
    [ctx]
  );

  const emitWidgetState = useCallback(
    async (widgetKey: string, payload: Record<string, unknown>) => {
      if (!ctx.sessionId) return;
      await ctx.sendEvent('client_widget', {
        widgetKey,
        ...payload,
      });
    },
    [ctx]
  );

  return {
    ...ctx,
    emitQuizAnswer,
    emitReflection,
    emitWidgetState,
  };
}
