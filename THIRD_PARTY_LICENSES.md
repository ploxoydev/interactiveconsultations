# ALPHA INVEST — Third-Party Licenses & External Services

> **Compliance Policy:** Only integrate libraries with verified permissive licenses (`MIT`, `Apache-2.0`, `BSD`, `ISC`). **Never** copy code from copyleft (`AGPL-3.0`, `GPL-3.0`) repositories such as Wealthfolio into Alpha Invest. Never bypass third-party rate limits or data redistribution agreements.

---

## 1. Currently Installed Dependencies (`package.json`)

| Package | Version | License | Role in Alpha Invest | Notes |
|---|---|---|---|---|
| `next`, `react`, `react-dom` | `^15.1.0` / `^19.0.0` | MIT | Core web framework & React UI | Active. |
| `@supabase/supabase-js`, `@supabase/ssr` | `^2.47.0` / `^0.5.0` | MIT | PostgreSQL client, Auth, RLS, Realtime | Active in production config. |
| `lightweight-charts` | `^4.2.0` | **Apache-2.0** | Financial candlesticks, replay, technical charts | Copyright TradingView, Inc. Preserve LICENSE/NOTICE and mark any custom wrappers if modified. |
| `recharts` | `^2.13.0` | MIT | Portfolio charts, payoffs, projections | Active across widgets & portfolio builder. |
| `framer-motion`, `gsap` | `^11.12.0` / `^3.12.0` | MIT / Standard GSAP | UI transitions | Watch GSAP Club/commercial licensing if distributing SaaS with paid-plugin features; core free GSAP is permissive/no-charge standard license (prefer `framer-motion` / CSS MIT where possible). |
| `three`, `@react-three/fiber`, `@react-three/drei` | `^0.172.0` / `^9.0.0` | MIT | Optional 3D scenes | Currently mostly dormant (`has3D: false`). |
| `@radix-ui/*`, `lucide-react`, `zod`, `clsx`, `tailwind-merge`, `class-variance-authority` | Latest | MIT / ISC | UI primitives, icons, validation | Active. |
| `@dnd-kit/*` | `^6.1.0` / `^8.0.0` | MIT | Drag-and-drop utilities | Installed. |
| `vitest`, `@playwright/test`, `tailwindcss` | Latest | MIT / Apache-2.0 | Testing & styling | Active. |

---

## 2. Candidate Libraries Evaluated for Integration

| Candidate | Repository / URL | Verified License | Intended Use | Commercial Considerations |
|---|---|---|---|---|
| **TradingView Lightweight Charts** | `https://github.com/tradingview/lightweight-charts` | **Apache-2.0** | Market Lab, Market Replay, Chart Annotations | Already installed (`^4.2.0`). Permissive commercial use; must include attribution/notice (`NOTICE` file) and not imply TradingView endorsement. Note: proprietary TradingView.com Bar Replay UI is **not** part of Lightweight Charts — replay must be implemented internally. |
| **Excalidraw** (`@excalidraw/excalidraw`) | `https://github.com/excalidraw/excalidraw` | **MIT** | Collaborative Consultation Whiteboard | Permissive commercial use; retain MIT copyright notice. Embed canvas dynamically (`ssr: false`). |
| **Yjs** | `https://github.com/yjs/yjs` | **MIT** | CRDT concurrent shared notes / whiteboard sync | Permissive commercial use. Ideal paired with Supabase Realtime Broadcast channel so no dedicated WebSocket server is required initially. |
| **Hocuspocus** | `https://github.com/ueberdosis/hocuspocus` | **MIT** | Dedicated Yjs WebSocket backend | Deferred — adds extra Node server infrastructure; only introduce if Supabase Realtime broadcast limits are exceeded. |

---

## 3. Reference Repositories Checked (Do Not Copy Wholesale)

| Repository | URL | Verified License | Attribution / Risk Assessment |
|---|---|---|---|
| **Wealthfolio** | `https://github.com/wealthfolio/wealthfolio` | **AGPL-3.0** *(strong copyleft!)* | **DO NOT COPY CODE.** AGPL-3.0 requires releasing full server source code to all network users. Reference only high-level UX concepts (portfolio allocation layout); implement all code independently. |
| **Portfolio Dashboard** | `https://github.com/Kostee/portfolio-dashboard` | Verify repo license before use | UI inspiration only. |
| **OpenPortfolio** | `https://github.com/seonglae/openportfolio` | Verify repo license before use | UI inspiration only. |
| **Finance Frontend** | `https://github.com/CodingPA/finance-frontend` | Verify repo license before use | UI inspiration only. |
| **OpenCharts** | `https://github.com/dylanpersonguy/OpenCharts` | Verify repo license before use | UI inspiration only; prefer `lightweight-charts` (`Apache-2.0`). |
| **Crible** | `https://github.com/maxgfr/crible` | Verify repo license before use | UI inspiration only. |

---

## 4. External Data Sources & Commercial Usage Constraints

### A. Yahoo Finance (`https://finance.yahoo.com/`)
- **Status in Repo:** Implemented in `src/lib/market/yahoo-provider.ts` & `hybrid-provider.ts` for R&D/prototyping.
- **Terms & Limitations (Verified):**
  - Yahoo Finance offers **no official public market data API** for equities/options.
  - Yahoo Finance TOS explicitly prohibits automated scraping/extraction (`robots, spiders, scrapers`) and prohibits **commercial use or redistribution** of exchange market data without express written license.
  - Exchange feeds (NYSE, NASDAQ, OPRA) carry commercial redistribution fees.
- **Required Governance for Alpha Invest:**
  - Acceptable strictly for **local developer testing / personal internal research prototype**.
  - Before exposing live market feeds to paying multi-client SaaS users in production, switch `MarketDataProvider` to a properly licensed commercial market data API (e.g., **Financial Modeling Prep Commercial Plan**, **Polygon.io / Massive**, **Tiingo Commercial**, or **Twelve Data Commercial**) with explicit redistribution rights.

### B. SEC EDGAR API (`https://www.sec.gov/search-filings/edgar-application-programming-interfaces`)
- **Terms & Limitations:** Public US government filings (10-K, 10-Q, 8-K, XBRL facts), free to query without API key, subject to fair-access rules:
  - Must send a descriptive custom `User-Agent` header (`Sample Company Name AdminContact@<sample company domain>.com`).
  - Strict rate limit: **max 10 requests/second**; cache responses locally in Postgres/memory.

### C. TradingView Embed Widget (`https://s3.tradingview.com`)
- Embedded in `src/components/widgets/tradingview-chart/index.tsx`. Subject to TradingView Widget Terms (free display embed with TradingView attribution preserved; cannot strip branding or resell raw widget feed).

### D. Supabase Free Tier Infrastructure Limits (Verified)
- **Database:** 500 MB per project.
- **Bandwidth (Egress):** 5 GB uncached + 5 GB cached per month.
- **File Storage:** 1 GB (50 MB max per file).
- **Realtime:** 200 peak concurrent connections, 2M messages/month, 256 KB broadcast limit.
- **Inactivity Rule:** Free projects **pause automatically after 7 days of inactivity** (data preserved; requires manual resume or regular low-volume ping/cron, or upgrade to Pro `$25/mo` when serving active paying clients).
