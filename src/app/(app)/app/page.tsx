import Link from 'next/link';
import { createServerClient } from '@/lib/db/supabase-server';
import { requireAuth, IS_DEV_MOCK, MOCK_TOPICS, MOCK_MODULES, MOCK_ENTITLEMENTS } from '@/lib/auth';
import { getMockProgressForUser } from '@/lib/progress/mock-progress';
import { TopicCard } from '@/components/layout/topic-card';
import { Search, Briefcase, ArrowRight, TrendingUp, Clock, FileText, Sparkles } from 'lucide-react';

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
    <div className="space-y-10">
      {/* Welcome Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-100 tracking-tight">
            Личный кабинет{user.full_name ? `, ${user.full_name.split(' ')[0]}` : ''}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Интерактивная финансовая станция: обучающие программы, фундаментальный скринер и симулятор портфеля во времени.
          </p>
        </div>
        <Link
          href="/app/workspace"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-600/30 text-sm font-semibold transition-colors"
        >
          Рабочее пространство (Задания &amp; Сессии)
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Interactive Investor Tools Banner */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-emerald-400" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Практические инструменты инвестора
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Tool Card 1: Screener & Report Reader */}
          <Link
            href="/app/screener"
            className="group relative p-6 rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900/90 via-slate-900/60 to-slate-950 hover:border-emerald-500/50 hover:shadow-xl hover:shadow-emerald-950/20 transition-all duration-300"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Search className="h-5 w-5 text-emerald-400" />
              </div>
              <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                P/E, PEG & 10-K
              </span>
            </div>

            <h3 className="text-base font-bold text-white group-hover:text-emerald-300 transition-colors">
              Скринер акций & Практикум отчётов
            </h3>
            <p className="text-xs text-slate-400 mt-2 leading-relaxed">
              Сравнивайте Apple, Nvidia, Microsoft по мультипликаторам P/E, PEG и долговой нагрузке. Учитесь читать формы 10-K (выручка, баланс, свободный денежный поток FCF).
            </p>

            <div className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-emerald-400 group-hover:translate-x-1 transition-transform">
              Открыть скринер и разбор отчётов
              <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </Link>

          {/* Tool Card 2: Portfolio & Time Machine */}
          <Link
            href="/app/portfolio"
            className="group relative p-6 rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900/90 via-slate-900/60 to-slate-950 hover:border-emerald-500/50 hover:shadow-xl hover:shadow-emerald-950/20 transition-all duration-300"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Clock className="h-5 w-5 text-blue-400" />
              </div>
              <span className="text-xs font-semibold text-blue-400 bg-blue-500/10 border border-blue-500/20 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                Горизонт 1–20+ лет
              </span>
            </div>

            <h3 className="text-base font-bold text-white group-hover:text-blue-300 transition-colors">
              Мой портфель & Машина времени
            </h3>
            <p className="text-xs text-slate-400 mt-2 leading-relaxed">
              Соберите свой инвестиционный портфель и проматывайте время слайдером вперёд: смотрите прирост сложного процента, пассивный дивидендный доход и защиту от инфляции.
            </p>

            <div className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-blue-400 group-hover:translate-x-1 transition-transform">
              Запустить симулятор портфеля
              <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </Link>
        </div>
      </div>

      {/* Courses & Topics Section */}
      <div className="space-y-4">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
          Обучающие программы и темы консультаций
        </h2>

        {/* Open Free Course Card (accessible to ALL users) */}
        <Link
          href="/app/tehanaliz"
          className="group block p-6 rounded-2xl border border-emerald-500/40 bg-gradient-to-br from-emerald-950/35 via-slate-900/90 to-slate-950 hover:border-emerald-400/70 transition-all shadow-lg"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 rounded-full">
              <Sparkles className="h-3 w-3" />
              Бесплатно · Открыто для всех
            </span>
            <span className="text-xs font-mono text-slate-400">
              8 модулей · 10 кейсов в тренажёре
            </span>
          </div>
          <h3 className="text-lg font-bold text-white group-hover:text-emerald-300 transition-colors">
            Практикум технического анализа
          </h3>
          <p className="text-xs text-slate-400 mt-1.5 max-w-3xl leading-relaxed">
            Короткая теория → пример на графике → интерактивное задание → разбор. Свечи, тренд, уровни поддержки/сопротивления, ложные пробои, фигуры, индикаторы, Фибоначчи, риск-менеджмент и итоговый тренажёр из 10 графиков.
          </p>
          <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 group-hover:translate-x-1 transition-transform">
            Открыть бесплатный курс
            <ArrowRight className="h-3.5 w-3.5" />
          </div>
        </Link>

        {!topics?.length ? (
          <p className="text-slate-500">Темы ещё не добавлены.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-2">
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
      </div>
    </div>
  );
}
