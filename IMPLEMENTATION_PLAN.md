# IMPLEMENTATION PLAN — Portfolio Analytics + Testimonials Section

> Plan only. No code written, no files modified. Based on reading: `SectionManager.tsx`, `BuilderClient.tsx`, `ClassicTemplate.tsx` (`renderSection` switch), `LivePreview.tsx`, `u/[username]/page.tsx`, `profile/builder/page.tsx`, `lib/actions/portfolio.ts` (`getOrCreateProfile` seeds 7 sections, `updatePortfolio`), `prisma/schema.prisma` (`UserProfile`, `PageSection`, `Testimonial`, `ProjectPage`), `/api/upload` route pattern, `lib/rate-limit.ts`, `package.json` (no chart/carousel/geoip libs — `framer-motion` IS available).

---

## 1. Database changes

### 1a. Analytics events table (new model — required)

```prisma
model PortfolioViewEvent {
  id            String   @id @default(uuid())
  profileId     String   @map("profile_id")
  profile       UserProfile @relation(fields: [profileId], references: [id], onDelete: Cascade)
  eventType     String   @map("event_type") // page_view | project_view | whatsapp_click
  projectPageId String?  @map("project_page_id") // set when eventType = project_view
  country       String?  // 2-letter code or 'unknown'
  language      String?  // primary Accept-Language subtag, e.g. 'ar', 'en'
  referrer      String?  // truncated to 500 chars, nullable
  createdAt     DateTime @default(now()) @map("created_at")

  @@index([profileId, createdAt])
  @@index([profileId, eventType, createdAt])
  @@map("portfolio_view_events")
}
```

- Add `viewEvents PortfolioViewEvent[]` relation on `UserProfile`.
- **No raw IP stored** (privacy by design; country resolved at insert time, then discarded).
- Indexes cover the three dashboard queries (totals by range, per-project, daily series). No other migration needed.

### 1b. Testimonials (no schema change — recommended)

- Store testimonial items inside the testimonials section's `PageSection.content` JSON, exactly like the existing `services` pattern (`content: { title: {en,ar}, subtitle: {en,ar}, icon, items: [{ id, name, title, photoUrl, text: {en,ar}, rating }] }`).
- The existing `Testimonial` model (`profileId, author, role, body, sortOrder` — no photo, rating, or localization) is **not wired to the builder today**; extending it would create two sources of truth. Leave it untouched.
- If row-level querying is ever needed, migrate later (see Open Questions).

---

## 2. API routes

| File | Method | What it does |
|---|---|---|
| `src/app/api/portfolio/track/route.ts` | POST | Public, unauthenticated. Body: `{ username \| profileId, eventType, projectSlug? }`. Resolves profile (by username, else 204), derives country/language server-side (see §4), inserts one `PortfolioViewEvent` row, returns `202 { ok: true }` immediately. Reuses `lib/rate-limit.ts` per IP (e.g. 60/min) to blunt bot floods. No response body dependency for callers. |

- Analytics reads use a **Server Action** (`getPortfolioAnalytics` in `lib/actions/portfolio.ts`), matching the existing portfolio pattern — no GET route needed, keeps the dashboard read path behind `requireUser` + profile ownership check.
- Photo uploads reuse the existing `/api/upload` route + `MediaFile` flow (same as strategy logo uploader) — no new upload route.

---

## 3. Components

### New files

| File | Description |
|---|---|
| `src/components/portfolio/TrackBeacon.tsx` | Tiny client component (`'use client'`) mounted on public pages; fires one fire-and-forget `fetch('/api/portfolio/track', { keepalive: true })` on mount with the page's event payload |
| `src/app/profile/builder/analytics/page.tsx` | Server page: `requireUser` + `getOrCreateProfile`, calls `getPortfolioAnalytics`, renders dashboard read-only |
| `src/components/portfolio/analytics/AnalyticsDashboard.tsx` | Dashboard shell: range tabs (7d/30d/all), stat cards, chart, tables; EN/AR via existing i18n |
| `src/components/portfolio/analytics/ViewsChart.tsx` | 30-day daily bars rendered as pure divs/SVG (no chart lib) |
| `src/components/portfolio/analytics/TopProjects.tsx` | Per-project view counts table, most-viewed first |
| `src/components/portfolio/analytics/TopCountries.tsx` | Country code + count list with counts bar |
| `src/components/portfolio/analytics/TestimonialsEditor.tsx` | Builder right-panel editor: icon selector, localized headline/subheadline, add/edit/reorder/delete testimonial items (photo via existing upload flow, 1–5 star input) |
| `src/components/portfolio/TestimonialsSlider.tsx` | Public CSS/transform slider: circular photo, name, title, stars, localized text, prev/next + dots, RTL-aware (shared by `ClassicTemplate` and `LivePreview`) |

### Modified files

| File | Change (one line) |
|---|---|
| `src/app/profile/builder/BuilderClient.tsx` | Add sidebar nav item "Analytics/الإحصائيات" with divider linking to `/profile/builder/analytics`; add `testimonials` editor case rendering `TestimonialsEditor` |
| `src/app/profile/builder/SectionManager.tsx` | Add `testimonials` to title-field group (line ~112 condition) + icon entry in section list |
| `src/components/portfolio/templates/ClassicTemplate.tsx` | Add `case 'testimonials':` in `renderSection` switch rendering `TestimonialsSlider` |
| `src/app/profile/builder/LivePreview.tsx` | Same `testimonials` case so builder preview matches public |
| `src/lib/actions/portfolio.ts` | Add `getPortfolioAnalytics(profileId, range)` aggregation; seed a default `testimonials` section in `getOrCreateProfile` for new profiles (existing profiles get it via "add section" — see risks) |
| `src/app/u/[username]/page.tsx` + `projects/[slug]/page.tsx` | Mount `<TrackBeacon>` with respective event payloads |
| `ClassicTemplate.tsx` (WhatsApp button) | Fire `whatsapp_click` beacon on click before opening `wa.me` link |

