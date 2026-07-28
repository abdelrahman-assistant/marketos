# Phase 04 — Task Breakdown

---

## Task 4.1: Strategy Table Migration

- Run strategy table SQL from README.md
- Create `src/lib/actions/strategy.ts` with server actions:
  - `getStrategy(workspaceId)` — fetch strategy by workspace
  - `createStrategy(workspaceId, data)` — insert new strategy
  - `updateStrategy(id, updates)` — partial update (per-step)
  - `markComplete(id)` — set is_complete = true
- Verify RLS policies with test queries

## Task 4.2: Quick Start Form

- Single-step form on `/strategy/quick-start`
- Fields: brand name, industry, platform select
- On submit: create strategy, redirect to `/strategy` dashboard
- Loading/error states

## Task 4.3: Strategy Wizard

- 4-step wizard on `/strategy/wizard`
- Step progress bar (Step 1/4, Step 2/4, etc.)
- Step 1 — Brand Info: name, industry, description, website
- Step 2 — Goals & Audience: goal (dropdown: awareness/sales/engagement), target audience, pain points
- Step 3 — Brand Voice: tone (professional/casual/playful/humorous), values (multi-select), messaging style
- Step 4 — AI Review: calls AI to generate summary, shows three cards (brand summary, audience summary, voice guide)
- Navigation: Back/Next buttons, "Complete" on step 4
- Each step autosaves on Next/Back via `updateStrategy`

## Task 4.4: Strategy Dashboard

- `/strategy` page shows strategy status
- If no strategy: "Welcome! Let's build your marketing strategy." with Quick Start and Full Wizard CTAs
- If partial: "Continue where you left off" with step indicator
- If complete: summary cards showing brand, goals, audience, voice
- Edit button to re-open wizard at step 1

## Task 4.5: Strategy Banner in Content

- In `ContentPage.tsx`, fetch workspace strategy
- If `!strategy || !strategy.is_complete`, show a dismissible banner above the split panel
- "Complete your strategy to get better AI suggestions →"
- Links to `/strategy`
- Dismiss for session (localStorage flag)

## Task 4.6: Wire Strategy to AI Service

- In `lib/ai/service.ts`, before generating, fetch strategy data via server action
- Build `brandContext` from strategy: brand name, industry, goals, audience, voice
- Pass as `brandContext` to `AiInput`
- If no strategy, fall back to generic empty string
- Update mock provider to use `brandContext` in templates (replace `{industry}`, `{audience}` etc.)

## Task 4.7: QA

- Run QA checklist
- Fix all issues
- Verify zero console/TS/ESLint errors
