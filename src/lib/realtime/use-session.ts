'use client';

/**
 * React hook for real-time session sync.
 * Uses Server-Sent Events (SSE) for receiving and POST for sending.
 * 
 * This approach works without Supabase Realtime:
 *   - GET  /api/sessions/[id]/stream → SSE stream
 *   - POST /api/sessions/[id]/events → send event
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import type { RealtimeEvent, RealtimeEventType, LiveSession } from '@/types';

export interface UseSessionOptions {
  sessionId: string;
  role: 'host' | 'client';
  onEvent?: (event: RealtimeEvent) => void;
  onConnectionChange?: (connected: boolean) => void;
}

export interface UseSessionReturn {
  connected: boolean;
  session: LiveSession | null;
  events: RealtimeEvent[];
  sendEvent: (type: RealtimeEventType, payload: Record<string, unknown>) => Promise<void>;
  navigateTo: (moduleId: string, blockId: string) => Promise<void>;
  endSession: () => Promise<void>;
}

export function useSession({
  sessionId,
  role,
  onEvent,
  onConnectionChange,
}: UseSessionOptions): UseSessionReturn {
  const [connected, setConnected] = useState(false);
  const [session, setSession] = useState<LiveSession | null>(null);
  const [events, setEvents] = useState<RealtimeEvent[]>([]);
  const eventSourceRef = useRef<EventSource | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  // Connect to SSE stream
  useEffect(() => {
    let cancelled = false;

    function connect() {
      if (cancelled) return;

      const es = new EventSource(`/api/sessions/${sessionId}/stream?role=${role}`);
      eventSourceRef.current = es;

      es.onopen = () => {
        if (cancelled) return;
        setConnected(true);
        onConnectionChange?.(true);
      };

      es.addEventListener('session', (e) => {
        if (cancelled) return;
        try {
          const data = JSON.parse(e.data);
          setSession(data);
        } catch { /* ignore */ }
      });

      es.addEventListener('event', (e) => {
        if (cancelled) return;
        try {
          const data: RealtimeEvent = JSON.parse(e.data);
          setEvents((prev) => [...prev.slice(-199), data]);
          onEventRef.current?.(data);
        } catch { /* ignore */ }
      });

      es.addEventListener('ping', () => {
        // Keep-alive, do nothing
      });

      es.onerror = () => {
        if (cancelled) return;
        setConnected(false);
        onConnectionChange?.(false);
        es.close();

        // Reconnect after 2 seconds
        reconnectTimerRef.current = setTimeout(() => {
          if (!cancelled) connect();
        }, 2000);
      };
    }

    connect();

    return () => {
      cancelled = true;
      eventSourceRef.current?.close();
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
    };
  }, [sessionId, role, onConnectionChange]);

  // Send event
  const sendEvent = useCallback(
    async (type: RealtimeEventType, payload: Record<string, unknown>) => {
      await fetch(`/api/sessions/${sessionId}/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, actor: role, payload }),
      });
    },
    [sessionId, role]
  );

  // Navigate to block
  const navigateTo = useCallback(
    async (moduleId: string, blockId: string) => {
      await sendEvent('navigate', { moduleId, blockId });
    },
    [sendEvent]
  );

  // End session
  const endSessionFn = useCallback(async () => {
    await fetch(`/api/sessions/${sessionId}`, { method: 'DELETE' });
    eventSourceRef.current?.close();
    setConnected(false);
  }, [sessionId]);

  return { connected, session, events, sendEvent, navigateTo, endSession: endSessionFn };
}