---

## 4. Data flow

### Analytics: view → stored → displayed

1. Visitor opens `/u/ali` (server renders HTML normally — **zero TTFB impact**, tracking is client-side after load).
2. `<TrackBeacon eventType="page_view">` mounts → `fetch('/api/portfolio/track', { method:'POST', keepalive:true, body:{username:'ali', eventType:'page_view'} })` — fire-and-forget, response ignored.
3. Route handler: look up profile id by username (single indexed query) → derive country: `cf-ipcountry` / `x-vercel-ip-country` header if the host sets it, else primary `Accept-Language` region subtag (e.g. `ar-EG` → `EG`), else `'unknown'` → derive language (`ar`/`en`) → single `prisma.portfolioViewEvent.create()` → `202`. No external calls, ever.
4. Project pages send `eventType:'project_view'` + `projectSlug`; WhatsApp button sends `whatsapp_click` on click (beacon uses `keepalive` so navigation doesn't cancel it).
5. Dashboard: server page loads events via `getPortfolioAnalytics` — three grouped queries (count by range; group by `projectPageId`; group by day for 30d; group by country top 8) — renders stat cards + chart. Owner's own visits are recorded (simple, documented; filtering comes later — see Open Questions).

### Testimonials: created → saved → rendered

1. Builder sidebar lists "Testimonials" (icon, drag-reorder, visibility eye — same `moveSection`/`toggleVisibility` state updaters as other sections).
2. Selecting it renders `TestimonialsEditor`: icon selector + localized headline/subheadline (via existing `updateSectionContent` helper pattern) + item list with add/edit/reorder/delete; photo uses existing `/api/upload` flow; text stored `{en, ar}`; rating 1–5.
3. Save flows through the existing `updatePortfolio` action (section `content` JSON blob) — no new save path.
4. Public: `ClassicTemplate` `case 'testimonials'` renders `TestimonialsSlider` (localized by visitor language, RTL-aware slide direction); `LivePreview` mirrors it.

---

## 5. Risk flags

- **Two testimonial stores:** `Testimonial` model exists but is builder-dead; services precedent (JSON-in-content, `Service` model equally dead) says JSON is the consistent choice. Flag: do NOT wire the old model without a migration plan.
- **Existing profiles lack the new section:** `getOrCreateProfile` seeds defaults only for new profiles. Builder needs an "Add section → Testimonials" affordance or a lazy backfill on builder open; otherwise old users never see it.
- **Dual render paths:** every new `sectionType` must be added in THREE places (`SectionManager` fields, `BuilderClient` editor, `ClassicTemplate` + `LivePreview` render). Missing one = editor/public mismatch. Consider a follow-up `sectionRegistry` refactor (out of scope here).
- **`sectionType` is a free string:** no enum/union — typo in any of the four touchpoints silently renders nothing (there is no default case in the switch). Add the literal `'testimonials'` identically everywhere.
- **Analytics on high-traffic profiles:** one row per view is fine at freelancer scale, but add the composite indexes from §1a in the same migration; consider monthly rollup only if a profile exceeds ~100k rows (not now).
- **Bots/ad-blockers:** server prerender/crawlers never execute the beacon (good — no inflation); ad-blockers may block the fetch (acceptable undercount, documented).
- **`framer-motion` is available** for the slider if wanted, but plain CSS transform + scroll-snap is lighter and RTL-safer; do not add a carousel npm package.
- **No geoip package in `package.json`:** deliberately not adding one — header + `Accept-Language` fallback keeps this zero-cost and under the size budget.
- **Privacy copy:** public privacy page should gain one line about anonymous visit counting (no action needed in this plan, but don't ship without it).

---

## 6. Effort estimate

| Sub-task | Size |
|---|---|
| Prisma model + migration + indexes | Small |
| POST `/api/portfolio/track` + country/language derivation + rate limit | Small |
| `TrackBeacon` + mount on 2 public routes + WhatsApp click hook | Small |
| `getPortfolioAnalytics` aggregations (totals, per-project, countries, daily series) | Medium |
| Analytics dashboard page + 4 presentational components + i18n strings | Medium |
| Builder sidebar Analytics nav item + divider | Small |
| Testimonials seed default + "add section" affordance for old profiles | Small |
| `TestimonialsEditor` (fields, item CRUD, reorder, photo, stars, localized) | Medium |
| `TestimonialsSlider` public component (CSS-only, RTL) | Medium |
| Wire `testimonials` case into SectionManager + BuilderClient + ClassicTemplate + LivePreview | Small |
| QA matrix (EN/AR, RTL slider, visibility off, empty states, draft vs published) | Medium |

**Total: ~2 Small-heavy features; no Large items; no external cost.**

---

## Open Questions

1. Should the owner's own visits be excluded from counts (cookie/owner-session filter), or is documented overcounting acceptable for v1?
2. If the `Testimonial` Prisma model should become canonical later, do we migrate JSON items into it (one-way script) or deprecate the model?
3. Should analytics respect a future plan gate (e.g. view-counts Pro-only per freemium strategy), and if so, gate the page or just the nudge surfaces?
4. Accept-Language fallback yields language reliably but country only when a region subtag exists — is `unknown`-heavy country data acceptable for v1, or should we revisit a vendored zero-dependency IP-range table later?
