# Phase 11 — Task Breakdown

---

## Task 11.1: Campaigns Migration & Actions

- Run campaigns SQL from README.md
- Run ALTER TABLE to add `campaign_id` to content
- Backfill: copy old `campaign` text values to campaign_id where matches found
- Create `src/lib/actions/campaign.ts`:
  - `getCampaigns(workspaceId)` — all non-deleted campaigns
  - `getCampaign(id)` — single campaign
  - `createCampaign(workspaceId, data)` — insert
  - `updateCampaign(id, data)` — partial update
  - `deleteCampaign(id)` — soft delete
  - `getCampaignPostCounts(workspaceId)` — count content per campaign

## Task 11.2: Campaign List UI

- `/planning` page with three sections:
  - Active campaigns (within date range, status = active)
  - Upcoming (future start_date)
  - Completed (past end_date)
- Campaign card: name, date range, goal badge, priority indicator, post count
- Empty state: "No campaigns yet. Create your first campaign."
- Create campaign button → opens a form/modal

## Task 11.3: Campaign Form

- Create/Edit campaign form in a drawer or modal
- Fields: name (required), goal (dropdown), start date, end date, priority (low/med/high), status (draft/active/completed)
- Validation: name required, end_date after start_date
- Save creates or updates

## Task 11.4: Content Campaign Assignment

- In `ContentEditor.tsx`, replace text campaign field with campaign dropdown
- Dropdown shows: "No campaign" + list of active campaigns + "Create new campaign" option
- On save: updates `campaign_id` on content
- Content list shows campaign name as a badge on each card
- Content list filter: filter by campaign

## Task 11.5: Monthly Planning View

- On `/planning` page below campaign sections: monthly calendar-ish layout
- Shows campaigns as bars spanning their date range
- Each bar: campaign name, post count
- Click campaign bar → expand list of assigned content
- "New post for [campaign]" button → creates content with campaign_id preset

## Task 11.6: QA

- Run QA checklist
- Verify zero console/TS/ESLint errors
