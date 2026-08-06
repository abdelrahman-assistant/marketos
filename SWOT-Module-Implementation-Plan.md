# SWOT Module Implementation Plan

---

## 1. Executive Summary

The **SWOT Module** is a core component of MarketOS, designed to let content teams perform a structured **Strengths, Weaknesses, Opportunities, and Threats** analysis inside their workspace. It is the foundational step of the content pipeline and feeds directly into the **Strategy** module, which later drives **Planning → Content Studio → Calendar → Publishing → Analytics**.

The module replaces spreadsheets, documents, and whiteboards with a **visual, card-based 2×2 board** that matches the MarketOS design system. Insights stay **collaborative, traceable, and connected** to the rest of the workflow, so teams never lose their thinking between strategy and execution.

---

## 2. Product Vision

### Business Goals
- **Increase workspace adoption** by giving teams a structured, in-app way to do strategic thinking.
- **Shorten time-to-publish** by turning a manual SWOT → Strategy step into a one-click generation.
- **Make strategy actionable** — every SWOT item is an assigned, prioritized card (title, description, priority, owner, tags, notes).
- **Drive pipeline continuity** from SWOT all the way to publishing inside one workspace.

### Problems Solved
| Problem | Solution |
|---------|----------|
| Teams use Google Docs / Sheets / Notion for SWOT | A unified visual SWOT board inside MarketOS |
| Insights are lost or siloed | Cards are queried, linked, and reusable |
| Manual transition SWOT → Strategy | One-click "Generate Brand Strategy" |
| No accountability | Each card has an owner, priority, tags |
| No progress visibility | Insights panel shows counts, completion %, high-priority items, recent updates |

### Why This Feature Exists
A content strategy is only as good as the thinking behind it. Capturing that thinking **in a structured format** lets MarketOS automatically turn insights into a Strategy document, keeping every downstream module informed and connected.

---

## 3. User Journey

### The workflow context (approved)

```
Workspace
  ↓
SWOT
  ↓
Strategy
  ↓
Planning
  ↓
Content Studio
  ↓
Calendar
  ↓
Publishing
  ↓
Analytics
```

### Steps
1. **Enter SWOT** from the workspace (sidebar or workspace home). A page loads with the header and a 2×2 board.
2. **Understand terminal state** — empty boards show "Add your first Strength/Weakness/Opportunity/Threat" empty states; the Insights Panel shows all zeros.
3. **Create cards** — the user clicks "+ Add Card" in any category, fills title/description/priority/owner/tags/notes, saves.
4. **Organize by drag** — the user reorders, adds, edits, or deletes cards until all four SWOT boards are reasonably populated.
5. **Review insights** — the panel keeps the user informed (counts, completion %, high priority items, recently updated).
6. **Generate Strategy** — once all four categories have at least one card, the user clicks **Generate Brand Strategy**.
   - A confirmation/summary step is shown, then the AI builds the Strategy.
7. **Continue the pipeline** — the generated Strategy opens in the **Strategy** module; the user continues to Planning → Content Studio → Calendar → Publishing.

---

## 4. Information Architecture

Hierarchy inside the SWOT workspace:

```
Workspace
└── SWOT Module
    ├── Header
    │   ├── Back
    │   ├── "SWOT Analysis"
    │   ├── Workspace name
    │   ├── Last updated
    │   ├── Share, Export, Generate Strategy
    ├── Board area (2×2)
    │   ├── Top-left  : Strengths → cards
    │   ├── Top-right : Weaknesses → cards
    │   ├── Bottom-left: Opportunities → cards
    │   └── Bottom-right: Threats → cards
    └── Right Insights Panel (fixed)
        ├── Strength count
        ├── Weakness count
        ├── Opportunity count
        ├── Threat count
        ├── Completion %
        ├── High-priority items
        ├── Recently updated
        └── Button: Generate Brand Strategy
```

No new navigation levels are added. The board is the module's only view.

---

## 5. Layout Breakdown

### Header

