# Архитектура: АЛЬФА — Интерактивная платформа обучения инвестированию

## Обзор

Веб-приложение для проведения живых индивидуальных консультаций по инвестированию. Консультант (admin) и клиент (1–2 человека) работают в одной сессии: консультант ведёт теорию по блокам, клиент выполняет интерактивные задания, консультант видит действия клиента в реальном времени.

## Стек

| Слой | Технология |
|------|-----------|
| Framework | Next.js 15 (App Router), TypeScript strict |
| Стили | Tailwind CSS 4, shadcn/ui, тёмная тема по умолчанию |
| Анимации | Framer Motion (UI), GSAP (сложные timeline) |
| 3D | React Three Fiber + drei + postprocessing |
| Графики | TradingView Lightweight Charts, Recharts |
| Backend / БД | Supabase (Postgres, Auth, RLS, Realtime) |
| Валидация | Zod |
| Тесты | Vitest (unit), Playwright (e2e) |
| Деплой | Vercel |
| Шрифты | Inter (UI), JetBrains Mono (цифры) |

## Маршрутизация (App Router)

```
src/app/
├── layout.tsx                     # Root layout, шрифты, тема, провайдеры
├── page.tsx                       # Landing / Login (публичная)
├── (auth)/
│   ├── login/page.tsx             # Экран входа с 3D-фоном
│   └── verify/page.tsx            # Верификация OTP-кода
├── (app)/                         # Группа с middleware: auth + entitlements
│   ├── layout.tsx                 # App shell: sidebar, header
│   ├── app/
│   │   ├── page.tsx               # Кабинет: карточки тем, прогресс
│   │   └── [topic]/
│   │       ├── page.tsx           # Дорожная карта модулей
│   │       └── [module]/
│   │           └── page.tsx       # Пошаговый модуль (блоки)
│   └── games/                     # 🔒 Зарезервировано (точка расширения)
│       └── page.tsx               # Заглушка
├── admin/                         # Группа с middleware: role === 'admin'
│   ├── layout.tsx
│   ├── page.tsx                   # Dashboard
│   ├── clients/page.tsx           # Управление клиентами
│   ├── clients/[id]/page.tsx      # Карточка клиента
│   ├── sessions/page.tsx          # Живые сессии
│   ├── market/page.tsx            # Управление котировками
│   └── audit/page.tsx             # Лог действий
├── api/
│   ├── auth/[...supabase]/route.ts
│   ├── admin/
│   │   ├── clients/route.ts
│   │   ├── entitlements/route.ts
│   │   ├── market/refresh/route.ts
│   │   └── sessions/route.ts
│   ├── modules/
│   │   ├── progress/route.ts
│   │   └── results/route.ts
│   ├── market/
│   │   └── snapshots/route.ts
│   └── live/
│       └── events/route.ts
└── not-found.tsx
```

## Модель данных (ER)

```
profiles ─┐
          ├──< entitlements >── topics
          ├──< module_progress >── modules ──< topics
          ├──< interactive_results >── modules
          ├──< notes >── modules
          ├──< live_sessions (host) >──< live_events
          └──< live_sessions (client)
          
market_snapshots (символ × дата)
historical_series (символ × день × OHLC)
audit_log (actor → target, action, meta)
```

### Таблицы

| Таблица | Назначение |
|---------|-----------|
| `profiles` | Пользователи (admin/client), email, имя |
| `entitlements` | Права доступа к темам с опциональным сроком |
| `topics` | Темы (topic_1, topic_2), порядок, статус публикации |
| `modules` | Модули внутри темы, порядок, время прохождения |
| `module_progress` | Прогресс клиента по модулю (not_started / in_progress / done) |
| `interactive_results` | Результаты интерактивных заданий (JSONB payload) |
| `live_sessions` | Живые сессии консультант ↔ клиент |
| `live_events` | События в сессии (действия ползунков, выборы, переходы) |
| `market_snapshots` | Кэшированные котировки и фундаментальные данные |
| `historical_series` | Исторические OHLC-ряды для «Машины времени» |
| `audit_log` | Лог действий администратора |
| `notes` | Личные заметки клиента по модулю |

### RLS-политики

- **Клиент**: читает/пишет только свои строки в `progress`, `results`, `notes`
- **Клиент**: читает `topics` и `modules` только при наличии записи в `entitlements` с `expires_at IS NULL OR expires_at > now()`
- **Admin**: полный доступ ко всем таблицам
- **Анонимные**: нет доступа ни к чему

