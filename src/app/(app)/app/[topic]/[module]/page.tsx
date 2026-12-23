import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, ChevronRight } from 'lucide-react';
import { createServerClient } from '@/lib/db/supabase-server';
import { requireAuth, IS_DEV_MOCK, MOCK_TOPICS, MOCK_MODULES } from '@/lib/auth';
import { NotesPanel } from '@/components/layout/notes-panel';
import { Button } from '@/components/ui/button';
import { getModuleContent } from '@/content/registry';
import { ModuleView } from '@/components/module/module-view';
import { ClientProgressSidebar } from '@/components/layout/client-progress-sidebar';
import { getMockProgressForUser } from '@/lib/progress/mock-progress';
import type { ModuleStatus } from '@/types';

interface Props {
  params: Promise<{ topic: string; module: string }>;
}

export default async function ModulePage({ params }: Props) {
  const { topic: topicSlug, module: moduleSlug } = await params;
  const user = await requireAuth();

  let topic: typeof MOCK_TOPICS[0] | null = null;
  let modules: typeof MOCK_MODULES = [];
  let progressRows: { module_id: string; status: string; last_block_id: string | null }[] = [];

  if (IS_DEV_MOCK) {
    topic = MOCK_TOPICS.find((t) => t.slug === topicSlug) ?? null;
    if (topic) {
      modules = MOCK_MODULES.filter((m) => m.topic_id === topic!.id);
    }
    progressRows = getMockProgressForUser(user.id).map((p) => ({
      module_id: p.module_id,
      status: p.status,
      last_block_id: p.last_block_id,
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
      const [{ data: m }, { data: p }] = await Promise.all([
        supabase
          .from('modules')
          .select('*')
          .eq('topic_id', topic.id)
          .order('order'),
        supabase
          .from('module_progress')
          .select('module_id, status, last_block_id')
          .eq('user_id', user.id),
      ]);
      modules = (m ?? []) as typeof MOCK_MODULES;
      progressRows = p ?? [];
    }
  }

  if (!topic) notFound();

  const moduleIdx = modules.findIndex((m) => m.slug === moduleSlug);
  if (moduleIdx === -1) notFound();

  const currentModule = modules[moduleIdx];
  const prevModule = modules[moduleIdx - 1] ?? null;
  const nextModule = modules[moduleIdx + 1] ?? null;
  const totalModules = modules.length;

  // Build progress map for sidebar and current module resume
  const progressByModuleId: Record<string, ModuleStatus> = {};
  for (const row of progressRows) {
    progressByModuleId[row.module_id] = row.status as ModuleStatus;
  }
  const currentProgress = progressRows.find((r) => r.module_id === currentModule.id);
  const initialStatus: ModuleStatus = (currentProgress?.status as ModuleStatus) ?? 'not_started';

  // Load block content
  const content = await getModuleContent(topicSlug, moduleSlug);
  const foundBlockIdx =
    content && currentProgress?.last_block_id
      ? content.blocks.findIndex((b) => b.id === currentProgress.last_block_id)
      : -1;
  const initialBlockIndex = foundBlockIdx >= 0 ? foundBlockIdx : 0;

  const progressPct = Math.round(((moduleIdx + 1) / totalModules) * 100);

  return (
    <div className="flex flex-col lg:flex-row gap-8 items-start">
      {/* Left Column: Full Course Roadmap & Progress Sidebar */}
      <ClientProgressSidebar
        modules={modules}
        currentModuleSlug={moduleSlug}
        topicSlug={topicSlug}
        progressByModuleId={progressByModuleId}
      />

      {/* Right Column: Active Module Content */}
      <div className="flex-1 min-w-0 w-full">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 text-xs text-slate-500 mb-4">
          <Link href="/app" className="hover:text-slate-300">Кабинет</Link>
          <ChevronRight className="h-3 w-3" />
          <Link href={`/app/${topicSlug}`} className="hover:text-slate-300">{topic.title}</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-slate-300">{currentModule.title}</span>
        </nav>

        {/* Module number + topic */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-slate-500">
              {String(moduleIdx + 1).padStart(2, '0')}
            </span>
            <span className="text-xs text-slate-500">·</span>
            <span className="text-xs text-slate-500">{topic.title}</span>
            <span className="text-xs text-slate-500">·</span>
            <span className="text-xs text-slate-500">{currentModule.estimated_minutes} мин.</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-100">{currentModule.title}</h1>
          <p className="mt-2 text-sm text-slate-400">{currentModule.summary}</p>
        </div>

        {/* Content area */}
        {content ? (
          <ModuleView
            content={content}
            moduleId={currentModule.id}
            moduleTitle={currentModule.title}
            topicSlug={topicSlug}
            moduleSlug={moduleSlug}
            nextModuleSlug={nextModule?.slug}
            prevModuleSlug={prevModule?.slug}
            initialBlockIndex={initialBlockIndex}
            initialStatus={initialStatus}
          />
        ) : (
          <>
            {/* Placeholder content — module not yet built */}
            <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900/30 p-10 text-center mb-8">
              <p className="text-slate-500 text-sm mb-1">Контент модуля</p>
              <p className="text-slate-400 font-medium">{currentModule.title}</p>
              <p className="text-xs text-slate-600 mt-3">
                Интерактивный контент будет добавлен в следующих фазах разработки
              </p>
            </div>

            {/* Navigation for placeholder modules */}
            <div className="flex items-center justify-between gap-4 mt-8 pt-6 border-t border-slate-800">
              <div>
                {prevModule ? (
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/app/${topicSlug}/${prevModule.slug}`} className="inline-flex items-center gap-1.5">
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span className="max-w-[120px] truncate">{prevModule.title}</span>
                    </Link>
                  </Button>
                ) : (
                  <Button asChild variant="ghost" size="sm">
                    <Link href={`/app/${topicSlug}`} className="inline-flex items-center gap-1.5">
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>К теме</span>
                    </Link>
                  </Button>
                )}
              </div>
              <div>
                {nextModule ? (
                  <Button asChild size="sm">
                    <Link href={`/app/${topicSlug}/${nextModule.slug}`} className="inline-flex items-center gap-1.5">
                      <span className="max-w-[120px] truncate">{nextModule.title}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                ) : (
                  <Button asChild variant="secondary" size="sm">
                    <Link href={`/app/${topicSlug}`} className="inline-flex items-center gap-1.5">
                      <span>Завершить тему</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          </>
        )}

        {/* Notes panel */}
        <NotesPanel moduleId={currentModule.id} />
      </div>
    </div>
  );
}
