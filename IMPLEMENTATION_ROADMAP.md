# ALPHA INVEST — Implementation Roadmap

> **Execution Strategy:** Incremental, verified phases. Build one logical module at a time, preserve all working routes/tests, and verify TypeScript + Vitest + browser E2E after every step.

---

## Phase 0 — Project Audit & Baseline Protection (Current)
- [x] Full inspection of existing routes, widgets, calculations, DB schema, RLS, auth, realtime SSE, and design tokens.
- [x] Verify third-party licenses (`MIT`, `Apache-2.0`, `AGPL-3.0`), Yahoo Finance TOS/redistribution constraints, and Supabase Free Tier limits.
- [x] Document audit & target plan in:
  - `PROJECT_AUDIT.md`
  - `EXISTING_FEATURES.md`
  - `DESIGN_REVIEW.md`
  - `EXTENSION_ARCHITECTURE.md`
  - `IMPLEMENTATION_ROADMAP.md`
  - `THIRD_PARTY_LICENSES.md`
- **Baseline Cleanup (Immediate before Phase 1):** Verify and run checks on recent uncommitted fixes (`Screener` sector slider + Yahoo live sync, `18` bespoke quiz visuals, `11` SPDR ETFs) and apply the **125% typography scale polish** requested by the user.

---

## Phase 1 — Core Consulting & Collaboration (Highest Priority)
*Dependencies: Auth/role unification, additive SQL migration, persistent `SessionRepository`.*

1. **Auth, Role & Data Isolation Foundation**
   - Unify `DEV_MOCK_AUTH` cookie role switching in `src/lib/auth.ts` so `admin` and `client` flows test cleanly.
   - Ensure `/api/sessions/*` and all new CRM routes validate actor role & participant permissions server-side.
   - Add client-side toast/error handling and loading states consistently.
2. **Consultant Dashboard & CRM Extensions (`/admin`, `/admin/clients`, `/admin/clients/[id]`)**
   - Upgrade `/admin` dashboard with active clients, pending assignments/reviews, recent submissions, and real market snapshot status (distinguishing demo vs live).
   - Extend `/admin/clients/[id]` into a full **Client Workspace View**: Overview, Consultation Sessions, Entitlements, Materials, Assignments & Submissions, Shared Portfolio snapshot, Progress, and **persistent Consultant Private Notes** (`admin_notes` API + UI, strictly hidden from clients).
3. **Client Workspace Hub (`/app`, `/app/workspace`)**
   - Present Client Workspace sections clearly: Overview, Sessions, Materials, Assignments, Portfolio, Research/Screener, Options, Exercises, Progress.
4. **Shared Live Consultation Workspace (`/admin/sessions/[id]` + `/app/...` / `/workspace/[id]`)**
   - Persist sessions & events to Postgres (with Supabase Realtime channel + dev-mock fallback store).
   - Implement **3 Collaboration Modes** (`Presenter`, `Collaborative`, `Independent`) with explicit shared-state vs personal-state separation.
   - Add **Shared Consultation Notes** (persistent & synced live) and **Shared Portfolio Scenario** synchronization.
5. **Materials Library & Practical Assignments System**
   - Implement consultant-assigned Materials manager (PDF, presentations, links, spreadsheets, cases, interactive exercises).
   - Implement full **Assignments & Submissions** workflow (create assignment, deliverables, client written/file/tool submission, consultant review, feedback, revision request, completion).

---

## Phase 2 — Market Data Provenance, Market Lab & Company Research
*Dependencies: `MarketDataProvider` provenance contract, historical OHLCV endpoint.*

1. **Market Data Layer Hardening (`/api/market`, `/api/market/history`, `/api/cron/market-refresh`)**
   - Enforce `dataStatus` (`live` / `delayed` / `historical` / `demo`), `sourceTimestamp`, `retrievedAt`, `cacheAgeSeconds`, rate-limit backoff, and stale fallback banners.
   - Explicitly surface Yahoo Finance research-only notice & configurable refresh interval (default 60s).
   - Implement missing `/api/cron/market-refresh` handler matching `vercel.json`.
