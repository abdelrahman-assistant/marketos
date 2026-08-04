# MarketOS Onboarding — Product Specification

Version: 1.0
Status: Approved (source of truth for implementation)
Applies to: New user onboarding flow (MVP)

---

# 1. Purpose

Onboarding exists to move a new user from "signed up" to "understands MarketOS and has real work inside it" — not to sell features or collect data.

**Success means:** the user finishes with a real workspace, a real strategy, a real planning file, a scheduled post, and a clear understanding of the MarketOS workflow (Workspace → Strategy → Planning → Post Studio → Calendar → Publishing).

**Target completion time:** 2–3 minutes.

**Main goal:**
> A new user should finish onboarding with a real workspace, strategy, planning file, scheduled post, and understand the MarketOS workflow.

Everything created during onboarding is **real** — nothing is fake, demo, or placeholder. The user can keep, edit, or delete it later like any other content.

---

# 2. Target User

MVP onboarding is designed for a single primary persona:

- Freelancer
- Social Media Specialist
- Marketing Agency (single-operator mode)
- Handles multiple clients

Onboarding asks for **one** workspace (representing one client or their own brand). Support for creating multiple workspaces is out of scope for the flow itself; it happens later in the product.

The user is assumed to be non-technical, time-constrained, and not interested in reading — the flow is short, guided, and visual.

---

# 3. Core Workflow

MarketOS models marketing work as one connected pipeline. Every stage exists because the next stage depends on it.

```
Workspace
    ↓
Strategy
    ↓
Planning
    ↓
Post Studio
    ↓
Calendar
    ↓
Publishing
```

| Stage | Purpose |
|---|---|
| **Workspace** | The container for everything. One workspace = one brand/client. It scopes strategy, content, calendar, and publishing. |
| **Strategy** | Defines who the brand is, what it sells, who it targets, and its goals. All AI assistance and content direction downstream are personalized from this data. |
| **Planning** | Turns strategy into a content plan: posting cadence, content categories/themes, and what will be posted and when. |
| **Post Studio** | Where a post is actually created — copy, media, design. The unit of work in MarketOS. |
| **Calendar** | Where posts get a date and time. Shows the plan over time and is where scheduling happens. |
| **Publishing** | The final delivery action. Connects channels, queues, and publishes the scheduled post. |

Each step only makes sense because the previous one exists. Onboarding walks the user through this exact chain so the workflow is learned by doing, not by reading.

---

# 4. Onboarding Steps

The flow is a guided, multi-screen sequence. It is shown only once per user (see §5).

General behavior for all steps:
- One primary CTA per screen ("Continue" or a specific action label).
- "Back" always available (returns to previous step, preserving entered data).
- Progress indicator at the top showing position out of 8.
- All fields on a step must pass validation before advancing.

## 4.1 Welcome

- **Goal:** Set context. Tell the user what they're about to create and how long it takes.
- **Required inputs:** None.
- **Validation:** N/A.
- **CTA buttons:** Primary: "Let's start" → Go to Create Workspace. Secondary: "Skip" → marks onboarding as skipped (see §8).
- **Skip availability:** Yes.
- **Completion condition:** User clicks "Let's start" or "Skip".

## 4.2 Create Workspace

- **Goal:** Create the user's first workspace (their brand or their first client).
- **Required inputs:** Workspace name (required). Optional: brand/client description.
- **Validation:** Name is required and non-empty (trimmed). Max 60 characters. Inline error if invalid; Continue stays disabled until valid.
- **CTA buttons:** Primary: "Create workspace" → creates the workspace, advances to Create Strategy. Secondary: "Back".
- **Skip availability:** No. A workspace is mandatory — the rest of the flow has nowhere to live without it.
- **Completion condition:** Workspace row is persisted and assigned to the user.

## 4.3 Create Strategy

- **Goal:** Capture the minimal strategy data needed to make the workspace useful: what the business does, who it targets, and its main goal.
- **Required inputs:** Business/offer description (required). Optional: target audience, primary goal, tone.
- **Validation:** Business description required and non-empty. Max length enforced per field (per existing Strategy Workspace rules). Inline error on invalid input.
- **CTA buttons:** Primary: "Create strategy" → persists the strategy, advances to Create Planning. Secondary: "Back".
- **Skip availability:** No (completion definition of onboarding requires a strategy). All strategy data remains editable later in the Strategy Workspace.
- **Completion condition:** Strategy row is persisted and linked to the workspace.