## Слои безопасности

```
┌─────────────────────────────────┐
│  1. Supabase Auth               │  Magic link / OTP, self-signup OFF
│  2. Next.js Middleware           │  Проверка JWT + entitlements, redirect
│  3. Server Components / RSC     │  Повторная проверка прав, никакого контента без auth
│  4. API Route Handlers          │  Zod-валидация + auth check + rate limit
│  5. Supabase RLS                │  Финальный барьер на уровне БД
│  6. CSP / Security Headers      │  X-Frame-Options, Referrer-Policy, noindex
└─────────────────────────────────┘
```

## Контентная система

```
content/
├── topic-1/
│   ├── topic.json                 # { slug, title, order, description }
│   ├── module-01/
│   │   ├── module.json            # Метаданные модуля
│   │   ├── blocks.tsx             # React-компоненты блоков (теория, интерактив, квиз)
│   │   └── quiz.json              # Вопросы мини-проверки
│   ├── module-02/
│   │   └── ...
│   └── module-09/
│       └── ...
└── topic-2/                       # Добавляется без изменения ядра
    └── ...
```

### Реестр виджетов

```typescript
// src/lib/widget-registry.ts
interface WidgetRegistration {
  component: React.LazyExoticComponent<React.ComponentType<WidgetProps>>;
  resultSchema: ZodSchema;
  displayName: string;
}

const widgetRegistry: Record<string, WidgetRegistration> = {
  'order-book-3d': { ... },
  'stock-categorizer': { ... },
  'compare-stocks': { ... },
  'volatility-decay-sim': { ... },
  // ...
};
```

### Единый интерфейс виджета

```typescript
interface WidgetProps {
  moduleId: string;
  widgetKey: string;
  initialState?: Record<string, unknown>;
  onResult: (payload: unknown) => void;
  live?: {
    enabled: boolean;
    emit: (event: LiveEvent) => void;
    role: 'host' | 'client';
  };
}
```

## Живые сессии (Realtime)

```
                    Supabase Realtime
                    Channel: session:{id}
                         ┌───┐
   Консультант ──────────┤   ├──────────── Клиент
   (host)                └───┘            (client)
   
   Отправляет:                            Отправляет:
   - navigate(module, block)              - widget_event(key, payload)
   - lock_navigation(bool)               - quiz_answer(...)  
   - pointer(elementId)                   - slider_change(...)
   - show_result(resultId)
   
   Получает:                              Получает:
   - все события клиента                  - навигацию от хоста
   - статус подключения                   - блокировку/указку
```

Throttle клиентских событий: ≤ 10 evt/s (ползунки через `requestAnimationFrame` + debounce).

## Котировки

```
              Twelve Data / FMP API
                     ↓
            Route Handler (server)
                     ↓
            market_snapshots (Postgres)
                     ↓
            Server Component / API
                     ↓
              Клиентский UI
```

- Обновление: cron (Vercel Cron) в рыночные часы + кнопка «Обновить»
- Абстракция `MarketDataProvider` для замены API
- Fallback: последний снимок с пометкой даты
- API-ключи только на сервере, никогда в клиентском коде

## 3D — стратегия производительности

1. Все 3D-компоненты — `next/dynamic({ ssr: false })` с `Suspense` + 2D-fallback
2. `dpr` ≤ 2, `frameloop="demand"` где возможно
3. Останавливать рендер вне viewport (`IntersectionObserver`)
4. `prefers-reduced-motion` → автоматический fallback на 2D
5. Нет WebGL → 2D-fallback с информативным сообщением
6. LOD: упрощённые геометрии на мобильных

## Точки расширения

| Расширение | Как заложено |
|-----------|-------------|
| Тема 2 (опционы) | `content/topic-2/`, `entitlements.topic_id = 'topic_2'` |
| Финансовая игра | `app/(app)/games/`, интерфейс `GameEmbed`, отдельная realtime-комната |
| Редактор контента | JSON-структура модулей готова к CMS |
| Платежи | Entitlements абстрагированы от способа оплаты |
| Новый API котировок | Интерфейс `MarketDataProvider` |

## Переменные окружения

```
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# Market Data API
MARKET_DATA_API_KEY=
MARKET_DATA_PROVIDER=twelve_data

# App
NEXT_PUBLIC_APP_URL=
ADMIN_EMAIL=

# Rate Limiting
RATE_LIMIT_OTP_PER_HOUR=5

# Cron secret (Vercel Cron)
CRON_SECRET=
```
