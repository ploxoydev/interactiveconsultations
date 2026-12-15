# ALPHA INVEST — Design Review

> **Scope:** Evaluation of existing dark financial UI (`src/styles/globals.css`, layouts, typography, interactive widgets, responsive behavior) — **preserving the recognizable Alpha Invest identity** while documenting usability issues and incremental refinements.

---

## 1. What Works Well (Preserve)

1. **Color Palette & Atmospheric Restraint:**
   - Deep obsidian canvas (`#020617` / `bg-slate-950`) paired with layered elevated panels (`#0f172a` / `bg-slate-900`) and crisp hairline borders (`border-slate-800`) feels unmistakably private-wealth / institutional-research rather than a noisy retail trading app.
   - Emerald brand accents (`#10b981` / `#34d399`) combined with muted rose (`#f43f5e`) for negative delta/risk create immediate visual hierarchy.
2. **Numeric Discipline:**
   - Consistent `.tabular-nums` + `JetBrains Mono` across prices, percentages, P/E, PEG, option strikes, and timestamps makes dense tables scannable without layout jitter.
3. **Interactive Pedagogical Focus:**
   - `BlockStepper` progress dots + left vertical module roadmap (`ClientProgressSidebar`) cleanly focus attention on one analytical concept at a time.
   - Domain-authentic UI motifs (Webull-style Option Chain ITM zones, candlestick SVG level builders, Bond Seesaw, Market Context ADD/VOLD gauges) elevate comprehension over plain slides.

---

## 2. Components to Preserve Unchanged in Identity

- `Header` (`src/components/layout/header.tsx`): Clean minimal sticky navigation (`АЛЬФА`, `Курсы`, `Скринер и Отчёты`, `Мой портфель`, `Сессии`, avatar/logout). Extend carefully with new top-level CRM/Research entries without overcrowding.
- `ClientProgressSidebar` & `ModuleRoadmap`: Vertical connected timeline with emerald glow for active/completed states.
- Card system (`bg-slate-900/60`, `rounded-2xl`, `border-slate-800`) used consistently across Dashboard, Screener, Portfolio, and Admin.
- Quiz & interactive answer feedback pattern with tailored SVG visual diagrams below submitted answers.

---

## 3. Usability Issues & Design Inconsistencies Found

### Issue 1 — Base Typography Scale Too Small at 100% Browser Zoom (User-Reported)
- **Observation:** Comparing 100% browser zoom vs 125% zoom on desktop (`osnovy-investirovaniya/sravni-aktivy`, `BlockStepper`, sidebars, screener), the UI at 100% appears noticeably undersized.
- **Root Cause:**
  1. `html` in `src/styles/globals.css` uses the default `16px` root font-size, while `BlockStepper` theory prose, comparison cards, quiz options, and table cells predominantly use `text-xs` (`12px`) and `text-[11px]`/`text-[10px]` micro-labels.
  2. At 125% browser zoom, a `16px` root effectively scales to `20px` (`12px` -> `15px`, `14px` -> `17.5px`), matching modern editorial reading ergonomics!
- **Incremental Fix (Zero Redesign):** Bump base typography comfortably toward the 125% feel:
  - Set `html { font-size: 18px; }` on `md:`/`lg:` viewports (or `clamp(15px, 0.35vw + 14.5px, 18.5px)` / `112.5%–118%` scale, plus raising primary reading prose in `BlockStepper` from `text-xs sm:text-sm` to `text-sm sm:text-base` and ensuring interactive containers use `max-w-7xl` / `max-w-screen-2xl` comfortably so cards breathe). Because Tailwind v4 spacing and typography scale in `rem`, scaling root `font-size` cleanly lifts the entire platform proportionally just like browser zoom! *(Note: SVG `viewBox` coordinates and TradingView iframe heights remain crisp.)*

### Issue 2 — Screener Sector Filter Overflow (Fixed Locally, Needs Verification)
- On `/app/screener`, sector filter pills originally had `shrink-0` inside a single `lg:flex-row`, overflowing past the right border of the container. Fixed locally by isolating sectors onto a scrollable horizontal slider row with Left/Right chevron controls.

### Issue 3 — Topic 1 vs Topic 2 Layout Divergence
- Topic 1 theory blocks use raw HTML grids (`.grid-cols-3` for 11 SPDR ETFs, 2-col comparisons) while Topic 2 uses Markdown rendered into a `7/12 + 5/12` grid with `TheoryVisualSidebar`.
- **Recommendation:** Ensure shared spacing, alert styling, and data-provenance badges look cohesive across both tracks, and avoid positioning badges that make Alpha Invest look like a consumer course ("курс / уроки") when transitioning to **Private Investment Consulting & Research** terminology (`Консультация`, `Исследование`, `Аналитика`, `Практикум`).

### Issue 4 — Data Provenance & Freshness Visibility
- Market tables (`/app/screener`, `/admin/market`, `CompareStocksWidget`) must clearly display whether numbers are **Live / Delayed / Demo**, **Provider (`Yahoo Finance` vs `Curated Demo`)**, **Currency**, and **Last Retrieved Age**. Never allow stale fallback values to look identical to live quotes.

### Issue 5 — Responsive Behavior on Tablet / Mobile for Dense Financial Tables & Split Panes
- Option Chain (13 columns) and Screener (11 columns) currently rely purely on `overflow-x-auto`. Adding sticky first columns (`Strike` / `Symbol`) or compact card toggles on `<768px` will keep mobile consulting sessions usable.

### Issue 6 — Workspace Shell vs Isolated Pages
- Currently, Live Consultation (`HostPanel` on `/admin/sessions/[id]`), Research Screener (`/app/screener`), Portfolio Builder (`/app/portfolio`), and Course Modules (`/app/[topic]/[module]`) feel like separate pages rather than tabs/panels inside a unified **Consultant–Client Shared Workspace**.

---

## 4. Incremental Improvement Priorities

1. **Typography Lift (~125% readability target):** Increase comfortable reading scale (`html` root font-size + readable prose sizes) cleanly without breaking layouts or overlapping headers.
2. **Terminology Refinement:** Gradually align navigation & headers toward *"Private Investment Consulting & Research"* (`Материалы`, `Рабочее пространство`, `Кейсы`, `Практикум`) while preserving existing URLs (`routes` stay backwards-compatible).
3. **Unified Consultation Workspace Layout:** Introduce a split/tabbed Shared Workspace view connecting Notes, Whiteboard, Charts/Research, Portfolios, and Assignments without removing existing standalone routes.
4. **Provenance & Calculation Transparency UI:** Standardized status pill (`● Delayed / Live Yahoo Finance · возраст данных` vs `⚠ Demo Data`) + model disclaimer badges (e.g. *Black-Scholes European approximation*).
