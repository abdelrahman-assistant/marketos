# Phase 08 — Task Breakdown

---

## Task 8.1: Plans and Subscriptions Migration

- Run plans, subscriptions, leads SQL from README.md
- Seed initial plans: Free, Starter (300 EGP), Pro (600 EGP)
- Create server action: `getCurrentPlan(userId)` — returns plan + subscription status
- Create server action: `getLeads()` — owner-only, returns all leads

## Task 8.2: Plan Limits — Workspace

- In `createWorkspace`, check user's plan.workspace_limit vs existing count
- If limit reached, return error: "Upgrade to create more workspaces"
- Workspace creation page shows upgrade CTA when blocked

## Task 8.3: Plan Limits — AI

- Add `ai_generations_today` counter in user profile or subscriptions context
- In `generateAiSuggestions`, check remaining generations
- If limit reached, return error with upgrade prompt
- Counter resets daily (compare `last_ai_use` date)

## Task 8.4: Plan Limits — Publishing UI

- Publishing-related UI elements (calendar "publish" button, future publish button) check plan
- If plan does not have `has_publishing`, show "Upgrade to unlock" overlay
- Use a reusable `UpgradeOverlay` component

## Task 8.5: Settings — Plans & Billing Page

- Replace placeholder settings page with:
  - Current plan card (name, price, status)
  - Usage bars (workspaces used, AI today, posts this month)
  - Pricing comparison table (3 columns)
  - "Upgrade" button → section showing available plans
  - "Notify me" button per paid plan → stores lead

## Task 8.6: Notify Me Flow

- "Notify me" button on each paid plan card
- Collects email (pre-filled from auth) + plan name
- Inserts into `leads` table
- Shows confirmation toast: "We'll notify you when billing is ready"

## Task 8.7: QA

- Run QA checklist
- Verify zero console/TS/ESLint errors
