# BiteSpeed Onboarding Control Tower

A centralized customer onboarding operating system MVP built with **React, TypeScript, Vite, Tailwind CSS, Recharts, and Supabase PostgreSQL** (with automatic Local Persistence Mode when Supabase credentials are not configured).

## Modules Included
1. **Executive Dashboard (`Overview`)**: Live KPI cards (showing `N/A` when underlying data is unavailable), Recharts visualizations, multi-dimensional filters, recent activity feed, and evidence-backed management summary.
2. **Customer Onboarding Tracker (`Customers`)**: Search, filter, inline status updates, add/edit/archive customers, CSV export, and detailed Customer Profile modal with transparent rule-based risk evaluation and communication history.
3. **Milestone Management & Gantt Chart (`Milestones & Gantt`)**: Interactive Gantt chart with Daily/Weekly/Monthly zoom, milestone table view, and live status/date updates.
4. **Blocker & Escalation Tracker (`Blockers & Escalations`)**: Categorized blockers, internal/customer/external dependency tracking, overdue flags, and escalation/resolution workflows.
5. **30-Day Implementation Roadmap (`30-Day Roadmap`)**: Interactive 4-phase proposed operating plan with Gantt and list views.
6. **Analytics & Management Insights (`Analytics & Insights`)**: Stage progression, blocker breakdowns, and structured insights distinguishing verified facts from proposed recommendations.
7. **Customer View Preview (`Customer View Preview`)**: Read-only preview of what a selected customer sees (excluding internal notes and other customers).
8. **Data Import & Settings (`Data Import & Settings`)**: CSV importer with column mapping, duplicate detection, source provenance tracking, and an isolated Demo Dataset toggle.

## Local Setup

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Optional: Supabase PostgreSQL Setup
1. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
2. Run the SQL migration in `supabase/migrations/001_initial_schema.sql` against your Supabase project.

## Scripts
- `npm run dev` — Start development server
- `npm run build` — TypeScript check + production build
- `npm run lint` — Run ESLint
- `npm run test` — Run Vitest unit tests