## 4.4 Create Planning

- **Goal:** Define a simple first plan — how often to post and the main content categories.
- **Required inputs:** Posting cadence (required). Optional: up to 3 content categories.
- **Validation:** Cadence must be a valid selection from the provided options (e.g., daily / 3× per week / weekly). At least one category is recommended but not required.
- **CTA buttons:** Primary: "Create plan" → persists the plan, advances to Create First Post. Secondary: "Back".
- **Skip availability:** No.
- **Completion condition:** Planning file is persisted and linked to the workspace/strategy.

## 4.5 Create First Post

- **Goal:** Create the user's first real post inside Post Studio. This is the first moment the user sees the product's core editor.
- **Required inputs:** Post copy (required, non-empty). Optional: media, category assignment.
- **Validation:** Copy required and non-empty. Draft may be saved without meeting all fields, but advancing requires valid copy.
- **CTA buttons:** Primary: "Create post" → persists the post as a real draft, advances to Schedule Post. Secondary: "Back".
- **Skip availability:** No.
- **Completion condition:** Post row is persisted and linked to the workspace.

## 4.6 Schedule Post

- **Goal:** Put the first post on the calendar. The user picks a date and time for the post created in the previous step.
- **Required inputs:** Date (required), time (required).
- **Validation:** Datetime must be in the future (or today at a future time). Timezone = user's locale. Invalid past dates show an inline error.
- **CTA buttons:** Primary: "Schedule post" → creates a scheduled event on the calendar, advances to Calendar Preview. Secondary: "Back".
- **Skip availability:** No (completion definition requires a scheduled event).
- **Completion condition:** Scheduled event is persisted, linked to post and workspace.

## 4.7 Calendar Preview

- **Goal:** Show the result. The scheduled post appears on the calendar so the user sees how everything connects.
- **Required inputs:** None.
- **Validation:** N/A.
- **CTA buttons:** Primary: "Finish" → marks onboarding complete, advances to Dashboard. Secondary: "Back".
- **Skip availability:** No (only the Finish action exists).
- **Completion condition:** User clicks "Finish".

## 4.8 Finish

- **Goal:** Confirm completion and hand off to the product.
- **Required inputs:** None.
- **Validation:** N/A.
- **CTA buttons:** Primary: "Go to dashboard" → redirects to the Dashboard. Secondary: "Back".
- **Skip availability:** No.
- **Completion condition:** `onboarding_completed` flag is set on the user profile; user lands on Dashboard.

---

# 5. Business Rules

1. **Skippable at the top level only.** The user may skip the entire onboarding from the Welcome screen. Skipping at any other step is not allowed (those objects are required for completion).
2. **One-time only.** Onboarding is shown once per user. A user who completed it never sees it again.
3. **`onboarding_completed` flag.** Completion state is persisted on the user profile (`boolean`). A separate `onboarding_skipped` flag (or equivalent) records skips. These flags gate the flow.
4. **Restart Tour.** Settings offers "Restart Tour". This reopens the onboarding flow for existing users; it is opt-in and does not recreate any data (steps that already have objects are pre-filled or shortened accordingly).
5. **Never create fake demo data.** No "Sample", "Demo", "Test", or placeholder content is ever created.
6. **Everything is real.** Every object created during onboarding (workspace, strategy, plan, post, scheduled event) is a normal, first-class row, fully editable and deletable later.
7. **User can delete onboarding content later.** Deleting any onboarding-created object behaves exactly like deleting any other object. Deleting the workspace after onboarding does not re-trigger onboarding; the empty-state rules in §8 apply.
8. **No duplicate prompts.** Onboarding data must not be re-asked elsewhere in the product (Strategy Workspace, etc.).
9. **Graceful persistence.** If a step fails to persist (network/DB error), the user stays on the step, sees an error message, and no partial state is assumed.
10. **Back navigation preserves data.** All entered values persist when navigating between steps (including browser back/refresh where applicable).

