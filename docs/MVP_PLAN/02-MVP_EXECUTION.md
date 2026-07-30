# MarketOS — Execution Roadmap

---

## How to Read This Document

Each phase below is a self-contained unit of work that produces a usable product increment.

A phase is complete when:
- All components are built and rendering
- All data model changes are migrated
- All states (empty, loading, error, edge case) are handled
- Permissions are verified (RLS)
- The output is demo-able to a stranger

---

## Phase 1 — Auth & Workspace

**Time:** 3 days
**Dependencies:** None
**QA required:** Yes (full hardening checklist)

### Components

| Component | Purpose |
|---|---|
| Login page | Email + password authentication |
| Register page | New user signup |
| Password reset | Forgot password flow |
| Workspace create | Create workspace form (name only) |
| Workspace list | Sidebar or dropdown showing user's workspaces |
| Navigation shell | Persistent sidebar with active state |
| Theme toggle | Light/dark mode switch |
| Design system tokens | Colors, typography, spacing, radius, shadows |

### Data Model

```sql
-- Users: handled by Supabase Auth (auth.users)
CREATE TABLE public.workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  owner_id UUID NOT NULL REFERENCES auth.users(id),
  settings JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- RLS
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can CRUD their own workspaces"
  ON public.workspaces
  FOR ALL
  USING (owner_id = auth.uid());
```

### States to Handle

| State | Behavior |
|---|---|
| Loading | Skeleton sidebar, skeleton page |
| Empty (new user) | "Welcome! Create your first workspace" |
| Error (auth fails) | Toast with human-readable error |
| Error (create fails) | "Could not create workspace. Retry?" |
| Edge: rapid register | Prevent double submit |
| Edge: weak password | Show requirements before submit |
| Edge: already logged in | Redirect to workspace |

### Acceptance

- [ ] Register, login, logout, reset password all work
- [ ] Workspace creation renders immediately in sidebar
- [ ] Navigating between workspace pages works (even if pages are empty)
- [ ] Theme toggle persists across sessions
- [ ] Sidebar highlights active page

---

## Phase 2 — Content Creation

**Time:** 4 days
**Dependencies:** Phase 1

### Components

| Component | Purpose |
|---|---|
| Content list | Sortable, filterable list of workspace content |
| Content editor | Title, caption, platform, status fields |
| Create button | Opens empty editor |
| Filter bar | Filter by status, platform |
| Status badge | Visual status indicator (idea/draft/ready) |
| Autosave | Debounced save on every field change |

### Data Model

```sql
CREATE TABLE public.content (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id),
  title TEXT DEFAULT '',
  caption TEXT DEFAULT '',
  platform TEXT DEFAULT 'instagram',
  campaign TEXT DEFAULT '', -- Phase 2: text only. Phase 11: FK
  status TEXT DEFAULT 'idea' CHECK (status IN ('idea','draft','ready','scheduled','published','archived')),
  tags TEXT[] DEFAULT '{}',
  media_urls TEXT[] DEFAULT '{}',
  scheduled_at TIMESTAMPTZ,
  published_at TIMESTAMPTZ,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_content_workspace ON public.content(workspace_id);
CREATE INDEX idx_content_scheduled ON public.content(scheduled_at);
CREATE INDEX idx_content_status ON public.content(status);

-- RLS
ALTER TABLE public.content ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can CRUD content in owned workspaces"
  ON public.content
  FOR ALL
  USING (
    workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())
  );
```

### States to Handle

| State | Behavior |
|---|---|
| Loading | Skeleton list + skeleton editor |
| Empty | "No content yet. Create your first post." + CTA button |
| Editor empty | All fields default to empty/placeholder |
| Saving | Subtle "Saving..." indicator |
| Saved | "Saved" appears briefly, then fades |
| Error (save fails) | "Could not save. Retry?" + keep local changes |
| Error (delete) | Confirm dialog: "Delete this post?" |
| Edge: 500 chars caption | Editor scrolls naturally |
| Edge: empty title | Allow empty title (auto-generate from first caption line) |
| Edge: very long title | Truncate in list view |

### Acceptance

- [ ] Create, edit, save, delete content all work
- [ ] List updates immediately after CRUD
- [ ] Filter and sort work on all content
- [ ] Autosave fires on blur or 2s after last keystroke
- [ ] Status changes persist on reload

