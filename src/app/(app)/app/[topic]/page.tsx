import { notFound } from 'next/navigation';
import { createServerClient } from '@/lib/db/supabase-server';
import { requireAuth, IS_DEV_MOCK, MOCK_TOPICS, MOCK_MODULES } from '@/lib/auth';
import { getMockProgressForUser } from '@/lib/progress/mock-progress';
import { ModuleRoadmap } from '@/components/layout/module-roadmap';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

interface Props {
  params: Promise<{ topic: string }>;
}

export default async function TopicPage({ params }: Props) {
  const { topic: topicSlug } = await params;
  const user = await requireAuth();

  let topic: typeof MOCK_TOPICS[0] | null = null;
  let modulesRaw: typeof MOCK_MODULES = [];
  let progress: { module_id: string; status: string }[] = [];

  if (IS_DEV_MOCK) {
    topic = MOCK_TOPICS.find((t) => t.slug === topicSlug) ?? null;
    if (topic) {
      modulesRaw = MOCK_MODULES.filter((m) => m.topic_id === topic!.id);
    }
    progress = getMockProgressForUser(user.id).map((p) => ({
      module_id: p.module_id,
      status: p.status,
    }));
  } else {
    const supabase = await createServerClient();

    const { data: t } = await supabase
      .from('topics')
      .select('*')
      .eq('slug', topicSlug)
      .single();
    topic = t as typeof MOCK_TOPICS[0] | null;

    if (topic) {
      const { data: m } = await supabase
        .from('modules')
        .select('*')
        .eq('topic_id', topic.id)
        .order('order');
      modulesRaw = (m ?? []) as typeof MOCK_MODULES;

      const { data: p } = await supabase
        .from('module_progress')
        .select('module_id, status')
        .eq('user_id', user.id);
      progress = p ?? [];
    }
  }

  if (!topic) notFound();

  const progressMap = new Map(
    progress.map((p) => [p.module_id, p.status as 'not_started' | 'in_progress' | 'done'])
  );

  const modulesWithProgress = modulesRaw.map((m) => ({
    ...m,
    status: progressMap.get(m.id) ?? 'not_started' as const,
  }));

  const doneCount = modulesWithProgress.filter((m) => m.status === 'done').length;

  return (
    <div className="max-w-2xl mx-auto">
      <Link
        href="/app"
        className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200 transition-colors mb-6"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Личный кабинет
      </Link>

      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-100">{topic.title}</h1>
        {topic.description && (
          <p className="mt-2 text-sm text-slate-400">{topic.description}</p>
        )}
        <p className="mt-3 text-xs text-slate-500">
          Выполнено {doneCount} из {modulesWithProgress.length} модулей
        </p>
      </div>

      <ModuleRoadmap modules={modulesWithProgress} topicSlug={topicSlug} />
    </div>
  );
}
