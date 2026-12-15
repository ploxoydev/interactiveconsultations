# ALPHA INVEST — Existing Features Inventory

Classification Legend:
- **Fully Implemented:** Complete workflow with real logic and persistence/interactivity.
- **Partially Implemented:** Working UI or core logic, missing persistence, multi-user sync, or edge cases.
- **UI Only:** Present in UI without backend persistence or complete actions.
- **Mock / Demo Functionality:** Hardcoded/in-memory dev-only implementation.
- **Broken / Incomplete:** Referenced or partially wired with dead links/missing handlers.
- **Not Implemented:** Absent from codebase.

---

## 1. Core Infrastructure, Auth & Security

| Feature | Status | Location & Details |
|---|---|---|
| Production Supabase Auth & Middleware | **Partially Implemented** | `src/middleware.ts`, `src/lib/auth.ts`, `src/app/(auth)/login/page.tsx` — RLS schema & middleware ready, currently bypassed by `DEV_MOCK_AUTH=true`. Verify OTP route referenced in docs is absent. |
| Dev Role Switching & Mock Auth | **Mock / Demo Functionality** | `src/lib/dev-mock.ts`, `src/lib/auth.ts` — `middleware.ts` reads `dev-role` cookie, but `getUser()` in `src/lib/auth.ts` hardcodes `MOCK_ADMIN`. |
| Entitlements Access Guard | **Partially Implemented** | Middleware + `hasEntitlement()` check `topic_1`, `topic_2`, `bundle`. Works in Supabase mode; hardcoded for `mock-client-001` in mock mode. |
| Audit Logging (`audit_log`) | **Partially Implemented** | `src/lib/audit.ts`, `/admin/audit`, `/api/admin/clients` — writes to Supabase; admin dashboard shows hardcoded audit rows in `IS_DEV_MOCK`. |
| Cron Market Refresh | **Broken / Incomplete** | Referenced in `vercel.json` (`/api/cron/market-refresh`), route file does not exist. |

---

## 2. Consulting CRM & Admin Workspace

| Feature | Status | Location & Details |
|---|---|---|
| Consultant Dashboard (`/admin`) | **Partially Implemented** | Displays client count, active sessions, recent audit entries. Lacks upcoming consultations, pending assignments, recent submissions, and portfolio/market overview. |
| Client Management (`/admin/clients`) | **Partially Implemented** | Lists clients, grants/revokes `topic_1`/`topic_2`/`bundle` access. Client creation calls Supabase admin directly (fails in `DEV_MOCK_AUTH` without keys). |
| Client Workspace (`/admin/clients/[id]`) | **Partially Implemented** | Shows profile, entitlements, and module progress. **Admin Notes** box explicitly shows placeholder `"Редактирование заметок — в следующей фазе разработки"`. No assignments, submissions, client portfolio, or feedback tabs. |
| Materials & Library (`src/content/`) | **Partially Implemented** | Structured rich modules (9 modules in Topic 1, 7 in Topic 2) rendered via `BlockStepper`. Missing file/PDF/spreadsheet assignment manager for custom client materials. |
| Assignments & Submissions | **Not Implemented** | No schema, API, or UI for creating assignments, submitting analysis/files, or consultant review/feedback. |
| Consultant Notes (Private vs Shared) | **UI Only / Schema Only** | `admin_notes` and `notes` tables exist in `scripts/schema.sql`, `NotesPanel` exists on client side, no API endpoints or admin editing implemented. |
| Competency Map | **Not Implemented** | Only linear module completion progress (`done` / `in_progress` / `not_started`). |

---

## 3. Shared Consultation Workspace & Collaboration