---

# 6. Navigation Rules

All transitions are programmatic redirects after a successful persistence (not full page reloads where avoidable).

| From | To | Trigger |
|---|---|---|
| Welcome | Create Workspace | Primary CTA |
| Create Workspace | Create Strategy | Workspace persisted |
| Create Strategy | Create Planning | Strategy persisted |
| Create Planning | Create First Post | Plan persisted |
| Create First Post | Schedule Post | Post persisted |
| Schedule Post | Calendar Preview | Scheduled event persisted |
| Calendar Preview | Finish | Primary CTA |
| Finish | Dashboard | `onboarding_completed` set |
| Any step (except Welcome) | Previous step | Back button |
| Welcome | Dashboard (skip path) | Skip CTA — skipped flag set, no objects created |

Guard rules:
- **First-time user without flags:** routed to Welcome.
- **First-time user with objects but no completion flag** (e.g., interrupted flow): resume at the first incomplete step, with existing objects pre-filled.
- **User with `onboarding_completed = true`:** any direct visit to an onboarding route redirects to Dashboard.
- **User with skipped flag:** redirected to Dashboard; empty states apply.

---

# 7. UI Guidelines

- **Same design language as Post Studio.** Same spacing, typography, color tokens, buttons, and component system. No special "onboarding theme".
- **Large cards.** One card per step, centered, generous padding, single focus area.
- **Progress indicator.** Persistent at the top; shows step position (e.g., "Step 3 of 8") and fills as the user advances. Not clickable in MVP.
- **Previous / Next.** Back button (secondary, left) and primary action (right) on every step.
- **Smooth transitions.** Steps transition with a subtle fade/slide; duration ~150–250ms. No animation on the Finish redirect.
- **Minimal text.** One short heading (max ~6 words), one short supporting line at most. No paragraphs, no bullets of features.
- **One primary action.** Exactly one primary CTA per screen, verb-first ("Create workspace", "Schedule post").
- **Mobile responsive.** Flow must be fully usable on a phone: single column, full-width cards, thumb-reachable CTAs, no horizontal scroll.
- **Accessibility.** Keyboard navigable (Tab order = Back, then primary CTA), visible focus states, `aria-live` for validation errors, sufficient color contrast.

---

# 8. Empty States

**User has no workspace (never onboarded, no objects):**
- All product screens that require a workspace show an empty state with a single CTA: "Create workspace" / "Start onboarding", which routes back into the onboarding flow.

**User skipped onboarding:**
- The product behaves like a fresh install with no data: standard empty states everywhere, one clear entry point to start onboarding (or create a workspace directly).
- The user is never blocked from using the product, but every workspace-dependent screen surfaces a call-to-action to begin.
- The skipped user can still complete onboarding later via that entry point; completing it then sets the standard flags and creates real objects.

**User deletes everything later:**
- No re-triggering of the onboarding flow itself.
- Screens fall back to the standard empty states ("no workspace", "no strategy", "no plan", "no posts", "empty calendar"), each with their normal create CTA.
- If the workspace is deleted but the user still exists, the global "create workspace" empty state applies.

---

# 9. Success Metrics

Onboarding counts as **complete** when all of the following are true for the user:

- ✔ Workspace created
- ✔ Strategy created
- ✔ Planning created
- ✔ First Post created
- ✔ First Scheduled Event created
- ✔ `onboarding_completed` flag set

**Tracking (MVp):** completion rate (started → completed), time-to-complete (target median ≤ 3 minutes), step-level drop-off, skip rate.

---

# 10. Nice-to-have (Future)

Not part of the MVP. Do not build these into the onboarding implementation.

- Interactive hints / coach marks inside the app
- Video walkthrough (embedded or external)
- Keyboard shortcuts during onboarding
- AI assistant that helps fill strategy or write the first post
- Onboarding checklist widget on the Dashboard (post-completion)
- Multiple workspaces during onboarding
- Social account connection as an onboarding step
- Celebration/confetti screen on Finish

---

*This document is the single source of truth for the onboarding experience. Implementation prompts must be generated from this document only.*