| Element | Purpose |
|---------|----------|
| Back | Navigate to the workspace home |
| SWOT Analysis | Page title |
| Workspace name | Current workspace indicator |
| Last updated | Relative time of latest change |
| Share | Uses the global MarketOS Share System — identical to every other module, no custom implementation (see §19) |
| Export | Download current SWOT data (CSV/JSON) |
| Generate Strategy | Primary CTA. Enabled when ≥1 card in all 4 boards |

### Main area — 2×2 board

| Category | Position |
|-----------|----------|
| Strengths (internal +) | Top left |
| Weaknesses (internal −) | Top right |
| Opportunities (external +) | Bottom left |
| Threats (external −) | Bottom right |

Each cell:
- A column header with the category label and card count.
- A vertical list of cards, in manual drag order.
- A dotted empty state with "+ Add Card" when empty.
- Cards fill the width; the column is independently scrollable.

Not a spreadsheet, not a document. Cards are the only interactive unit.

### Insights panel (right, fixed)

| Metric | Contents |
|--------|----------|
| Count (×4) | Number of cards in each category |
| Completion % | Share of 4 categories that have ≥1 card |
| High-priority | Cards with priority = High (recent top-N, drag to reveal) |
| Recently updated | Most recently updated cards (any category) |
| CTA | "Generate Brand Strategy" button (bottom) |

---

## 6. Card Structure

Each SWOT card contains these fields:

```
Card [
 Title
Description
Priority   (Low | Medium | High)
Owner
Tags[]
Notes (optional)
Order
Linked Strategy (optional, later)
```

Detailed field table:

| Field | Type | Required | Notes |
|-------|------|-----------|------|
| **Title** | Single-line text | Yes | ≤ 120 characters |
| **Description** | Paragraph text | Yes | ≤ 2000 characters |
| **Priority** | enum | Yes | `low`, `medium`, `high` |
| **Owner** | user (id) | No | Assign a workspace member |
| **Tags** | string array | No | free-text; ≤ 10 tags, ≤ 30 chars each |
| **Notes** | paragraph | No | ≤ 2000 chars |
| **order_num** | integer | No (auto) | Manual drag order within category |

Card actions: **Edit**, **Duplicate** (optional), **Delete** (confirm), **Move** between categories (optional drag).

---

## 7. User Actions

| Action | Behavior |
|--------|----------|
| Create card | New draft in a category; save persists it |
| Edit card | Update any field |
| Delete card | Confirm, then soft-delete |
| Reorder cards | Drag within a board (persisted order) |
| Move card | Drag to another board (cross-board) |
| Filter/sort | (optional) by priority, owner, tag |
| Share | Opens the global MarketOS Share System — same as Strategy, Planning, Calendar, Content Studio (see §19) |
| Export | Downloads CSV/JSON of all cards |
| Generate Strategy | Validates full boards then builds the Strategy |

---

## 8. Integration Flow

The SWOT module is the first upstream step of the pipeline; it must stay connected to what follows:

### SWOT → Strategy
- All four boards must have ≥ 1 card. Then **Generate Brand Strategy**:
  - Reads all 4 boards.
  - Sends an AI prompt (title, description of each card; optional owner/priority context).
  - Creates a **Strategy** record in `strategies` (same schema used by Strategy module).
  - Links the SWOT to the strategy source (metadata).
  - Routes the user to the Strategy page with the produced outline.

### Strategy → Planning → Content Studio → Calendar → Publishing
- The generated Strategy becomes the seed for the existing **Planning** module.
- Planned ideas flow to **Content Studio** (writing the post).
- Content Studio posts schedule on the **Calendar**.
- Calendar records publish via **Publishing**.

Everything stays inside one workspace; no import/export needed between modules, except the optional CSV export for the user.

---

## 9. Frontend Architecture (no code)

### Components

```
Routes
 ├-- /swot                      (dashboard route)
 └-- or a tab inside workspace

Components
├── SwotPage                    ← main page shell
├── SwotHeader
├── SwotBoardGrid               ← (2×2)
├── SwotBoardColumn             ← one category
├── SwotCard
├── SwotCardsForm               ← shared add/edit
├── SwotInsightsPanel
├── SwotEmptyState
└── SwotGenerateDialog          ← Strategy generation confirm step
```

