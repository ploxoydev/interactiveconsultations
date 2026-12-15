'use client';

import React, { createContext, useContext } from 'react';

export interface MirroredQuizState {
  blockId: string;
  question: string;
  optionId: string;
  optionText: string;
  isCorrect: boolean;
  submitted?: boolean;
  timestamp: number;
}

export interface MirroredReflectionState {
  blockId: string;
  text: string;
  timestamp: number;
}

export interface ClientMirrorState {
  latestQuiz?: MirroredQuizState;
  latestReflection?: MirroredReflectionState;
  latestWidgets?: Record<string, { payload: Record<string, unknown>; timestamp: number }>;
}

const ClientMirrorContext = createContext<ClientMirrorState | null>(null);

export function ClientMirrorProvider({
  value,
  children,
}: {
  value: ClientMirrorState;
  children: React.ReactNode;
}) {
  return (
    <ClientMirrorContext.Provider value={value}>
      {children}
    </ClientMirrorContext.Provider>
  );
}

export function useClientMirror(): ClientMirrorState | null {
  return useContext(ClientMirrorContext);
}

export function useMirroredWidgetState(widgetKey: string): Record<string, unknown> | undefined {
  const mirror = useContext(ClientMirrorContext);
  return mirror?.latestWidgets?.[widgetKey]?.payload;
}
