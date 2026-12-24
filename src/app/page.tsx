import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CandlestickChart,
  Search,
  Briefcase,
  BookMarked,
  Sliders,
  PlayCircle,
  Sparkles,
  Lock,
  CheckCircle2,
  FolderOpen,
  ShieldCheck,
} from 'lucide-react';
import { getUser } from '@/lib/auth';
import { getTaCourse } from '@/lib/ta-course/store';
import { ThemeToggle } from '@/components/theme/theme-toggle';

export const dynamic = 'force-dynamic';

const TOOLS = [
  {
    href: '/app/screener',
    icon: Search,
    badge: 'Yahoo Finance Live',
    title: 'Фундаментальный скринер & 10-K',
    desc: 'Сравнение компаний по живым мультипликаторам P/E, PEG, Debt/EBITDA, маржинальности, FCF и чтение отчётов 10-K.',
  },
  {
    href: '/app/market-lab',
    icon: CandlestickChart,
    badge: 'TradingView',
    title: 'Market Lab и графики',
    desc: 'Полноценный виджет TradingView с панелью рисования, индикаторами SMA/EMA/RSI/MACD и сохранением ваших уровней.',
  },
  {
    href: '/app/portfolio',
    icon: Briefcase,
    badge: 'P&L и доли',
    title: 'Мой портфель & Машина времени',
    desc: 'Учёт реальных позиций (тикер, кол-во, цена входа), дневной и общий P&L, концентрация по тикерам и секторам.',
  },
  {
    href: '/app/options',
    icon: Sliders,
    badge: 'Цепочки опционов',
    title: 'Опционы и конструктор стратегий',
    desc: 'Живые опционные цепочки Yahoo Finance с выбором даты экспирации, расчёт греков (Black-Scholes) и кривая P&L.',
  },
  {
    href: '/app/journal',
    icon: BookMarked,
    badge: 'Календарь и KPI',
    title: 'Торговый журнал',
    desc: 'Месячный календарь сделок, кривая доходности, Win Rate, Profit Factor, скаутинг идей, снимки капитала и экспорт CSV.',
  },
  {
    href: '/app/replay',
    icon: PlayCircle,
    badge: 'Тренажёр',
    title: 'Market Replay и кейсы',
    desc: 'Отработка торговых решений на истории рынка без подглядывания в будущее и разбор реальных рыночных сценариев.',
  },
];

const PAID_COURSES = [
  {
    slug: 'osnovy-investirovaniya',
    title: 'Основы инвестирования',
    modules: '9 модулей',
    desc: 'Инфляция, сравнение активов, риск и волатильность, облигации, введение в опционы, кризисы, налоги (РК), безопасность и сборка портфеля.',
  },
  {
    slug: 'optsionniy-treyding',
    title: 'Дейтрейдинг опционами: 0–1 DTE',
    modules: '7 модулей',
    desc: 'Call/Put и страйки, IV Rank и Option Chain, греки и тета-распад, построение 1H уровней, сетапы, ADD/VOLD, дисциплина и хеджирование.',
  },
];

