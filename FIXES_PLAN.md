# FIXES PLAN — Testimonials Photos Slider, Analytics UI, View-Dedup

> Plan only. No code written, no files modified. All files below were read before writing.
> Key finding: `TopProjects`/`TopCountries` do NOT exist as separate files — both live in `src/components/portfolio/analytics/TopLists.tsx` with a shared `EmptyState`. The plan references the real file.
> `LivePreview.tsx` reuses `ClassicTemplate` directly — no separate render case exists there.

---

## ISSUE 1 — Testimonials: photos-only slider (Small)

### Files to modify (1 file, 2 to verify)

**1. `src/components/portfolio/TestimonialsSlider.tsx` — MODIFY (render output only)**
- At the top of the component, derive a filtered list keeping only items with a non-empty `photoUrl` (trimmed). All navigation state (`index`, `go`, dots) operates on the filtered list. If the filtered list is empty, return `null`.
- Replace the per-slide card markup (rounded bordered container, `Quote` icon, localized text paragraph, 5-star row, photo-or-initial avatar, name/title block) with a single full-width image: `img` with the item photo, landscape aspect ratio, `object-cover`, rounded corners, `loading="lazy"`, `alt` from the item name. No name, title, quote icon, or stars anywhere in the output.
- Keep unchanged: the `index` state with modulo wrap, the CSS `translateX` track transition (with the existing RTL sign flip), the prev/next arrow buttons (with the existing RTL chevron swap), the dot indicators, and the `dir` wrapper. Remove now-unused imports (`Star`, `Quote`); keep `ChevronLeft/Right`. The `pickText` helper, `rating` computation, avatar/initial fallback, and the `accent` prop become dead — remove them (interface keeps all data fields; only presentation changes).
- framer-motion is available but unnecessary — the existing CSS transition already satisfies the smooth-slide requirement with a smaller diff.

**2. `src/components/portfolio/templates/ClassicTemplate.tsx` — VERIFY + 2-line adjust**
- Verify the `case 'testimonials':` block passes `items` and `lang` (it does — no prop changes needed).
- Adjust the empty-fallback condition: currently shows the "coming soon" line only when `items.length === 0`. Change it to count photo-bearing items so a testimonials section whose items all lack photos renders the fallback line instead of an empty section header. Slider handles the rest.

**3. `src/app/profile/builder/LivePreview.tsx` — VERIFY ONLY**
- Confirmed it renders `<ClassicTemplate profile={profile} />` with no duplicated section switch — no change needed; preview inherits the fix automatically.

### Risks / conflicts
- None structural. The builder editor (`TestimonialsEditor.tsx`) is untouched, so name/title/text/rating data keeps saving into section JSON exactly as today.
- Minor: profiles whose testimonial items have no photos will see their public section collapse to the "coming soon" line — intended per requirements, but it is a visible change for existing users.

---

## ISSUE 2 — Analytics page UI/UX improvement (Medium)

### Files to modify (3 files, all existing, no new files)

**1. `src/components/portfolio/analytics/AnalyticsDashboard.tsx` — MODIFY**
- `StatCard`: add an accent prop (color class per metric) and render a colored left border plus a tinted icon chip — views blue, 7-day blue variant or slate, project views purple, WhatsApp green. CSS/Tailwind only; no logic change.
- Header block: add a "Last updated" line under the title showing the client render time (capture `new Date()` in state on mount to avoid hydration mismatch; format time-only). Needs one new i18n phrase ("Last updated").
- Range tabs: add a 7-days / 30-days / All-time tab row (client `useState`, default 30). Behavior without any server change: tabs slice the already-loaded `daily` array client-side (last 7 vs all 30 entries) for the chart, and highlight the matching stat card; "All time" shows the all-time totals row with the full 30-day chart. Pass the sliced array to `ViewsChart`. No change to `getPortfolioAnalytics` or the page.
- Empty states: when `TopProjects` has no rows, render an icon + "No project views yet" line (new i18n phrase) instead of relying on the shared dash. Implement by passing an `emptyLabel` prop or a dedicated empty block in the Top Projects section; same treatment for Top Countries ("No country data yet").
- No changes to data fetching, auth, or layout container.