---

## Phase 3 — AI Assistance

**Time:** 4 days
**Dependencies:** Phase 2

### Components

| Component | Purpose |
|---|---|
| AI caption button | "Generate caption" → shows 3 options |
| AI hashtag button | "Generate hashtags" → shows 20 tags |
| AI hook button | "Generate hook" → shows 3 hooks |
| AI improve button | Rewrite/improve current caption |
| AI suggestion drawer | Side panel showing AI output with "Use this" buttons |
| AI service abstraction | Interface layer for NaraRouter + mock fallback |

### Data Model

No new tables. AI interactions are stateless (for MVP).
Future: `ai_logs` table for monitoring usage.

### AI Service Contract

```
Input:
  - brand_context (from Strategy if available, else minimal)
  - content_draft (current caption, title)
  - platform
  - action_type: 'caption' | 'hashtags' | 'hook' | 'improve'

Output:
  - suggestions: string[]
  - model: string
  - latency_ms: number
```

### Mock Mode

When NaraRouter is unavailable, return template responses:
```
Caption: ["Promote your {product} to {audience} and watch {metric} grow!",
          "The secret to {industry} success? {insight}",
          "Stop scrolling. Start {action}."]
Hashtags: ["#{industry}", "##{platform}Tips", "#marketing", ...]
```

### States to Handle

| State | Behavior |
|---|---|
| Loading | Skeleton text in suggestion drawer |
| Empty | "Generate captions with AI" prompt |
| Success | 3 options shown with "Use this" buttons |
| Error (AI fails) | "AI is unavailable right now. Try again later." |
| Error (timeout) | "AI is taking longer than expected. Retry?" |
| Edge: no strategy | AI still works, but notes "Complete Strategy for better results" |

### Acceptance

- [ ] Each AI button generates valid suggestions
- [ ] Clicking "Use this" inserts text into the caption field
- [ ] Mock mode returns realistic text when NaraRouter is offline
- [ ] AI service can swap provider by changing one config value
- [ ] Strategy context improves suggestion quality (test with and without Strategy)

---

## Phase 4 — Strategy

**Time:** 5 days
**Dependencies:** Phase 1 (strategy is independent of content)

### Components

| Component | Purpose |
|---|---|
| Quick Start form | Brand name + industry + platform (30 sec) |
| Strategy wizard | 4-step guided form |
| Step progress | Visual progress indicator |
| AI Review step | Auto-generated brand/audience/voice summary |
| Completion screen | "Strategy complete! AI is now smarter." |
| Strategy banner | Persistent nudge when Strategy is incomplete |

### Data Model

```sql
CREATE TABLE public.strategy (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID UNIQUE NOT NULL REFERENCES public.workspaces(id),
  brand_name TEXT DEFAULT '',
  industry TEXT DEFAULT '',
  description TEXT DEFAULT '',
  website TEXT DEFAULT '',
  logo_url TEXT DEFAULT '',
  goals JSONB DEFAULT '{}',
  audience JSONB DEFAULT '{}',
  brand_voice JSONB DEFAULT '{}',
  content_pillars JSONB DEFAULT '[]',  -- Phase 11+
  competitors JSONB DEFAULT '[]',     -- Phase 11+
  is_complete BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS
ALTER TABLE public.strategy ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can CRUD strategy in owned workspaces"
  ON public.strategy
  FOR ALL
  USING (
    workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())
  );
```

### States to Handle

| State | Behavior |
|---|---|
| Loading | Skeleton wizard steps |
| Empty | "Welcome! Let's build your marketing strategy." |
| Partial | Continue from last completed step |
| Complete | Summary screen, "Continue to Content" button |
| AI Review loading | Skeleton summary cards |
| Error (save) | "Could not save step. Retry?" — never lose typed data |

### Acceptance

- [ ] Quick Start creates a strategy in 30 seconds
- [ ] Full wizard has 4 steps with autosave
- [ ] AI Review generates coherent brand/audience/voice summary
- [ ] Content AI improves after Strategy is complete
- [ ] User can skip Strategy and still create content

---

## Phase 5 — Calendar

**Time:** 5 days
**Dependencies:** Phase 2 (content to display)

### Components