export default async function LandingPage() {
  let isAuthed = false;
  try {
    const user = await getUser();
    isAuthed = Boolean(user);
  } catch {
    isAuthed = false;
  }

  const taCourse = await getTaCourse();
  const targetHref = (path: string) =>
    isAuthed ? path : `/login?redirectTo=${encodeURIComponent(path)}`;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="text-xl font-bold tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300">
              АЛЬФА
            </span>
            <span className="text-xs text-slate-500 hidden sm:inline">
              Инвестиционный навигатор
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-xs text-slate-400">
            <a href="#free-course" className="hover:text-emerald-400 transition-colors">Бесплатный курс</a>
            <a href="#tools" className="hover:text-emerald-400 transition-colors">Инструменты</a>
            <a href="#programs" className="hover:text-emerald-400 transition-colors">Программы</a>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            {isAuthed ? (
              <Link
                href="/app"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
              >
                В личный кабинет
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login?redirectTo=%2Fapp"
                  className="px-3.5 py-2 rounded-xl border border-slate-700 text-slate-200 hover:border-slate-500 text-xs font-medium transition-colors"
                >
                  Войти
                </Link>
                <Link
                  href="/login?tab=register&redirectTo=%2Fapp%2Ftehanaliz"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
                >
                  Регистрация
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 space-y-20">
        {/* Hero Section */}
        <section className="text-center max-w-4xl mx-auto space-y-6">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 text-xs font-semibold">
            <Sparkles className="h-3.5 w-3.5" />
            Интерактивная финансовая станция и обучение
          </span>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-tight">
            Учитесь анализировать рынок, опционы и портфель{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400">
              на реальных графиках
            </span>
          </h1>
          <p className="text-sm sm:text-base text-slate-400 max-w-2xl mx-auto leading-relaxed">
            Ознакомьтесь со всеми программами и инструментами ниже. Для прохождения бесплатного курса по техническому анализу, ведения портфеля и торгового журнала потребуется быстрая регистрация.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href={targetHref('/app/tehanaliz')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors shadow-lg shadow-emerald-900/40"
            >
              Начать бесплатный курс
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href={targetHref('/app')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-slate-700 bg-slate-900/80 hover:border-slate-500 text-slate-200 text-sm font-medium transition-colors"
            >
              Открыть личный кабинет
            </Link>
          </div>
        </section>

        {/* Free Open Course Preview (8 Modules Syllabus) */}
        <section id="free-course" className="space-y-6">
          <div className="rounded-3xl border border-emerald-500/40 bg-gradient-to-br from-emerald-950/35 via-slate-900/90 to-slate-950 p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-2 max-w-3xl">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 rounded-full">
                  <Sparkles className="h-3 w-3" />
                  Бесплатный курс после регистрации
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold text-white">{taCourse.title}</h2>
                <p className="text-sm text-slate-300 leading-relaxed">{taCourse.description}</p>
              </div>
              <Link
                href={targetHref('/app/tehanaliz')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors shrink-0"
              >
                {isAuthed ? 'Открыть курс' : 'Войти и начать бесплатно'}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {taCourse.modules.map((mod) => (
                <Link
                  key={mod.id}
                  href={targetHref('/app/tehanaliz')}
                  className="group p-4 rounded-2xl border border-slate-800 bg-slate-950/75 hover:border-emerald-500/40 transition-colors space-y-1.5"
                >
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-emerald-400 font-bold">Модуль {String(mod.order).padStart(2, '0')}</span>
                    <span className="text-slate-500">{mod.tasks.length} зад.</span>
                  </div>
                  <div className="text-sm font-semibold text-slate-100 group-hover:text-emerald-300 transition-colors">
                    {mod.title}
                  </div>
                  <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">{mod.summary}</p>
                </Link>
              ))}
            </div>

            <div className="flex flex-wrap gap-4 text-xs text-slate-400 pt-1">
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> 8 типов заданий: зоны, линии, свечи, Фибоначчи, Replay</span>
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> Порог перехода 70%</span>
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> 10 графиков в итоговом тренажёре</span>
            </div>
          </div>
        </section>

        {/* Interactive Tools Showcase */}
        <section id="tools" className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">Инструменты платформы</span>
              <h2 className="text-2xl font-bold text-white mt-1">Всё необходимое для анализа и учёта сделок</h2>
            </div>
            <span className="text-xs text-slate-500 inline-flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5" /> Доступ к инструментам открывается после входа
            </span>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {TOOLS.map((tool) => {
              const Icon = tool.icon;
              const slug = tool.href.replace('/app/', '');
              return (
                <Link
                  key={tool.href}
                  href={isAuthed ? tool.href : `/preview/${slug}`}
                  className="group p-6 rounded-2xl border border-slate-800 bg-slate-900/70 hover:border-emerald-500/40 transition-all space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center">
                      <Icon className="h-5 w-5 text-emerald-400" />
                    </div>
                    <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300">
                      {tool.badge}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white group-hover:text-emerald-300 transition-colors">
                    {tool.title}
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{tool.desc}</p>
                  <div className="pt-1 inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                    {isAuthed ? 'Открыть' : 'Смотреть превью'}
                    <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Paid Consulting Programs Preview */}
        <section id="programs" className="space-y-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">Обучающие программы</span>
            <h2 className="text-2xl font-bold text-white mt-1">Основные курсы и живые консультации</h2>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            {PAID_COURSES.map((c) => (
              <Link
                key={c.slug}
                href={targetHref(`/app/${c.slug}`)}
                className="group p-6 rounded-2xl border border-slate-800 bg-slate-900/70 hover:border-slate-600 transition-all space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-slate-300">
                    <BookOpen className="h-4 w-4 text-emerald-400" />
                    {c.modules}
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2.5 py-0.5 rounded-full">
                    <ShieldCheck className="h-3 w-3" /> По подписке / консультации
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white group-hover:text-emerald-300 transition-colors">
                  {c.title}
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">{c.desc}</p>
                <div className="pt-1 inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                  Подробнее в кабинете
                  <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </Link>
            ))}
          </div>

          {/* Personal Workspace Teaser */}
          <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/50 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3 max-w-2xl">
              <FolderOpen className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <div className="text-sm font-bold text-white">Личное рабочее пространство с консультантом</div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Персональные материалы, практические задания с загрузкой PDF и скриншотов графиков, обратная связь и живые совместные сессии.
                </p>
              </div>
            </div>
            <Link
              href={targetHref('/app/workspace')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 text-xs font-semibold transition-colors"
            >
              {isAuthed ? 'Открыть пространство' : 'Войти'}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-800/80 py-8 text-center text-xs text-slate-600">
        Образовательный материал. Не является индивидуальной инвестиционной или налоговой рекомендацией.
      </footer>
    </div>
  );
}
