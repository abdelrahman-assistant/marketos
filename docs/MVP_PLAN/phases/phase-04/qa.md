# Phase 04 — QA Checklist

---

## Core Functionality

- [ ] Quick Start creates a strategy and redirects to dashboard
- [ ] Full wizard renders all 4 steps
- [ ] Progress indicator shows correct step
- [ ] Navigating next/back preserves entered data
- [ ] Step 4 AI Review generates brand, audience, and voice summaries
- [ ] "Complete" button sets is_complete = true
- [ ] Strategy dashboard shows correct state (empty/partial/complete)

## States

- [ ] Loading: skeleton wizard steps while strategy loads
- [ ] Empty: "Let's build your marketing strategy" with CTAs
- [ ] Partial: "Continue where you left off" with step indicator
- [ ] Complete: summary cards with edit button
- [ ] Error (save): "Could not save step. Retry?" — never lose typed data
- [ ] Error (AI Review fails): fallback to editable text fields

## AI Integration

- [ ] AI generates generic suggestions when no strategy exists
- [ ] AI uses brand name from strategy in suggestions
- [ ] AI uses industry from strategy in suggestions
- [ ] AI uses audience from strategy in suggestions
- [ ] Content page banner shows when strategy is incomplete
- [ ] Banner links to /strategy
- [ ] Banner hides after strategy is complete

## Edge Cases

- [ ] Quick Start with minimal data (name + industry only) — still creates strategy
- [ ] Wizard with very long brand description — scrolls naturally
- [ ] Back/forward browser navigation during wizard
- [ ] Refresh during wizard — step data persists
- [ ] Two browser tabs — changes sync on reload
- [ ] Strategy deleted — dashboard shows empty state

## Mobile

- [ ] Wizard renders at 375px — no horizontal scroll
- [ ] Step progress wraps correctly
- [ ] Touch targets >= 44px for all wizard inputs

## Console

- [ ] No console errors
- [ ] No TypeScript errors
- [ ] No ESLint warnings
