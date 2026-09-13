# ANALYTICS UI PLAN — Portfolio Analytics Redesign (Boltshift-style)

> Plan only. No code written, no files modified.
> Context: this supersedes `FIXES_PLAN.md` Issue 2 (do not implement both — this document is the newer, authoritative spec for the analytics page). Issues 1 and 3 of `FIXES_PLAN.md` are unaffected (Issue 3 already implemented).

---

## 1. Files to modify

| File | Change (one line) |
|---|---|
| `src/lib/actions/portfolio.ts` | Extend `getPortfolioAnalytics`: add `coverImage` to the `projectPages` select, add `prev7d`/`prev30d` baseline counts, replace `topProjects` with a full `projects` list (all profile projects merged with view counts, zeros included, sorted desc) |
| `src/components/portfolio/analytics/AnalyticsDashboard.tsx` | Rebuild header (title + icon + back link + last-updated subtitle), stat cards (icon chips, deltas), range dropdown state, new Projects/Countries sections wiring |
| `src/components/portfolio/analytics/ViewsChart.tsx` | Gridlines + labeled Y-axis + baseline + active/inactive bar colors + richer tooltip; accept range-sliced data via existing prop |
| `src/components/portfolio/analytics/TopLists.tsx` | Replace `TopProjects` list with cover-thumbnail rows (or move to a new `ProjectViews.tsx` — decision below); `TopCountries` gets inline ISO→name map + colored dots + new empty states |
| `src/lib/i18n/phrases.ts` | Add ~8 English→Arabic phrases (range labels, delta line, empty states, "Unknown visitor", "Last updated") |
| `src/app/profile/builder/analytics/page.tsx` | No change needed (already passes full `data` object through) |

No new dependencies. No new API routes. No migration (all data already stored).

---

## 2. Data layer plan (`getPortfolioAnalytics` in `src/lib/actions/portfolio.ts`)

Prisma has no server-side LEFT JOIN, so the join is two indexed reads merged in memory (the established pattern in this function — same `Promise.all` block, negligible cost at freelancer scale):

1. **Projects base list (extend existing select):** the profile query already fetches `projectPages { id, title, slug }` — add `coverImage` to that select. This is the LEFT side: every project for this profile regardless of traffic.
2. **View counts (reuse existing aggregation):** the `projectCounts` map (`projectPageId → views`, filtered to `eventType = 'project_view'`) already exists — keep it as the RIGHT side. No new event query.
3. **Merge (replace `topProjects` derivation):** map over ALL `profile.projectPages`, attaching `views: projectCounts.get(id) ?? 0`, sort descending by views, return the full array (no top-10 slice — owners must see zero-view projects too).
4. **Interface change:** replace `PortfolioAnalyticsProject { projectPageId, title, slug, views }` + `topProjects` field with `projects: Array<{ id, title, slug, coverImage: string | null, views }>` on `PortfolioAnalytics`. Update the empty-profile early return accordingly.
5. **Previous-period baselines (for delta badges):** add two indexed counts to the existing `Promise.all`: `prev7d` (events in [now−14d, now−7d)) and `prev30d` (events in [now−60d, now−30d)). Return them as `prev7d`, `prev30d`. Client computes `delta = (cur − prev) / max(prev,1)` — guard divide-by-zero (prev = 0, cur > 0 renders as "new" rather than a percentage).
6. **Unchanged:** totals, `projectViews`, `whatsappClicks`, 30-day `daily` buckets, `topCountries` country-code counts (name mapping stays client-side per spec).

---

## 3. Component breakdown

### 3a. `AnalyticsDashboard.tsx` — header + cards + range state (Medium)

**Header (replace):** keep the bar-chart icon + "Portfolio Analytics" title and top-right "Back to Builder" link; add a muted subtitle "Last updated: [time]" — capture render time in client state on mount (avoids hydration mismatch, same pattern as elsewhere).
**Kept:** max-width container, empty-dashboard state for zero views, two-column Projects/Countries grid.
**Stat cards (replace markup, keep grid):** each card gets a colored icon chip in a circle (views blue, 7-day slate, project views purple, WhatsApp green), a large number, the label below, and a delta line ("↑ 12% vs previous 7 days" / "↓ 3%" / "new") computed from the new `prev7d`/`prev30d` props — green up, red down, muted flat. `StatCard` gains `accent` + `delta` props; card keeps rounded corners, border, subtle shadow (Tailwind only).
**Range control (add):** a dropdown (native `<select>` styled, or minimal custom menu) with 7d / 30d options above the chart, held in client `useState` (default 30). It slices the existing `daily` array client-side and passes the slice to `ViewsChart`. "All time" is deliberately NOT a chart range (no per-day history exists) — totals cards already cover all-time.
**Projects section (replace):** title becomes "Project Views"; body becomes the new row list (see 3c). Empty state (no projects at all): centered icon + "No projects yet — add your first project in the builder" (new phrase).
**Countries section (keep layout, swap labels):** keep the bar rows; badge becomes a colored dot + full name via the map in `TopLists.tsx`.

