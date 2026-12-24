import Link from 'next/link';
import { createServerClient } from '@/lib/db/supabase-server';
import { requireAuth, IS_DEV_MOCK, MOCK_TOPICS, MOCK_MODULES, MOCK_ENTITLEMENTS } from '@/lib/auth';
import { getMockProgressForUser } from '@/lib/progress/mock-progress';
import { TopicCard } from '@/components/layout/topic-card';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/state-views';
import { Search, Clock, ArrowRight, BookOpen } from 'lucide-react';

export default async function CabinetPage() {
  const user = await requireAuth();

  let topics: typeof MOCK_TOPICS = [];
  let entitlements: { topic_id: string; expires_at: string | null }[] = [];
  let modules: { id: string; topic_id: string; slug: string }[] = [];
  let progress: { module_id: string; status: string }[] = [];

  if (IS_DEV_MOCK) {
    topics = MOCK_TOPICS;
    // Admin gets access to everything in dev mock
    if (user.role === 'admin') {
      entitlements = MOCK_TOPICS.map((t) => ({ topic_id: t.id, expires_at: null }));
    } else {
      entitlements = MOCK_ENTITLEMENTS.filter((e) => e.user_id === user.id);
    }
    modules = MOCK_MODULES.map((m) => ({ id: m.id, topic_id: m.topic_id, slug: m.slug }));
    progress = getMockProgressForUser(user.id).map((p) => ({
      module_id: p.module_id,
      status: p.status,
    }));
  } else {
    const supabase = await createServerClient();

    const { data: t } = await supabase
      .from('topics')
      .select('*')
      .eq('published', true)
      .order('order');
    topics = (t ?? []) as typeof MOCK_TOPICS;

    const { data: e } = await supabase
      .from('entitlements')
      .select('topic_id, expires_at')
      .eq('user_id', user.id);
    entitlements = e ?? [];

    const { data: m } = await supabase
      .from('modules')
      .select('id, topic_id, slug');
    modules = m ?? [];

    const { data: p } = await supabase
      .from('module_progress')
      .select('module_id, status')
      .eq('user_id', user.id);
    progress = p ?? [];
  }

  const entitledTopics = new Set(
    user.role === 'admin'
      ? topics.map((t) => t.id)
      : entitlements
          .filter((e) => !e.expires_at || new Date(e.expires_at) > new Date())
          .flatMap((e) => (e.topic_id === 'bundle' ? topics.map((t) => t.id) : [e.topic_id]))
  );

  function getTopicProgress(topicId: string): number {
    const topicModules = modules.filter((m) => m.topic_id === topicId);
    if (!topicModules.length) return 0;
    const done = progress.filter(
      (p) => p.status === 'done' && topicModules.some((m) => m.id === p.module_id)
    ).length;
    return Math.round((done / topicModules.length) * 100);
  }

  function getContinueSlug(topicId: string): string | undefined {
    const topicModules = modules.filter((m) => m.topic_id === topicId);
    const inProgress = progress.find(
      (p) => p.status === 'in_progress' && topicModules.some((m) => m.id === p.module_id)
    );
    if (!inProgress) return undefined;
    return topicModules.find((m) => m.id === inProgress.module_id)?.slug;
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title={`Личный кабинет${user.full_name ? `, ${user.full_name.split(' ')[0]}` : ''}`}
        description="Интерактивная финансовая станция: обучающие программы, фундаментальный скринер и симулятор портфеля во времени."
        actions={
          <Button asChild>
            <Link href="/app/workspace">
              Рабочее пространство (Задания &amp; Сессии)
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        }
      />

      {/* Interactive Investor Tools */}
      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-[#b6c2d1]">
          Практические инструменты инвестора
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Link
            href="/app/screener"
            className="group flex flex-col justify-between rounded-xl border border-[#232c38] bg-[#11161d] p-5 transition-colors duration-150 hover:border-[#323f50] hover:bg-[#171e27]/60"
          >
            <div>
              <div className="flex items-start justify-between gap-3 mb-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#232c38] bg-[#171e27]">
                  <Search className="h-4 w-4 text-[#b6c2d1]" />
                </div>
                <Badge variant="secondary">P/E, PEG &amp; 10-K</Badge>
              </div>

              <h3 className="text-base font-semibold text-slate-100">
                Скринер акций &amp; Практикум отчётов
              </h3>
              <p className="mt-1.5 text-sm text-[#b6c2d1] leading-relaxed">
                Сравнивайте Apple, Nvidia, Microsoft по мультипликаторам P/E, PEG и долговой нагрузке. Учитесь читать формы 10-K (выручка, баланс, свободный денежный поток FCF).
              </p>
            </div>

            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-200 group-hover:text-white transition-colors">
              Открыть скринер и разбор отчётов
              <ArrowRight className="h-4 w-4 shrink-0 text-[#8494a7]" />
            </span>
          </Link>

          <Link
            href="/app/portfolio"
            className="group flex flex-col justify-between rounded-xl border border-[#232c38] bg-[#11161d] p-5 transition-colors duration-150 hover:border-[#323f50] hover:bg-[#171e27]/60"
          >
            <div>
              <div className="flex items-start justify-between gap-3 mb-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#232c38] bg-[#171e27]">
                  <Clock className="h-4 w-4 text-[#b6c2d1]" />
                </div>
                <Badge variant="secondary">Горизонт 1–20+ лет</Badge>
              </div>

              <h3 className="text-base font-semibold text-slate-100">
                Мой портфель &amp; Машина времени
              </h3>
              <p className="mt-1.5 text-sm text-[#b6c2d1] leading-relaxed">
                Соберите свой инвестиционный портфель и проматывайте время слайдером вперёд: смотрите прирост сложного процента, пассивный дивидендный доход и защиту от инфляции.
              </p>
            </div>

            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-200 group-hover:text-white transition-colors">
              Запустить симулятор портфеля
              <ArrowRight className="h-4 w-4 shrink-0 text-[#8494a7]" />
            </span>
          </Link>
        </div>
      </section>

      {/* Courses & Topics Section */}
      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-[#b6c2d1]">
          Обучающие программы и темы консультаций
        </h2>

        {/* Open Free Course Card (accessible to ALL users) */}
        <Link
          href="/app/tehanaliz"
          className="group block rounded-xl border border-emerald-500/30 bg-[#11161d] p-6 transition-colors duration-150 hover:border-emerald-500/60 hover:bg-[#171e27]/60"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <Badge variant="default">Бесплатно · Открыто для всех</Badge>
            <span className="text-xs font-mono tabular-nums text-[#8494a7]">
              8 модулей · 10 кейсов в тренажёре
            </span>
          </div>
          <h3 className="text-lg font-semibold text-slate-100">
            Практикум технического анализа
          </h3>
          <p className="mt-1.5 text-sm text-[#b6c2d1] max-w-3xl leading-relaxed">
            Короткая теория → пример на графике → интерактивное задание → разбор. Свечи, тренд, уровни поддержки/сопротивления, ложные пробои, фигуры, индикаторы, Фибоначчи, риск-менеджмент и итоговый тренажёр из 10 графиков.
          </p>
          <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-400 group-hover:text-emerald-300 transition-colors">
            Открыть бесплатный курс
            <ArrowRight className="h-4 w-4 shrink-0" />
          </span>
        </Link>

        {!topics?.length ? (
          <EmptyState
            icon={BookOpen}
            title="Темы ещё не добавлены"
            description="Когда консультант опубликует обучающие программы, они появятся здесь."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {topics.map((topic) => (
              <TopicCard
                key={topic.id}
                topic={topic}
                entitled={entitledTopics.has(topic.id)}
                progress={getTopicProgress(topic.id)}
                continueModuleSlug={getContinueSlug(topic.id)}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
