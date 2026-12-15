# ALPHA INVEST — Project Audit

> **Audit Date:** 2026-12-15  
> **Target Product Positioning:** **ALPHA INVEST — Private Investment Consulting & Research**  
> **Codebase Status:** Active Next.js 15 App Router workspace (`alpha-invest@0.1.0`), no `.git` repository initialized in workspace root (file-level backup/checkpoints required before major changes).

---

## 1. Existing Architecture & Technology Stack

| Layer | Observed Implementation | Notes |
|---|---|---|
| **Framework** | Next.js `^15.1.0` (App Router, Turbopack dev) + React `^19.0.0` + TypeScript `^5.7.0` (`strict`) | Working in local dev (`npm run dev`). |
| **Styling & UI** | Tailwind CSS `^4.0.0` (`@tailwindcss/postcss`), custom `@theme` tokens in `src/styles/globals.css`, Radix UI primitives, `framer-motion`, `lucide-react` | Dark theme (`#020617` base, `#10b981` emerald accents, `Inter` + `JetBrains Mono` / `.tabular-nums`). |
| **Charting & 3D** | `lightweight-charts` `^4.2.0`, `recharts` `^2.13.0`, TradingView embed script (`tradingview-chart`), inline SVG, `three` / `@react-three/fiber` (installed in `package.json`, order-book 3D disabled in favor of 2D/SVG) | Mix of TradingView embed, custom SVGs, and Recharts. |
| **Database & Auth** | Supabase (`@supabase/supabase-js ^2.47.0`, `@supabase/ssr ^0.5.0`) + `scripts/schema.sql` (13 tables with RLS) | Currently running with `DEV_MOCK_AUTH=true` in `.env.local` (mock admin/client bypasses Supabase auth & DB in several routes). |
| **Realtime Sync** | Custom SSE + in-memory `globalThis` session store (`src/lib/realtime/session-store.ts`, `/api/sessions/[id]/stream`, `/api/sessions/[id]/events`, `useSession`) | Works across browser tabs in single-process dev server, **NOT persisted to Postgres** and **NOT multi-instance safe** (in-memory lost on server restart/cold start). |
| **Validation** | Zod (`^3.23.0`) in `src/lib/validators/schemas.ts` | Used in `/api/admin/clients`, `/api/modules/progress`, `/api/modules/results`. |
| **Testing** | Vitest (`^2.1.0`) — 5 test files (`73` unit tests passing in `src/lib/calculations/__tests__/`); Playwright (`^1.49.0`) smoke test in `e2e/smoke.spec.ts` | Calculation tests cover `dca`, `drawdown`, `metrics`, `portfolio`, `volatility-decay`. |
| **Deployment Config** | `next.config.mjs` (CSP, `X-Frame-Options: DENY`, Turbopack root), `vercel.json` (`/api/cron/market-refresh`) | Note: `vercel.json` references `/api/cron/market-refresh`, which does **not** currently exist in `src/app/api/`. |

---

## 2. Application Structure (Routes & Modules)

### Client & App Routes (`src/app/(app)/`)
- `/app` — Client Dashboard (accessible topics, progress summary).
- `/app/[topic]` — Topic module roadmap (`osnovy-investirovaniya` 9 modules; `optsionniy-treyding` 7 modules).
- `/app/[topic]/[module]` — Step-by-step interactive module viewer (`BlockStepper`, progress sidebar, notes panel, SSE session sync).
- `/app/screener` — Fundamental Stock Screener & 10-K Report Reader (just wired to `/api/market` live Yahoo provider, uncommitted local changes).
- `/app/portfolio` — Interactive Portfolio Builder with Kazakhstan bonds preset, custom tickers, and multi-year projection.

### Consultant / Admin Routes (`src/app/admin/`)
- `/admin` — Admin Overview (client count, active session count, audit log preview).
- `/admin/clients` & `/admin/clients/[id]` — Client listing, entitlement grant/revoke, module progress view, stubbed admin notes (`"в следующей фазе разработки"`).
- `/admin/sessions` & `/admin/sessions/[id]` — Live session manager + `HostPanel` real-time session controller & client mirror.
- `/admin/market` — Live market quotes/fundamentals inspector.
- `/admin/audit` — Audit log viewer.

### API Routes (`src/app/api/`)
- `/api/admin/clients` (`GET`, `POST`) — Real Supabase client creation (no dev mock fallback!).
- `/api/admin/entitlements` — Topic access management.
- `/api/modules/progress` (`GET`, `POST`) — Module completion persistence (Supabase only; fails unauthenticated in dev mock!).
- `/api/modules/results` (`GET`, `POST`) — Interactive widget submission persistence (Supabase only).
- `/api/market` (`GET`, `POST`) — Market quotes & fundamentals (updated locally to `HybridLiveMarketProvider` with 3-minute in-memory cache; previously returned mock data).
- `/api/sessions` (`GET`, `POST`), `/api/sessions/[id]` (`GET`, `PATCH`, `DELETE`), `/api/sessions/[id]/events` (`POST`), `/api/sessions/[id]/stream` (`GET`).

---

## 3. Database & Schema (`scripts/schema.sql`)