### Files (proposed, no code)
- `src/app/(dashboard)/swot/page.tsx`
- `src/components/swot/SwotBoard.tsx`
- `src/components/swot/SwotColumn.tsx`
- `src/components/swot/SwotCard.tsx`
- `src/components/swot/SwotCardForm.tsx`
- `src/components/swot/SwotInsightsPanel.tsx`
- `src/lib/actions/swot.ts` (server actions)

### Behaviors
- Client component with a stable local `cards` state fed via server actions.
- Drag & drop (same library reused for calendar/dashboard if already in use).
- Realtime subscription to `swot_cards` for multi-editor refresh (optional).

---

## 10. Backend Architecture (no code)

### Table `swot_cards`

| Column | Type |
|-----|------|
| `id` | uuid pk |
| `workspace_id` | uuid FK |
| `category` | enum `strengths`/`weaknesses`/`opportunities`/`threats` |
| `title` | varchar |
| `description` | text |
| `priority` | enum `low`/`medium`/`high` |
| `owner_id` | uuid FK→users (nullable) |
| `notes` | text |
| `order_num` | int |
| `created_at` | timestamptz |
| `updated_at` | timestamptz |
| `deleted_at` | timestamptz (soft deletes pattern reuse) |

### Indexes
- `workspace_id + category + deleted_at`
- `workspace_id + updated_at` (for insights)

### Triggers
- `updated_at` update.

### Security / RLS
- reuse the existing workspace membership pattern: only members can read/write a workspaces board.

---

## 11. API Requirements (no implementation)

### Server actions / endpoints expected

| Operation | Signature |
|-----------|-----------|
| List cards | `getSwotCards(workspaceId)` |
| Create card | `createSwotCard({ … })` |
| Update card | `updateSwotCard(cardId, patch)` |
| Delete card | `softDeleteSwotCard(cardId)` |
| Reorder | `reorderSwotCards(workspaceId, category, orderedIds)` |
| Move card category | `moveSwotCard(cardId, category)` |
| Export | `exportSwotCards(workspaceId)` → CSV/JSON |
| Generate strategy | `generateStrategyFromSwot(workspaceId)` → Strategy |

All must respect the existing middleware (require workspace member) + valid card per RLS.

---

## 12. Validation Rules

| Field | Rule |
|------|------|
| Title | required, ≤ 120 characters |
| Description | required, ≤ 2000 characters |
| Priority | value must exist in enum (`low`/`medium`/`high`) |
| Tags | ≤ 10 tags × ≤ 30 chars each |
| Workspace ID | must belong to user (RLS) |
| Generate | confirms all 4 boards have ≥ 1 card |

**Edge cases to handle**
- Whole board empty → empty states shown
- Long description input
- Cards duplicated on save
- AI generation failure

---

## 13. Permission Matrix

| Action | Viewer | Editor | Admin/ Owner |
|----------|---------|--------|--------------|
| View/Read board | ✅ | ✅ | ✅ |
| Create / edit / delete / reorder | — | ✅ | ✅ |
| Delete workspace/settings permissions | — | — | ✅ |
| Share (global MarketOS Share System) | — | ✅ | ✅ |

(Share uses the global MarketOS Share System — no module-specific logic.)

(Same as existing workspace rules: Owner = full, Editor = partial, Viewer = read-only).

---

## 14. State Management

- **Local/SWR store**: after fetching, keep `cards` running in the board component.
- **Persist** every mutation via server action (`create`/`update`/`delete`/`reorder`).
- **Loading/error** for each action with toast message.
- **Multi-tab**: optional real-time subscription to `swot_cards`.
- **Strategy link**: when generating, the resulting `strategy` is pushed and the user is navigated.

---

## 15. Error Handling

| Case | Handling |
|------|----------|
| Cards won't load | Toast + retry |
| Action fails (permission) | Toast with error, no state change |
| Generate without full boards | Still gated by UI |
| AI fails | Error toast + retry, data preserved |
| Concurrent edits | Optimistic + last write wins |
| Stale data after reload | Re-fetch from server on mount |

---

## 16. Future Enhancements

