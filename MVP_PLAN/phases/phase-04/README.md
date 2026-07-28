# Phase 04 — Strategy

---

## Goal

Users can define their brand, goals, audience, and brand voice through a guided wizard — making every AI suggestion contextually smarter.

## Dependencies

Phase 01 (Auth + Workspace). Strategy is independent of Content but Improves Phase 03 AI quality.

## What We Are Building

### 1. Quick Start

- One-step form: brand name + industry + platform (30 seconds)
- Creates a strategy with sensible defaults
- Redirects to content with a "Strategy set" success message

### 2. Full Strategy Wizard

- 4-step guided form with progress bar:
  - Step 1 — Brand Info: brand name, industry, description, website
  - Step 2 — Goals & Audience: primary goal, target audience demographics, pain points
  - Step 3 — Brand Voice: tone (professional/casual/playful), values, messaging style
  - Step 4 — AI Review: auto-generated summary of brand, audience, and voice guide
- Each step autosaves independently
- User can navigate back/forward without losing data
- Step 4 shows "Strategy complete!" screen with "Continue to Content" button

### 3. Strategy Banner

- If strategy is incomplete, show persistent nudge in Content page header
- "Complete your strategy → better AI suggestions"
- Dismissible for the session

### 4. Wire Strategy to AI

- `generateAiSuggestions` reads `workspace_id`'s strategy data
- Uses `brand_name`, `industry`, `goals`, `audience`, `brand_voice` to craft prompts
- If no strategy exists, AI falls back to generic suggestions with a note

## Data Model

```sql
CREATE TABLE public.strategy (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID UNIQUE NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  brand_name TEXT NOT NULL DEFAULT '',
  industry TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  website TEXT NOT NULL DEFAULT '',
  logo_url TEXT NOT NULL DEFAULT '',
  goals JSONB DEFAULT '{}'::jsonb,
  audience JSONB DEFAULT '{}'::jsonb,
  brand_voice JSONB DEFAULT '{}'::jsonb,
  content_pillars JSONB DEFAULT '[]'::jsonb,
  competitors JSONB DEFAULT '[]'::jsonb,
  is_complete BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.strategy ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view strategy in owned workspaces"
  ON public.strategy FOR SELECT
  USING (
    workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())
  );

CREATE POLICY "Users can insert strategy in owned workspaces"
  ON public.strategy FOR INSERT
  WITH CHECK (
    workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())
  );

CREATE POLICY "Users can update strategy in owned workspaces"
  ON public.strategy FOR UPDATE
  USING (
    workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())
  );
```

## Acceptance Criteria

- [ ] Quick Start creates a strategy in under 30 seconds
- [ ] Full wizard has 4 steps with progress indicator
- [ ] Each step autosaves independently (navigate away and back — data persists)
- [ ] AI Review generates coherent brand, audience, and voice summaries
- [ ] Content AI improves noticeably when strategy data is present
- [ ] User can skip Strategy entirely and still create content
- [ ] Strategy banner shows when incomplete, hides when complete
- [ ] All states (loading, empty, partial, complete, error) are handled

## Estimated Time

5 days.