### 3b. `ViewsChart.tsx` — gridlines, axis, tooltip, active state (Small)

**Kept:** div-bar rendering, `daily: PortfolioAnalyticsDay[]` prop (now receives the range slice), hover tooltip mechanism, `role="img"` accessibility.
**Added:** 4 horizontal gridlines with Y-axis labels (0, 25%, 50%, 75%, max) rendered as absolutely positioned faint divs behind the bars; a baseline border under the chart; bars colored primary-blue for the most recent day (or max day — decide at build: latest day = "active"), slate/muted for the rest; tooltip upgraded to a floating card showing full date + exact count.
**Risk:** with only 7 bars in 7d mode the `flex-1` bars get wide — cap bar max-width so the chart doesn't look stretched.

### 3c. Projects list — `TopLists.tsx` `TopProjects` replacement (Medium)

**Replaced:** title/count/progress-bar rows and the top-10 slice.
**Added:** one row per project (all projects, zeros included, sorted desc already by the action): 48×48 rounded cover thumbnail (`coverImage` URL or a muted placeholder block with an image icon when null — plain `<img loading="lazy">`, matching codebase convention, NOT `next/image`), title (truncate), right-aligned view-count badge ("12 views" / "0 views", singular/plural aware).
**Decision needed at build:** refactor into a new `ProjectViews.tsx` file (cleaner, recommended — the file then holds only countries) or keep in `TopLists.tsx`. Either is fine; do not keep the `topProjects` prop name — the prop becomes the full `projects` array.
**Empty states:** no projects at all → dashboard-level empty block (3a); projects exist but zero views → rows render with 0 badges (this is the point — never the "—" dash).

### 3d. `TopLists.tsx` `TopCountries` (Small)

**Kept:** bar-row layout and emerald bars.
**Changed:** replace the 2-letter code badge with a small colored dot (hash hue from code, or fixed palette rotation) + full country name from an inline map (~24 entries: EG→Egypt/مصر, SA, AE, US, GB, DE, FR, etc.). Unmapped codes fall back to the raw code; `unknown` renders as translated "Unknown visitor" (new phrase).
**Replaced:** shared `EmptyState` dash with a labeled empty line ("No country data yet").

### 3e. `phrases.ts` (Small)

Add: "7 days", "30 days", "All time" (verify absence first — "Last 7 days"/"Last 30 days" exist but bare labels may not), "vs previous period", "new", "Last updated", "No projects yet — add your first project in the builder", "No country data yet", "Unknown visitor", "views"/"view" singular-plural pair, "Project Views". Follow the existing flat-map pattern; Arabic translations required for each.

---

## 4. Risk flags

- **Delta honesty:** "vs last period" for the 7-day card compares against days 8–14 (true previous period via `prev7d`); the 30-day card compares against days 31–60 (`prev30d`). Do not compute deltas from the visible chart slice — label the baseline explicitly in the delta line.
- **Zero-view rows change product meaning:** today the dashboard only shows projects with traffic; after this change owners see all projects including zeros. Intended, but it makes the section longer for large portfolios — acceptable (no pagination at this scale).
- **Cover thumbnails are external URLs** (Cloudinary/user uploads): add `loading="lazy"` and a fixed-size placeholder behind each image to prevent layout shift on slow loads; broken URLs should hide gracefully via `onError` (decide at build — one-line handler).
- **`slug` unused in rows?** The spec's row has no link, but `slug` is returned anyway (cheap, enables a future deep-link to the project page without another data change).
- **Range dropdown vs FIXES_PLAN tabs:** this spec replaces the tab-row idea with a dropdown — implement the dropdown only.
- **Dark mode:** all new colors (chips, dots, gridlines) must have dark variants following the existing `dark:` classes; test both modes.
- **RTL:** rows, badges, and the dropdown must mirror correctly (logical properties / flex handles most of it; verify Arabic mode).

---

## 5. Effort estimate

| Section | Size |
|---|---|
| Data layer (select extension + 2 baseline counts + projects merge + interface swap) | Small |
| Dashboard header + stat cards + deltas + range dropdown + section wiring | Medium |
| Chart gridlines + axis + tooltip + active-bar state | Small |
| Projects table rows + thumbnails + empty states (+ optional file split) | Medium |
| Countries name map + dots + empty state | Small |
| i18n phrases (EN + AR) | Small |

**Total: Medium overall. No migration, no new routes, no new dependencies.**

---

## Open Questions

1. Delta badges: green-up/red-down semantics assume "more views = good" — correct for all four metrics including WhatsApp clicks?
2. Active bar: highlight the most recent day or the max day?
3. Project rows: link each row to its public project page (slug is available), or keep rows non-clickable per spec?
4. Keep `TopProjects`/`TopCountries` inside `TopLists.tsx` or split `ProjectViews.tsx` into its own file?
5. Confirm `FIXES_PLAN.md` Issue 2 is fully superseded by this document and should be marked as such to avoid double implementation.