- AI-assisted research panel pulling brand context into the SWOT board
- Auto-suggested cards from AI knowledge of the brand
- Prioritization by pair (weighted)
- Add the SWOT board into the workspace home
- Compare SWOT snapshots over time

---

## 17. Testing Checklist

### unit
- server action validation (type/enum/length rules)
- RLS: viewer vs editor vs owner

### integration
- render board data, add/edit/delete/reorder persistence
- insights = numbers correct

### e2e
- create cards in each of the boards
- generate disabled → generate enabled
- sharing/export

### a11y
- keyboard drag, focus states, labels

---

## 18. Development Phases

### Phase 1 — Foundation
- migration `swot_cards` + RLS
- server actions list/create/update/delete/reorder/export

### Phase 2 — UI
- SwotBoard Grid 2×2 + columns, card, form
- Insights panel
- drag & drop

### Phase 3 — Wire-up
- "Generate Brand Strategy" → AI call → create Strategy → route
- integrate workspace home routing

### Phase 4 — Polish
- empty states, error toasts, Share via the global MarketOS Share System, analytics, future link

---

## 19. Share

The SWOT module uses the global MarketOS Share System without any custom implementation.

It is the exact same Share implementation used by Strategy, Planning, Calendar, Content Studio, and any future module. No module-specific Share modal, workflow, email invitations, or collaborator management. Share is an existing platform service shared by all modules; no additional planning is required inside this module.

---

 1. ناقص Definition of Done (مهم جدًا)

في آخر الملف أضف قسم:

# Definition of Done

The SWOT module is considered complete when:

- Users can create SWOT analyses from Workspace.
- Users can manage multiple SWOT documents.
- Cards support CRUD operations.
- Strategy generation receives SWOT data.
- Share mode works.
- Export works.
- Search works.
- Mobile layout is usable.
- Performance target is met.

ده بيسهل جدًا معرفة إمتى الـ Feature خلصت فعلًا.

2. ناقص Non-Goals

دي مهمة جدًا عشان الـ AI أو أي Developer ميبدأش يضيف Features من دماغه.

مثلاً:

# Non Goals

The following are NOT included in MVP:

- AI Suggestions
- Drag & Drop
- Real-time Collaboration
- Comments
- Version History
- Attachments
3. الـ Data Flow

أنا شايف محتاج يتعمل بشكل Visual.

مثلاً:

Workspace

↓

SWOT

↓

Generate Strategy

↓

Strategy Draft

↓

Planning

↓

Content Studio

↓

Calendar

↓

Publishing

لأن دي فلسفة MarketOS كلها.

4. الـ Card نفسه

أنا شايف كل Card محتاجة Lifecycle.

مثلاً:

Draft

↓

Ready

↓

Used in Strategy

↓

Archived

وده هيفيد بعدين جدًا.

5. Linking

أهم نقطة في رأيي.

كل Card لازم يكون ليها:

Used In

Strategy

Planning

Post

Campaign

عشان بعد سنة لما يبقى عندك AI هيعرف يرجع أصل الفكرة.

6. Priority

بدل

High

Medium

Low

أنا أفضل

Critical

Important

Normal

Future

وده أقرب للتخطيط التسويقي.

7. Metadata

ضيف Section اسمه

Metadata

فيه:

Created By
Updated By
Created At
Updated At
Workspace
Owner
8. UX Principles

أنا شايف محتاج تضيف قاعدة مهمة جدًا.

No modal should interrupt writing.

Editing should always happen inline.

The user should never lose context while creating ideas.

ودي من أهم مبادئ UX في أدوات الإنتاجية.

9. Empty State

اعمل لها تصميم.

مثلاً

No SWOT Analysis Yet

Create your first SWOT

↓

Generate Strategy

↓

Build Planning

↓

Create Posts

وده هيبقى Guide للمستخدم الجديد.

10. أهم إضافة في رأيي

أضف في أول الملف Section اسمه

Why SWOT Exists in MarketOS

واكتب فيه الفكرة الأساسية:

SWOT is not an isolated document.

It is the starting point of the entire content workflow.

Every future module should consume SWOT insights instead of asking the user to rewrite them.


_This document is the product spec for implementation. It reflects the approved UX and product decisions above._