2. **Interactive Market Lab (`/app/market-lab`)**
   - Integrate `lightweight-charts` (`Apache-2.0`) multi-timeframe candlestick + volume chart with horizontal levels, trendlines, price zones, custom watchlists (`SPY`, `QQQ`, `NVDA`, `TSLA`, `META`, `MSFT`, `AAPL`, `MU`, etc.), and shared session chart sync.
3. **Guided Stock Screener & Company Research Simulator (`/app/screener`)**
   - Add custom multi-condition filters (Market Cap, Sector, P/E, PEG, Debt/EBITDA, Margin, FCF, Dividend Yield) showing only verified available data (distinguishing missing data from `0`).
   - Add Company Research Thesis Builder (Bull / Base / Bear cases, DCF valuation sandbox with sensitivity table, SEC EDGAR filing link helper).

---

## Phase 3 — Portfolio Analytics & Options Strategy Playground
*Dependencies: Black-Scholes tested engine (`src/lib/options/`), Market Data historical API.*

1. **Black-Scholes Greeks & Strategy Engine (`src/lib/options/black-scholes.ts`)**
   - Full tested Black-Scholes calculations (`Delta`, `Gamma`, `Theta`, `Vega`, `Rho`, intrinsic/extrinsic, breakeven) + unit tests against reference textbook values.
   - Explicit European-model disclaimer UI for US equity options.
2. **Options Strategy Playground (`/app/options`)**
   - Multi-leg strategy builder (`Long Call/Put`, `Covered Call`, `Cash-Secured Put`, `Bull/Bear Spreads`, `Iron Condor`, `Butterfly`, `Calendar/Diagonal`).
   - Interactive payoff diagram & before-expiration theoretical curve with sliders (Price, IV, DTE, Rate) + Yahoo options chain import where available.
3. **Portfolio Builder Extensions (`/app/portfolio`)**
   - Real historical backtest analytics using `Yahoo/Historical` series: CAGR, annualized volatility, Max Drawdown, Sharpe ratio, sector exposure, asset correlation, saved portfolio versions, and **shared consultant-client portfolio mode**.

---

## Phase 4 — Historical Market Replay, Trading Journal & Analytical Simulators
*Dependencies: `lightweight-charts`, `Market Lab` historical series, assignments integration.*

1. **Internal Market Replay (`/app/replay`)**
   - Select symbol, historical date, and timeframe; progressively reveal candles (Play / Pause / Speed / Step Forward) **without ever exposing future candles** in client payloads before reveal.
   - Virtual Long/Short entries, exits, simulated P&L tracking (clearly labeled simulated), and saved replay sessions.
2. **Trading Journal & Mistake Analytics (`/app/journal`)**
   - Log equity & option trades (contract details, setup, entry/exit reasoning, mistakes, lessons learned) with computed Win Rate, Profit Factor, R:R, and setup breakdown.
3. **Decision Simulator, Earnings Detective & Risk Challenge**
   - Structured analytical case exercises (earnings surprises/guidance, portfolio concentration/leverage stress tests, thesis invalidation) submittable to consultant for review.

---

## Phase 5 — Collaborative Whiteboard, Competency Map & Session History
*Dependencies: Excalidraw evaluation, Phase 1 Workspace.*

1. **Collaborative Whiteboard (`Excalidraw` MIT)**
   - Embed shared whiteboard canvas inside the Live Consultation Workspace synced via Yjs (`MIT`) over Supabase Realtime / persisted in `whiteboard_documents`.
2. **Competency Map & Session Restoration**
   - Build transparent 9-competency progress tracking (Consultant assessments + written history).
   - Full session restoration & historical playback of session events.

---

## Phase 6 & 7 — Future AI Boundaries & Multi-Tenant Scalability (Architectural Readiness)
- Maintain clean interface boundaries (`ResearchSummaryProvider`) with **no fake/paid AI implementations**.
- Ensure `profiles`, `audit_log`, `entitlements`, and `organizations`-ready foreign keys don't block multi-consultant scaling later without premature billing complexity.
