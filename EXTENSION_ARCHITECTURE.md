# ALPHA INVEST — Extension Architecture

> **Guiding Rule:** Extend the existing Next.js 15 + TypeScript + Tailwind + Supabase architecture organically. Reuse existing routes, components, RLS patterns, and `MarketDataProvider` interfaces. Do **not** rebuild or replace working layers.

---

## 1. High-Level Target Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                       NEXT.JS 15 APP ROUTER                             │
│                                                                         │
│  ┌──────────────────────┐   ┌──────────────────┐   ┌─────────────────┐  │
│  │ Consultant / Admin   │   │ Client Workspace │   │ Research Tools  │  │
│  │ /admin/*             │   │ /app/*           │   │ /app/screener   │  │
│  │ - CRM & Dashboard    │   │ - Workspace Hub  │   │ /app/portfolio  │  │
│  │ - Client Detail Hub  │   │ - Research Mats  │   │ Market Lab      │  │
│  │ - Live Host Console  │   │ - Assignments    │   │ Options Lab     │  │
│  └──────────┬───────────┘   └────────┬─────────┘   │ Market Replay   │  │
│             │                        │             └────────┬────────┘  │
│             └────────────┬───────────┘                      │           │
│                          ▼                                  │           │
│         ┌─────────────────────────────────────┐             │           │
│         │  SHARED COLLABORATIVE WORKSPACE     │             │           │
│         │  /workspace/[sessionId] + Live Sync │             │           │
│         │  Modes: Presenter | Collab | Indep. │             │           │
│         │  Panels: Materials, Charts, Notes,  │             │           │
│         │  Whiteboard, Portfolio, Assignments │             │           │
│         └────────────────┬────────────────────┘             │           │
└──────────────────────────┼──────────────────────────────────┼───────────┘
                           │                                  │
           ┌───────────────┴───────────────┐                  ▼
           ▼                               ▼      ┌───────────────────────┐
┌─────────────────────┐      ┌──────────────────┐ │ MARKET DATA ABSTRACTION│
│  SUPABASE POSTGRES  │      │ SUPABASE REALTIME│ │ MarketDataProvider    │
│  & AUTH & STORAGE   │      │ (Channels + Yjs  │ │ - YahooFinanceProvider│
│  - RLS Isolation    │      │  OR SSE Hybrid)  │ │ - FMPProvider         │
│  - Persistent State │      └──────────────────┘ │ - MockProvider (Tests)│
└─────────────────────┘                           └───────────────────────┘
```

---

## 2. Authentication, Permissions & Dev Mode Alignment

- **Preserve Supabase Auth + Middleware:** Keep JWT validation and `profiles` table as source of truth.
- **Unify `getUser()` & Role Resolution (`src/lib/auth.ts`):**
  - When `DEV_MOCK_AUTH=true`, inspect the `dev-role` cookie in `getUser()` (consistent with `src/middleware.ts`) AND provide safe dev-mode fallbacks in `/api/*` route handlers so both `admin` (`mock-admin-001`) and `client` (`mock-client-001`) workflows can be tested end-to-end without silent 401 failures, while keeping production mode strictly enforced via Supabase Auth + RLS.
- **Role Readiness (Future Team Members):**
  - Extend `UserRole` cleanly when needed: `'admin' | 'client' | 'analyst' | 'assistant'` via additive migration (`ALTER TABLE profiles DROP CONSTRAINT ... ADD CHECK ...`).

---

## 3. Shared Consultation Workspace & Realtime Sync Architecture

### Dual-Backend Session Store Strategy (Zero Infrastructure Bloat)
- **Current issue:** `session-store.ts` keeps `live_sessions` only in `globalThis` RAM.
- **Extension:** Introduce a persistent `SessionRepository` abstraction:
  1. **When Supabase is configured (`!IS_DEV_MOCK` or DB connected):** Persist `live_sessions` (`status`, `mode`, `current_module_id`, `current_block_id`, `state` JSONB) and `live_events` directly in PostgreSQL, and fan out realtime updates over **Supabase Realtime Broadcast + Presence** (`channel: session:${id}`) with automatic SSE/polling fallback.
  2. **When `DEV_MOCK_AUTH=true` (local dev without Supabase writes):** Keep in-memory store backed optionally by local JSON snapshot or `globalThis` AND implement identical state semantics, reconnection, and permissions!

### Explicit Collaboration Modes & State Separation
Extend `LiveSession.state` with a typed `WorkspaceState`:
- `mode`: `'presenter' | 'collaborative' | 'independent'`
- `sharedState` (synchronized between authorized host & client):
  - `activeView`: `'materials' | 'charts' | 'portfolio' | 'options' | 'whiteboard' | 'assignments'`
  - `navigation`: `{ topicSlug, moduleSlug, blockId }`
  - `chartState`: `{ symbol, timeframe, annotations }`
  - `portfolioScenario`: `{ name, assets }`
  - `sharedNotes`: markdown/Yjs doc state
  - `whiteboardSnapshot`: Excalidraw scene elements (or structured vector shapes saved to DB)
- `personalState` (never synced to other participant):
  - UI drawer collapsed/expanded, sidebar filters, personal `notes`, private `admin_notes` (strictly RLS-protected to `admin_id = auth.uid()`).

### Concurrent Editing & Whiteboard
- Evaluate **Yjs (`MIT`)** over Supabase Realtime Broadcast provider (no separate Hocuspocus server needed on Supabase Free Tier!) for shared notes/whiteboard CRDT conflict resolution.
- Use **Excalidraw (`MIT`)** (`@excalidraw/excalidraw`) dynamically imported (`ssr: false`) for the shared Consultation Whiteboard, serializing `elements` + `appState` into `whiteboard_documents` (JSONB) cleanly scoped to `session_id` / `client_id`.

---

## 4. Additive Database Extensions (PostgreSQL / Supabase)

All new tables use additive migrations (`supabase/migrations/00X_*.sql`), preserving existing 13 tables:

| New / Extended Entity | Purpose | RLS Rule |
|---|---|---|
| `live_sessions` (additive cols) | Add `mode TEXT DEFAULT 'presenter'`, `workspace_state JSONB DEFAULT '{}'` | `host_id = auth.uid() OR client_id = auth.uid() OR is_admin()` |
| `materials` | Library items (PDF, presentations, spreadsheets, links, video refs, cases) + `client_material_access` | Clients see assigned materials (`client_id = auth.uid()` or public/topic-entitled) |
| `assignments` & `submissions` | Consultant tasks, deliverables, client analysis/file uploads, review status, feedback | Client sees/submits own `assignments`; only consultant updates `status` & `feedback` |
| `whiteboard_documents` | Persistent shared whiteboard JSON per session/client | Session host, assigned client, or admin |
| `client_portfolios` | Saved portfolio scenarios & versions (`name`, `allocations`, `notes`, `is_shared`) | Own `client_id = auth.uid()` or consultant/admin |
| `trading_journal_entries` | Stock/options trade log (direction, setup, entry/exit, risk, mistakes, lessons) | Strictly `user_id = auth.uid()` (plus read access for assigned consultant if shared) |
| `client_competencies` | Competency map ratings & consultant feedback across 9 domains | Read own / Admin write |
| `replay_sessions` | Saved Market Replay practice runs (symbol, range, virtual trades, realized P&L) | Strictly `user_id = auth.uid()` / Admin read |

---

## 5. Financial Calculation & Quantitative Core (`src/lib/`)

1. **Options Pricing & Greeks Engine (`src/lib/options/black-scholes.ts`):**
   - Pure, documented, deterministic TypeScript Black-Scholes model calculating theoretical price, `Delta`, `Gamma`, `Theta` (daily), `Vega` (per 1% IV), `Rho`, `intrinsicValue`, `extrinsicValue`, `breakeven`.
   - Explicitly tags output with `model: 'black-scholes-european'`, optional dividend yield `q`, and clear UI disclosure regarding American-style early exercise limitations.
   - Multi-leg strategy payoff & Greeks aggregator (`Covered Call`, `Cash-Secured Put`, `Bull/Bear Spreads`, `Iron Condor`, `Butterfly`, `Calendar/Diagonal`).
2. **Market Data Provenance Contract (`MarketDataResponse`):**
   - Standardizes every response from `/api/market` and `/api/market/history` with:
     - `provider`, `dataStatus` (`'live' | 'delayed' | 'historical' | 'demo' | 'simulated'`), `sourceTimestamp`, `retrievedAt`, `currency`, `cacheAgeSeconds`, `isStaleFallback`.
3. **Charting Engine (`TradingView Lightweight Charts` `Apache-2.0`):**
   - Keep external TradingView widget where live browser market exploration is desired, and use installed `lightweight-charts` (`^4.2.0`) for **Market Replay** (progressive bar reveal without peeking at future bars!), **Interactive Level Builder**, and **Chart Annotations** persisted in shared workspace state.

---

## 6. Deferred Boundaries (Phase 6+)

- **AI Research Assistant:** Deferred explicitly due to zero paid AI API budget. Only design clean TypeScript adapter types (`ResearchSummaryProvider`) without building fake/hardcoded AI chat interfaces.
- **Brokerage Order Execution:** Explicitly prohibited (`NO BROKERAGE EXECUTION`). All trade actions in Replay, Options Playground, and Journal are strictly educational/simulated.
