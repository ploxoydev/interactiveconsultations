/**
 * API: /api/sessions/[id]/stream
 * GET — Server-Sent Events stream for real-time updates
 * 
 * Events sent:
 *   - "session" — initial session state
 *   - "event"   — realtime events (navigate, widget_event, etc.)
 *   - "ping"    — keep-alive every 15s
 */
import { NextRequest } from 'next/server';
import { getSession, subscribe } from '@/lib/realtime/session-store';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = getSession(id);

  if (!session) {
    return new Response('Session not found', { status: 404 });
  }

  const encoder = new TextEncoder();
  let unsubscribe: (() => void) | null = null;
  let pingInterval: ReturnType<typeof setInterval> | null = null;

  const stream = new ReadableStream({
    start(controller) {
      // Send initial session state
      const sessionData = `event: session\ndata: ${JSON.stringify(session)}\n\n`;
      controller.enqueue(encoder.encode(sessionData));

      // Subscribe to events
      unsubscribe = subscribe(id, (event) => {
        try {
          const eventData = `event: event\ndata: ${JSON.stringify(event)}\n\n`;
          controller.enqueue(encoder.encode(eventData));
        } catch {
          // Stream may be closed
        }
      });

      // Keep-alive ping every 15 seconds
      pingInterval = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(`event: ping\ndata: ${Date.now()}\n\n`));
        } catch {
          // Stream closed, clean up
          if (pingInterval) clearInterval(pingInterval);
          if (unsubscribe) unsubscribe();
        }
      }, 15000);

      // Handle client disconnect
      request.signal.addEventListener('abort', () => {
        if (pingInterval) clearInterval(pingInterval);
        if (unsubscribe) unsubscribe();
        try { controller.close(); } catch { /* already closed */ }
      });
    },
    cancel() {
      if (pingInterval) clearInterval(pingInterval);
      if (unsubscribe) unsubscribe();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