**2. `src/components/portfolio/analytics/ViewsChart.tsx` — MODIFY**
- Add a horizontal baseline (bottom border), 3–4 faint horizontal gridlines (absolutely positioned divs at 25/50/75/100% with matching max-value label), keeping the existing div bars untouched.
- Keep the existing hover tooltip; extend its content to full date + exact count (already shows `MM-DD · count` — upgrade to a clearer two-line tooltip). CSS/JS only, no chart library.
- Accept the (possibly range-sliced) `daily` array via the existing prop — no signature change required.

**3. `src/components/portfolio/analytics/TopLists.tsx` — MODIFY (this is the real file, not separate TopProjects/TopCountries files)**
- `TopCountries`: add a small inline ISO-code→name map (~24 entries covering MENA + top traffic: EG, SA, AE, US, GB, DE, FR, etc.) with English and Arabic names; render full name next to the code badge, falling back to the raw code when unmapped and to the translated "Unknown" for `unknown`. No library, no API.
- Replace the shared `EmptyState` dash ("—") with a prop-driven empty block (icon + label) so Top Projects and Top Countries each show their own graceful message.
- `TopProjects` list markup itself is fine — no change beyond the empty state.

### Risks / conflicts
- i18n: 3–4 new English phrases must be added to `src/lib/i18n/phrases.ts` ("Last updated", "No project views yet", "No country data yet", range labels if not covered) — same pattern as the last change, trivial but easy to forget.
- The range tabs are client-side presentation over fixed server data (daily series is always 30 days; "All time" has no per-day history). Do NOT imply full-history charting — the tab semantics must be honest (chart window vs totals).
- Country-name map duplicates knowledge the server already has as codes; keep the map in the one file that renders it (`TopLists.tsx`) to avoid a second source.

---

## ISSUE 3 — Refresh dedup via sessionStorage (Small)

### Files to modify (1 file)

**1. `src/components/portfolio/TrackBeacon.tsx` — MODIFY (`TrackBeacon` component only)**
- Before firing, compute a storage key: `pv_{username}` for `page_view`, `pvp_{username}_{projectSlug}` for `project_view`. Wrap all storage access in try/catch (private-mode browsers can throw).
- If the key already exists in `sessionStorage`, return early without fetching. Otherwise proceed with the existing keepalive fetch; on a `202` response with `{ok:true}`, set the key. (Parse the JSON response — the current code ignores it.)
- Keep the existing `sent` ref guard (StrictMode double-effect) as a second layer; storage is the cross-reload layer.
- `trackPortfolioEvent` (WhatsApp imperative path) stays exactly as-is — every click counts, no dedup.
- No server change, no database change, no new files. Key uses `username` (matches the beacon's existing prop; no new props needed).

### Risks / conflicts
- Semantics: `sessionStorage` is shared across tabs of the same tab-session, so a link opened in a second tab in the same session won't double-count — accepted and arguably correct for "unique visit per session".
- New tab/window after tab close starts a fresh count — intended (session scope, not visitor scope).
- If the 202 response arrives with `ok:false` (unknown user, rate-limited), the key must NOT be set so a later legitimate load can retry — handle explicitly.
- Ad-blocked fetches fail silently as today; no behavior change there.

---

## Effort summary

| Issue | Size | Files touched |
|---|---|---|
| 1 — Photos-only slider | Small | 1 modify (`TestimonialsSlider.tsx`), 1 micro-adjust (`ClassicTemplate.tsx`), 1 verify (`LivePreview.tsx`) |
| 2 — Analytics UI polish | Medium | 3 modify (`AnalyticsDashboard.tsx`, `ViewsChart.tsx`, `TopLists.tsx`) + i18n phrase additions |
| 3 — Refresh dedup | Small | 1 modify (`TrackBeacon.tsx`) |

## Open Questions

1. Photos-only slider: should the section heading/subtitle in `ClassicTemplate` stay visible above the image slides, or should the whole section be image-only including hiding the heading?
2. Range tabs: is client-side slicing of the fixed 30-day series acceptable for v1, or should "All time" later get a real per-day history (heavier aggregation)?
3. Dedup: should the WhatsApp-click exemption hold even for double-clicks within the same second, or add a ~5s click debounce later?