| Component | Purpose |
|---|---|
| Calendar list view | Content grouped by date, sorted chronologically |
| Month navigation | Previous/next month, jump to today |
| Event card | Content title, platform icon, status badge |
| Preview drawer | Quick view of content on click |
| Date picker | "Schedule for" field in Content editor |
| Stats bar | Scheduled / Published / Draft counts |
| Filter bar | Filter by status, platform |
| "Mark published" button | Manual publish tracking (no API) |

### Data Model

No new tables. `scheduled_at` column on `content` table IS the calendar.

The Calendar page queries:
```sql
SELECT * FROM content
WHERE workspace_id = :id
  AND scheduled_at IS NOT NULL
  AND scheduled_at >= :month_start
  AND scheduled_at < :month_end
  AND deleted_at IS NULL
ORDER BY scheduled_at ASC;
```

### States to Handle

| State | Behavior |
|---|---|
| Loading | Skeleton calendar grid |
| Empty | "No scheduled posts. Set a date on your content to see it here." |
| Single day | Card renders correctly even if only 1 post |
| Overflow day | Stack cards, show "+N more" if >3 per day |
| Error | "Could not load calendar. Retry?" |
| Edge: midnight | Timezone handling — store UTC, display in workspace timezone |

### Acceptance

- [ ] Content with `scheduled_at` appears on the correct date
- [ ] Changing `scheduled_at` in editor updates calendar immediately
- [ ] Clicking an event opens preview drawer
- [ ] "Mark as published" updates status
- [ ] Month navigation renders correctly (prev/next/today)

---

## Phase 6 — Product Hardening

**Time:** 5 days
**Dependencies:** Phases 1-5

### Components

No new components. This phase touches every existing component to add missing states.

### Checklist

See MVP_PLAN.md — Product Hardening: Detailed Checklist (section under Phase 6).

### Approach

Walk through every page and verify:
1. What does the user see when data is loading? (skeleton)
2. What does the user see when data is empty? (helpful message + action)
3. What does the user see when an error occurs? (human message + recovery)
4. What does the user see on mobile? (reflowed layout)
5. Can the user navigate with keyboard only?
6. Are there any console errors?
7. Are there any TypeScript errors?
8. Do all animations respect reduced motion?
9. Is color contrast >= AA?
10. Does soft delete work on all entities?

### Acceptance

- [ ] All checklist items pass
- [ ] Product is demo-able to a stranger without apologizing for broken states

---

## Phase 7 — First Users + Dashboard + Share

**Time:** 7 days (overlapping with user feedback fixes)
**Dependencies:** Phase 6

### Components

| Component | Purpose |
|---|---|
| Dashboard | Today's scheduled content, recent activity, quick action buttons |
| Share calendar | Generate public read-only URL with "Powered by MarketOS" footer |

### Data Model

```sql
CREATE TABLE public.shared_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id),
  slug TEXT UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### This Phase is NOT Primarily Code

This phase is about:
- Recruiting 10 beta users
- Watching them use the product
- Fixing every friction point they encounter
- Tracking Day-1, Day-3, Day-7 retention
- Talking to anyone who churns

### Acceptance

- [ ] 10 users recruited
- [ ] Retention tracked
- [ ] Dashboard shows useful information
- [ ] Share link works (public, read-only, renders calendar)
- [ ] All user-reported issues are fixed or documented

---

## Phase 8 — Monetization Structure

**Time:** 3 days
**Dependencies:** Phase 6

### Components

| Component | Purpose |
|---|---|
| Plans settings | Show current plan + upgrade options |
| Plan limits | Enforce workspace cap, AI generation cap, post cap in UI |
| Locked feature UI | Publishing shows "Upgrade to unlock" |
| "Notify me" button | Captures purchase intent in `leads` table |

### Data Model

```sql
CREATE TABLE public.plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL, -- 'free', 'starter', 'pro'
  price_egp INTEGER NOT NULL DEFAULT 0,
  workspace_limit INTEGER NOT NULL DEFAULT 1,
  posts_per_month INTEGER NOT NULL DEFAULT 50,
  ai_generations_per_day INTEGER NOT NULL DEFAULT 5,
  storage_mb INTEGER NOT NULL DEFAULT 100,
  has_publishing BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE
);