| Feature | Status | Location & Details |
|---|---|---|
| Session Creation & Termination (`/admin/sessions`) | **Mock / Demo Functionality** | Creates sessions in `globalThis` RAM (`session-store.ts`), generates invite link, supports clean termination (`DELETE`). Not saved in Postgres. |
| Real-Time Sync Stream (SSE) | **Partially Implemented** | `/api/sessions/[id]/stream` + `/api/sessions/[id]/events` + `useSession` hook + `ClientSessionSync` — syncs navigation, lock state, quiz answers, reflections, and widget state snapshots. In-memory only (lost on restart). |
| Presenter Mode (Navigation Follow & Lock) | **Partially Implemented** | Host pushes module/block navigation, can lock/unlock client navigation, and toggle `autoFollow` to track client position. |
| Collaborative Mode (Simultaneous Editing) | **Not Implemented** | No collaborative notes, shared whiteboard, or concurrent workspace editing mode toggle (`Presenter` / `Collaborative` / `Independent`). |
| Independent Mode | **Partially Implemented** | Clients can browse freely when unlocked while host observes via `HostPanel` client mirror; not modeled as an explicit session mode with assignment tracking. |
| Collaborative Whiteboard | **Not Implemented** | No Excalidraw or shared canvas component. |

---

## 4. Market Research, Screener & Portfolio Tools

| Feature | Status | Location & Details |
|---|---|---|
| Market Data API (`/api/market`) | **Partially Implemented** | Locally wired to `HybridLiveMarketProvider` (Yahoo Finance + fallback mock); requires data provenance timestamps, delay labels, and Yahoo commercial usage safeguards. |
| Fundamental Stock Screener (`/app/screener`) | **Partially Implemented** | Interactive table, sector horizontal slider, head-to-head comparison, custom ticker lookup, and 10-K Report Reader tab. Locally upgraded to auto-fetch live Yahoo data; currently lacks custom multi-criteria filter builder and data-source provenance badges. |
| Portfolio Builder (`/app/portfolio`) | **Partially Implemented** | Interactive asset weights (US Equities, Broad ETF, Dividends, US Bonds, Gold, Cash, Kazakhstan KASE 22% bonds), presets, custom ticker input, 1–10 year simulation, and financial breakdown. Missing live correlation/Sharpe from real historical prices, persistent saved portfolio versions, and shared session sync. |
| Admin Market Manager (`/admin/market`) | **Partially Implemented** | Fetches quotes and fundamentals via `/api/market`; manual refresh button works. |
| Market Replay Engine | **Not Implemented** | Static `TimeMachine` crisis simulator exists (`time-machine` widget), but there is no bar-by-bar candle-hiding Market Replay engine with virtual entries/exits. |
| Company Research Simulator (DCF/Valuation) | **Partially Implemented** | Report Reader tab in `/app/screener` parses 3 statements (Income, Balance, Cash Flow). Missing DCF calculator, sensitivity table, Bull/Base/Bear thesis builder, and SEC EDGAR API link. |

---

## 5. Options, Risk Analytics & Interactive Practice

| Feature | Status | Location & Details |
|---|---|---|
| Options Chain & Greeks Explorers | **Partially Implemented** | `option-chain` (Webull-inspired NVDA/QQQ/SPY chain + High Gamma toggle), `payoff-diagram`, `greeks-explorer`, `theta-decay-hourly` (with ADD/VOLD sliders). Missing full Black-Scholes calculation module with unit tests (`Delta, Gamma, Theta, Vega, Rho`), multi-leg strategy builder (Spreads, Iron Condor, Butterfly, Calendar), and Yahoo live options chain integration. |
| Technical & Setup Trainers | **Fully Implemented (Demo Data)** | `level-builder-trainer` (1H Open + color-change + body-breakout rules), `options-setup-trainer` (4 real QQQ/TSLA setup charts + Slide 11 PnL cards), `tradingview-chart` embed. |
| Trading & Mistake Journal | **Not Implemented** | No journal persistence, trade log, win rate, or mistake analytics. |
| Risk Challenge / Earnings Detective / Investment Decision Simulator | **Not Implemented** | No dedicated scenario submission workflows beyond inline block quizzes & `fraud-detector`. |
| Pure Financial Calculation Core (`src/lib/calculations/`) | **Fully Implemented** | Tested calculation helpers for `dca`, `drawdown`, `metrics`, `portfolio`, `volatility-decay` (73 Vitest unit tests passing). |
