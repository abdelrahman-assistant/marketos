# Sprint 1 — Retrospective

## What went well
- Architecture corrections were caught early (subscriptions scoped to Workspace, no RPCs, no usage_records) before UI was built
- Server Actions pattern kept all business logic server-side, no direct DB access from client
- Consistent component patterns (Drawer, Card, Skeleton, EmptyState, ConfirmDialog) made both pages fast to build
- Debounced search + filters + sort + pagination pattern works well for admin CRUD
- Full separation of concerns: actions layer → UI layer → reusable components

## Problems
- Initial architecture had RPCs and user-scoped subscriptions — had to rewrite migration and actions before UI work
- QA file was mislabeled as "Sprint 2" in the title
- No runtime testing possible in this environment (can't verify console errors, 403 redirects, or actual DB operations)

## Bugs Found
- None yet — all code is static verification only
- Need to verify at runtime: RLS policies on subscription_events, plan_features backfill query, subscription event triggers

## Lessons Learned
- Always review the data model (types/migration) before writing UI to avoid rework
- Server Actions with workspace_id scope make security straightforward
- `tsc --noEmit` as a gate prevents type-related regressions
- Empty/loading/error states should be designed upfront, not retrofitted

## Improvements for Next Sprint
- Write the Retrospective as we go (not at the end)
- Verify migration against a real Supabase instance earlier
- Add more inline documentation for complex queries (like the plan_features backfill)
- Consider adding a shared `useTable` hook to reduce boilerplate in admin pages
- Ensure QA file labels match the sprint number from the start