CREATE TABLE public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  plan_id UUID NOT NULL REFERENCES public.plans(id),
  status TEXT DEFAULT 'active' CHECK (status IN ('active','canceled','expired')),
  started_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  canceled_at TIMESTAMPTZ
);

CREATE TABLE public.leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  plan_name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Acceptance

- [ ] Free users see their current plan and upgrade options
- [ ] Publishing features show "Upgrade to unlock" overlay
- [ ] Workspace creation shows "Upgrade for more workspaces"
- [ ] "Notify me" button stores lead in database
- [ ] Limits enforced in UI

---

## Phase 9 — Publishing (Meta)

**Time:** 10 days
**Dependencies:** Phase 2, Phase 5

### Components

| Component | Purpose |
|---|---|
| Meta OAuth flow | Connect Facebook/Instagram account |
| Connected accounts list | Show connected accounts, status, reconnect |
| Publishing queue | Scheduled posts waiting to publish |
| Publishing history | Published posts with results |
| Failed posts | Failed posts with error + retry button |
| Publishing status | Queued → Publishing → Published → Failed |

### Data Model

```sql
CREATE TABLE public.connected_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id),
  platform TEXT NOT NULL,
  account_name TEXT NOT NULL,
  account_id TEXT NOT NULL,
  access_token TEXT NOT NULL,
  token_expires_at TIMESTAMPTZ,
  status TEXT DEFAULT 'connected',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.publish_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_id UUID NOT NULL REFERENCES public.content(id),
  connected_account_id UUID NOT NULL REFERENCES public.connected_accounts(id),
  status TEXT NOT NULL DEFAULT 'queued',
  platform_post_id TEXT,
  platform_post_url TEXT,
  error_message TEXT,
  attempted_at TIMESTAMPTZ DEFAULT NOW(),
  published_at TIMESTAMPTZ
);
```

### Acceptance

- [ ] Meta account connection works end-to-end
- [ ] Content with `scheduled_at` = today moves to publishing queue
- [ ] Published content has status = 'published' and post URL stored
- [ ] Failed publishing shows error message and retry button
- [ ] Free users see "Upgrade to publish"

---

## Phase 10 — Payments (Paymob)

**Time:** 5 days
**Dependencies:** Phase 8, Phase 9

### Components

| Component | Purpose |
|---|---|
| Paymob checkout | Payment form for Starter/Pro plans |
| Webhook handler | Listen for payment confirmation |
| Plan upgrade flow | Apply plan changes after payment |
| Cancel/downgrade | Plan change or cancellation |
| Owner billing view | See subscribers, revenue, payment status |

### Acceptance

- [ ] Paymob checkout completes successfully with test card
- [ ] Webhook confirms payment
- [ ] User plan upgrades instantly
- [ ] Downgrade/cancel works without data loss
- [ ] Owner can see subscriber count and revenue

---

## Phase 11 — Planning & Campaigns

**Time:** 5 days
**Dependencies:** Phase 2

### Components

| Component | Purpose |
|---|---|
| Campaign create | Name, goal, date range, priority |
| Campaign list | All campaigns for the workspace |
| Content assignment | Assign content to a campaign |
| Monthly planning view | See campaigns per month, post counts |

### Data Model

```sql
CREATE TABLE public.campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id),
  name TEXT NOT NULL,
  goal TEXT DEFAULT '',
  start_date DATE,
  end_date DATE,
  priority TEXT DEFAULT 'medium',
  status TEXT DEFAULT 'draft',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- Phase 11 migration: add FK to content
ALTER TABLE public.content ADD COLUMN campaign_id UUID REFERENCES public.campaigns(id);
```

### Acceptance

- [ ] Campaign CRUD works
- [ ] Content can be assigned to a campaign
- [ ] Monthly view shows campaigns with post counts
- [ ] Old text campaign values are preserved during migration

---

## Phase 12 — Calendar Power

**Time:** 5 days
**Dependencies:** Phase 5

### Components

| Component | Purpose |
|---|---|
| Drag-and-drop | Drag content cards to reschedule |
| Week view | 7-day column layout |
| List view | Chronological scrollable list |
| AI time suggestions | "Best time to post: Wednesday 7PM" |

### Acceptance