Defined tables (13 total, all with `ENABLE ROW LEVEL SECURITY`):
1. `profiles` (`id`, `email`, `full_name`, `role` `admin|client`, `active_session`, `created_at`, `last_seen_at`)
2. `topics` (`id`, `slug`, `title`, `description`, `order`, `published`)
3. `modules` (`id`, `topic_id`, `slug`, `title`, `order`, `summary`, `estimated_minutes`)
4. `entitlements` (`id`, `user_id`, `topic_id`, `granted_at`, `expires_at`, `granted_by`)
5. `module_progress` (`id`, `user_id`, `module_id`, `status`, `completed_at`, `last_block_id`)
6. `interactive_results` (`id`, `user_id`, `module_id`, `widget_key`, `payload`, `score`, `created_at`, `updated_at`)
7. `live_sessions` (`id`, `host_id`, `client_id`, `topic_id`, `status`, `current_module_id`, `current_block_id`, `state`, `started_at`, `ended_at`)
8. `live_events` (`id`, `session_id`, `actor`, `type`, `payload`, `created_at`)
9. `market_snapshots` (`id`, `symbol`, `as_of`, `price`, `change_pct`, `fundamentals`, `source`, `fetched_at`)
10. `historical_series` (`symbol`, `date`, `open`, `high`, `low`, `close`, `adj_close`)
11. `audit_log` (`id`, `actor_id`, `action`, `target_id`, `meta`, `created_at`)
12. `notes` (`id`, `user_id`, `module_id`, `text`, `updated_at`)
13. `admin_notes` (`id`, `admin_id`, `client_id`, `text`, `updated_at`)

**Critical Database Gaps Found:**
- `live_sessions` and `live_events` tables exist in SQL, **but are bypassed by `/api/sessions/*`**, which stores sessions exclusively in volatile `globalThis.__ALPHA_SESSIONS__`.
- `admin_notes` and `notes` tables exist in SQL, **but have no API routes or functional UI persistence yet**.
- No tables yet for `assignments`, `submissions`, `trading_journal_entries`, `whiteboard_documents`, `shared_portfolios`, `competencies` / `client_competency_progress`, or `materials`.
- Supabase Free Tier constraints verified: **500 MB DB**, **5 GB uncached + 5 GB cached egress**, **200 concurrent Realtime connections / 2M messages/mo**, **auto-pause after 7 days of inactivity**, no automatic backups on Free tier.

---

## 4. Authentication & Security Audit

- **Middleware (`src/middleware.ts`)** enforces Supabase session + `profiles.role === 'admin'` on `/admin/*` and `entitlements` check on `/app/<topicSlug>` in production mode.
- **Dev Bypass Active:** `.env.local` currently has `DEV_MOCK_AUTH=true`. In dev mock mode:
  - `getUser()` ALWAYS returns `MOCK_ADMIN` regardless of cookies (`src/lib/auth.ts` line 14 does not inspect `dev-role` cookie!).
  - `/api/sessions/*` routes have **zero auth checks** and no participant validation!
  - `src/app/api/admin/clients/route.ts` and `src/app/api/modules/*` do **not** handle dev mock mode, failing with `401` if no Supabase user cookie is present.
  - `next.config.mjs` CSP header allows `https://financialmodelingprep.com` in `connect-src`, though Yahoo Finance calls are server-side in `/api/market` (good practice — keeps third-party fetches off the client browser).
  - `tradingview-chart` loads external iframe/script from `https://s3.tradingview.com`.

---

## 5. Market Data & External Integrations

- **Yahoo Finance (`src/lib/market/yahoo-provider.ts` + `hybrid-provider.ts`):**
  - Technically accessible server-side (`getCrumbSession`, `v7/finance/quote`, `v8/finance/chart`, `v10/finance/quoteSummary`).
  - **Legal / Redistribution Risk (Verified):** Yahoo Finance does not offer an official public market data API; its TOS prohibits automated scraping and **commercial use / redistribution to paying clients**. Suitable only for local R&D, internal prototyping, and educational demos unless explicitly licensed or replaced by a compliant commercial vendor (e.g., FMP paid tier, Tiingo, Polygon/Massive) before commercial SaaS launch.
- **Missing API Routes Referenced in Config:**
  - `vercel.json` schedules `/api/cron/market-refresh` — route missing.
  - `docs/ARCHITECTURE.md` mentions `/api/auth/[...supabase]`, `/api/admin/market/refresh`, `/api/modules/results`, `(app)/games`, `(auth)/verify` — several are unimplemented or replaced by `/api/sessions` & `/api/market`.

---

## 6. Technical Limitations & Immediate Risks

1. **No Git Version Control Initialized:** Workspace has no `.git` directory; uncommitted modifications exist in `screener/page.tsx`, `block-stepper.tsx`, `market/*`, and `topic-1/module-2-blocks.ts`.
2. **Volatile Session State:** Live sessions disappear on server restart (`globalThis` Map) and won't sync across serverless instances on Vercel without Postgres persistence + Supabase Realtime.
3. **Typography Density:** Base browser zoom `100%` feels slightly cramped compared to `125%` (`html` uses browser default `16px` alongside heavy `text-xs` (`12px`) body paragraphs in `BlockStepper`, sidebars, and tables).
4. **Inconsistent Dev Mock Auth:** `getUser()` ignores `dev-role` cookie on server components (`Client`/`Admin` role separation isn't cleanly testable via cookie without fixing `getUser()`).
5. **No Collaboration Modes Beyond Presenter/Sync:** Current live session supports host navigation push, lock toggle, and client mirror telemetry (`client_block`, `client_quiz`, `client_widget`), but lacks explicit `Presenter` / `Collaborative` / `Independent` mode switching, shared editable notes, persistent session history in DB, or shared whiteboard.
