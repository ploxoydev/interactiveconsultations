'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Check, X, Loader2 } from 'lucide-react';

type TopicAction = 'topic_1' | 'topic_2' | 'bundle';

interface EntitlementActionsProps {
  userId: string;
  currentEntitlements: { topic_id: string; expires_at: string | null }[];
}

const topicLabels: Record<TopicAction, string> = {
  topic_1: 'Тема 1',
  topic_2: 'Тема 2',
  bundle: 'Пакет (обе)',
};

export function EntitlementActions({ userId, currentEntitlements }: EntitlementActionsProps) {
  const router = useRouter();
  const { success, error } = useToast();
  const [loading, setLoading] = useState<string | null>(null);

  const entitled = new Set(
    currentEntitlements
      .filter((e) => !e.expires_at || new Date(e.expires_at) > new Date())
      .map((e) => e.topic_id)
  );

  async function toggle(topicId: TopicAction) {
    const action = entitled.has(topicId) ? 'revoke' : 'grant';
    setLoading(topicId);
    try {
      const res = await fetch('/api/admin/entitlements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, topic_id: topicId, action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      success(
        action === 'grant' ? 'Доступ открыт' : 'Доступ закрыт',
        `${topicLabels[topicId]} — ${action === 'grant' ? '✓' : '✗'}`
      );
      router.refresh();
    } catch (err: unknown) {
      error('Ошибка', err instanceof Error ? err.message : 'Не удалось изменить доступ');
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      {(Object.keys(topicLabels) as TopicAction[]).map((topicId) => {
        const hasAccess = entitled.has(topicId);
        const isLoading = loading === topicId;

        return (
          <div key={topicId} className="flex items-center gap-1.5">
            {hasAccess && (
              <Badge variant="default" className="h-6">
                <Check className="h-3 w-3 mr-1" />
                {topicLabels[topicId]}
              </Badge>
            )}
            <Button
              size="sm"
              variant={hasAccess ? 'destructive' : 'default'}
              onClick={() => toggle(topicId)}
              disabled={isLoading || loading !== null}
              className="h-7 text-xs"
            >
              {isLoading ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : hasAccess ? (
                <>
                  <X className="h-3 w-3" />
                  Закрыть
                </>
              ) : (
                <>
                  <Check className="h-3 w-3" />
                  {topicLabels[topicId]}
                </>
              )}
            </Button>
          </div>
        );
      })}
    </div>
  );
}