- [ ] Drag-and-drop updates `scheduled_at` instantly
- [ ] Week and list views render correctly
- [ ] AI suggestions appear in calendar header

---

## Phase 13 — Media Library

**Time:** 5 days
**Dependencies:** Phase 2

### Components

| Component | Purpose |
|---|---|
| Upload widget | Cloudinary upload with progress |
| Media grid | Browse all uploaded media |
| Media attach | Attach media to content items |
| Media reuse | Reuse media across multiple posts |

### Data Model

```sql
CREATE TABLE public.media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id),
  cloudinary_id TEXT NOT NULL,
  url TEXT NOT NULL,
  filename TEXT,
  mime_type TEXT,
  size_bytes INTEGER,
  alt_text TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);
```

### Acceptance

- [ ] Upload to Cloudinary works
- [ ] Media grid loads with thumbnails
- [ ] Attach media to content works
- [ ] Same media can be attached to multiple posts

---

## Phase 14 — Acquisition Loop

**Time:** 5 days
**Dependencies:** Phase 7

### Components

| Component | Purpose |
|---|---|
| Branded share page | Calendar with brand name, logo, "Powered by MarketOS" |
| SEO meta tags | Open Graph, title, description for shared links |
| Signup CTA | "Create your own marketing workspace" on shared page |

### Acceptance

- [ ] Shared calendar shows brand identity
- [ ] Open Graph preview works (link sharing looks good)
- [ ] Clicking CTA leads to registration

---

## Phase 15 — Analytics

**Time:** 7 days
**Dependencies:** Phase 9 (publishing data)

### Components

| Component | Purpose |
|---|---|
| Overview cards | Total reach, engagement, top post, best platform |
| Platform breakdown | Metrics per connected platform |
| Top content | Highest-performing posts |
| Monthly trends | Chart of reach/engagement over time |
| AI insights | Generated recommendations based on performance |

### Acceptance

- [ ] Basic metrics display for published posts
- [ ] AI generates at least one actionable insight
- [ ] Filter by date range works
- [ ] Analytics loads in under 3 seconds

---

## Phase 16 — Team Features

**Time:** 10 days
**Dependencies:** Phase 1

### Components

| Component | Purpose |
|---|---|
| Invite flow | Send invite email, accept invite |
| Member list | See workspace members and their roles |
| Role selection | Owner, Editor, Viewer |
| Permission enforcement | RLS updated for multi-user access |
| Client view | Read-only view for external clients |

### Data Model

```sql
CREATE TABLE public.workspace_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  role TEXT NOT NULL DEFAULT 'editor' CHECK (role IN ('owner','editor','viewer')),
  invited_at TIMESTAMPTZ DEFAULT NOW(),
  accepted_at TIMESTAMPTZ
);
```

### Acceptance

- [ ] Invite email sent, accepted, user added to workspace
- [ ] Editor can create/edit content, Viewer can only read
- [ ] RLS updated to check workspace_members instead of just owner_id
- [ ] All previous phases work with multi-user workspaces

---

## Dependency Graph

```
Phase 1 (Auth)
  ├── Phase 2 (Content)
  │     ├── Phase 3 (AI)
  │     ├── Phase 5 (Calendar)
  │     └── Phase 11 (Campaigns)
  ├── Phase 4 (Strategy)
  │     └── Improves Phase 3 AI quality
  └── Phase 16 (Team — long-term)

Phase 2 + Phase 5 = Phase 9 (Publishing)
Phase 9 + Phase 8 = Phase 10 (Payments)
Phase 6 (Hardening — depends on Phases 1-5)
Phase 7 (Users — depends on Phase 6)
Phase 8 (Monetize Structure — depends on Phase 6)
Phase 12 (Calendar Power — depends on Phase 5)
Phase 13 (Media — depends on Phase 2)
Phase 14 (Acquisition — depends on Phase 7)
Phase 15 (Analytics — depends on Phase 9)
```

---

## Go/No-Go Decision Points

| After Phase | Decision |
|---|---|
| 5 | Is the core loop working? → Continue or pivot |
| 6 | Is the product production-ready? → Launch or polish more |
| 7 | Is retention >= 60%? → Build monetization or fix retention |
| 10 | Is anyone paying? → Scale or rethink pricing/model |
| 16 | Are agencies adopting? → Invest in team features or stay single-player |
