# Portfolio Profile — Full Architectural Overhaul Prompt

## Objective
Complete architectural overhaul of the Portfolio Profile feature.
Replace the current step-by-step editor with a professional
multi-page site builder. Users build a full multi-page portfolio
website (individual or company) through a clean dashboard UI.

## Context — Current State
- ProfileBuilder.tsx: 787 lines, step-based editor with live preview sidebar
- Templates: ClassicDark, MinimalLight, ArabicPro in /u/[username]/templates/
- DB: UserProfile with flat JSON fields (experience, projects, etc.)
- Public URL: /u/[username] (single page only)
- Steps: Hero, About, Projects, Skills, Experience, Education, Contact, Appearance
- Live preview: iframe-based PublicPreview + ProfilePreview mirror
- Profile page: /profile (workspace route via navigation.ts)

## Read These Files First
Before writing any code:
1. src/lib/portfolio.ts — full file (ProfileView type, getOrCreateProfile, etc.)
2. src/app/workspace/[id]/profile/page.tsx — if not found check:
   grep -rn "ProfileBuilder" src/app --include="*.tsx" -l
   Read whichever file imports ProfileBuilder
3. src/components/profile/standalone/livePreview.ts — full file
4. src/app/u/[username]/templates/types.ts — full file
5. src/app/u/[username]/page.tsx — lines 1-100
6. src/lib/navigation.ts — full file

Report findings, then begin Phase 1.

---

## PHASE 1 — Database Schema

### Drop and replace these models completely:
Keep: UserProfile base fields (id, userId, username, displayName,
      bio, avatarUrl, professionalTitle, location, skills,
      contactLinks, appearance, localized, createdAt, updatedAt)
Keep: Testimonial model (unchanged)
Keep: Service model (unchanged)
Remove: PortfolioItem model (drop table)

### Add these new models:

```prisma
// Profile type: individual or company
// Stored in UserProfile.appearance Json as profileType: 'individual' | 'company'
// No schema change needed for this — use existing appearance Json

model ProfilePage {
  id          String        @id @default(uuid())
  profileId   String        @map("profile_id")
  profile     UserProfile   @relation(fields: [profileId], references: [id], onDelete: Cascade)

  title       String        // "Home", "About", "Projects", "Contact", etc.
  slug        String        // "home", "about", "projects", "contact"
  pageOrder   Int           @default(0) @map("page_order")
  isPublished Boolean       @default(true) @map("is_published")

  sections    PageSection[]

  createdAt   DateTime      @default(now()) @map("created_at")
  updatedAt   DateTime      @updatedAt @map("updated_at")

  @@unique([profileId, slug])
  @@index([profileId])
  @@map("profile_pages")
}

model PageSection {
  id        String      @id @default(uuid())
  pageId    String      @map("page_id")
  page      ProfilePage @relation(fields: [pageId], references: [id], onDelete: Cascade)

  sectionType String   @map("section_type")
  // Types: hero | about | skills | experience | education |
  //        projects_grid | contact | services | team |
  //        stats | testimonials | cta_banner | custom

  sectionOrder Int     @default(0) @map("section_order")
  content      Json    // Section-specific content
  settings     Json?   // Section display settings

  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  @@index([pageId])
  @@map("page_sections")
}

model ProjectPage {
  id          String      @id @default(uuid())
  profileId   String      @map("profile_id")
  profile     UserProfile @relation(fields: [profileId], references: [id], onDelete: Cascade)

  title       String
  slug        String      // auto-generated from title
  description String?
  coverImage  String?     @map("cover_image")
  projectUrl  String?     @map("project_url")
  tags        String[]    @default([])
  gallery     String[]    @default([])  // array of image URLs
  content     Json?       // rich content blocks
  isPublished Boolean     @default(true) @map("is_published")
  sortOrder   Int         @default(0)   @map("sort_order")

  createdAt   DateTime    @default(now()) @map("created_at")
  updatedAt   DateTime    @updatedAt @map("updated_at")

  @@unique([profileId, slug])
  @@index([profileId])
  @@map("project_pages")
}
```

### Add back-relations to UserProfile:
```prisma
// In UserProfile model, add:
pages        ProfilePage[]
projectPages ProjectPage[]
```

### Remove from UserProfile (these move to PageSection content):
Keep: experience, education, projects, skills — they stay as backup
      but new data goes into PageSection.content

### Migration:
```
prisma migrate dev --name portfolio_multipage_architecture
```

---

## PHASE 2 — Files to DELETE completely

Remove these files (they are fully replaced):
```
src/components/profile/standalone/ProfileBuilder.tsx
src/components/profile/standalone/ProfilePreview.tsx
src/components/profile/standalone/PublicPreview.tsx
src/components/profile/standalone/ProfileStepper.tsx
src/components/profile/standalone/livePreview.ts
src/components/profile/standalone/steps/HeroStep.tsx
src/components/profile/standalone/steps/AboutStep.tsx
src/components/profile/standalone/steps/ProjectsStep.tsx
src/components/profile/standalone/steps/SkillsStep.tsx
src/components/profile/standalone/steps/ExperienceStep.tsx
src/components/profile/standalone/steps/EducationStep.tsx
src/components/profile/standalone/steps/ContactStep.tsx
src/components/profile/steps/AppearanceStep.tsx
src/app/u/[username]/templates/ArabicPro.tsx
src/app/u/[username]/templates/MinimalLight.tsx
```

Keep (do NOT delete):
```
src/components/profile/standalone/controls.tsx
src/components/profile/standalone/ImageUpload.tsx
src/components/profile/standalone/SafeImage.tsx
src/components/profile/standalone/types.ts  (will be updated)
src/components/profile/standalone/i18n.ts
src/components/profile/standalone/social.ts
src/components/profile/standalone/stats.ts
src/components/profile/CVImportButton.tsx
src/components/profile/ProjectCard.tsx
src/app/u/[username]/templates/ClassicDark.tsx (keep, will be updated)
src/app/u/[username]/templates/types.ts (keep, will be updated)
src/app/u/[username]/templates/theme.ts (keep)
src/app/u/[username]/templates/i18n.ts (keep)
src/app/u/[username]/PasswordGate.tsx (keep)
src/app/api/profile/route.ts (keep, will be updated)
src/app/api/profile/import-cv/route.ts (keep)
src/app/api/profile/unlock/route.ts (keep)
```

---

## PHASE 3 — New Files to Create

### 3.1 — Profile Dashboard Page
**Path:** Find where ProfileBuilder is currently imported and used.
Replace that page with the new ProfileDashboard component.

The page server component:
```tsx
// Fetch profile + pages + projectPages
const profile = await getOrCreateProfile(user)
const pages = await prisma.profilePage.findMany({
  where: { profileId: profile.id },
  include: { sections: { orderBy: { sectionOrder: 'asc' } } },
  orderBy: { pageOrder: 'asc' }
})
const projectPages = await prisma.projectPage.findMany({
  where: { profileId: profile.id },
  orderBy: { sortOrder: 'asc' }
})

// If no pages exist yet → show Onboarding
// If pages exist → show ProfileDashboard
```

### 3.2 — Onboarding Component
**Path:** src/components/profile/onboarding/ProfileOnboarding.tsx

```tsx
'use client'
// Step 1: Choose type
// Step 2: Choose pages
// Step 3: Creates pages in DB → redirects to dashboard

// STEP 1 — Type Selection
// Two large cards, full width, click to select:

// ┌─────────────────────────────────────────┐
// │  👤  فرد / فريلانسر                    │
// │  كاتب محتوى، مصمم، مطور، مستقل        │
// │  موقع يعرض مهاراتك وأعمالك            │
// └─────────────────────────────────────────┘
// ┌─────────────────────────────────────────┐
// │  🏢  شركة / وكالة                      │
// │  وكالة تسويق، استوديو، شركة ناشئة      │
// │  موقع تعريفي متعدد الصفحات            │
// └─────────────────────────────────────────┘

// STEP 2 — Page Selection (based on type)
// Individual options:          Company options:
// ✅ Home (required)           ✅ Home (required)
// ✅ About                     ✅ About
// ☐  Projects                  ✅ Services
// ☐  Skills                    ☐  Projects
// ✅ Contact (required)        ☐  Team
//                              ✅ Contact (required)

// STEP 3 — Creates ProfilePage records and redirects
// POST /api/profile/pages with { type, selectedPages }
```

Style: dark background (#0f172a), accent #6366f1,
large cards with hover effects, clean minimal design.
Maximum 3 steps. No complex forms here — just selection.

### 3.3 — Profile Dashboard (Main Editor)
**Path:** src/components/profile/dashboard/ProfileDashboard.tsx

```tsx
'use client'

// THREE-COLUMN LAYOUT (no live preview):
// ┌──────────────┬────────────────────────────────────┐
// │  TOP BAR     (full width)                         │
// │  [👁️ معاينة] [🚀 نشر] [🔗 نسخ الرابط]          │
// ├──────────────┼────────────────────────────────────┤
// │ LEFT SIDEBAR │        MAIN CONTENT AREA           │
// │  (200px)     │                                    │
// │              │  ┌─────────────────────────────┐  │
// │  📄 الصفحات │  │  Page title + sections list  │  │
// │  ─────────   │  │                             │  │
// │  🏠 Home ◄  │  │  [Section 1: Hero]     ✏️ 🗑 │  │
// │  👤 About   │  │  [Section 2: Skills]   ✏️ 🗑 │  │
// │  💼 Projects│  │  [Section 3: Contact]  ✏️ 🗑 │  │
// │  📞 Contact │  │                             │  │
// │             │  │  [+ إضافة Section]          │  │
// │  ─────────  │  └─────────────────────────────┘  │
// │  🖼️ مشاريع │                                    │
// │  ─────────  │                                    │
// │  ⚙️ الإعدادات│                                   │
// └──────────────┴────────────────────────────────────┘

// Clicking a section → opens SectionEditor drawer/modal
// Clicking + إضافة Section → shows section type picker
```

### 3.4 — Section Editor
**Path:** src/components/profile/dashboard/SectionEditor.tsx

A slide-in drawer (right side) that opens when editing a section.
Shows different form fields based on sectionType:

```
hero:
  - displayName (LString: AR + EN tabs)
  - professionalTitle (LString)
  - bio (LString, textarea)
  - avatarUrl (ImageUpload component)
  - location (LString)
  - contactLinks (repeater)
  - CTA button text + link

about:
  - content (LString, rich textarea)
  - stats (repeater: number + label)

skills:
  - skills list (TagInput, AR + EN)
  - display style: tags | bars

experience:
  - entries (repeater):
    jobTitle, company, period, description, current (boolean)

education:
  - entries (repeater):
    degree, institution, year, grade

projects_grid:
  - title (LString)
  - description (LString)
  - select from ProjectPages (multi-select)
  - OR add inline project cards

contact:
  - contactLinks (repeater: label + url)
  - showForm (boolean) — show contact form

services (company):
  - entries (repeater): title, description, price

team (company):
  - members (repeater): name, role, bio, avatarUrl

stats:
  - entries (repeater): number, label, icon

testimonials:
  - pull from existing Testimonial records

cta_banner:
  - headline (LString)
  - subtext (LString)
  - buttonText (LString)
  - buttonUrl

custom:
  - content (LString, rich textarea)
```

Save button in drawer → PATCH /api/profile/pages/[pageId]/sections/[sectionId]

### 3.5 — Project Manager
**Path:** src/components/profile/dashboard/ProjectManager.tsx

Shown when user clicks "مشاريع" in left sidebar.
Grid of ProjectPage cards with:
- Cover image thumbnail
- Title
- Tags
- Published/Draft toggle
- Edit button → opens ProjectEditor
- Delete button

"+ مشروع جديد" button → creates ProjectPage → opens editor

### 3.6 — Project Editor
**Path:** src/components/profile/dashboard/ProjectEditor.tsx

Full-page editor for a single project:
```
- Cover image (ImageUpload)
- Title (LString)
- Slug (auto-generated, editable)
- Description (LString, textarea)
- Project URL
- Tags (TagInput)
- Gallery (multiple ImageUpload)
- Published toggle
```

### 3.7 — Appearance Settings
**Path:** src/components/profile/dashboard/AppearanceSettings.tsx

Shown when user clicks "الإعدادات" in sidebar:
- Template: only ClassicDark (one option for now)
- Accent color picker
- Light/Dark mode default
- Language default (AR/EN)
- Username (editable)
- Password protection toggle + input
- Hide badge toggle (Pro)

---

## PHASE 4 — New API Routes

### 4.1 — Profile Pages CRUD
**Path:** src/app/api/profile/pages/route.ts

```
POST /api/profile/pages
Body: { type: 'individual' | 'company', selectedPages: string[] }
Action: Creates ProfilePage records with default sections
Returns: { pages }

GET /api/profile/pages
Returns: all pages with sections for current user
```

**Path:** src/app/api/profile/pages/[pageId]/route.ts
```
PATCH /api/profile/pages/[pageId]
Body: { title?, slug?, pageOrder?, isPublished? }

DELETE /api/profile/pages/[pageId]
```

**Path:** src/app/api/profile/pages/[pageId]/sections/route.ts
```
POST /api/profile/pages/[pageId]/sections
Body: { sectionType, sectionOrder, content, settings? }

PATCH /api/profile/pages/[pageId]/sections/reorder
Body: { sections: [{ id, sectionOrder }] }
```

**Path:** src/app/api/profile/pages/[pageId]/sections/[sectionId]/route.ts
```
PATCH: update section content/settings
DELETE: remove section
```

### 4.2 — Project Pages CRUD
**Path:** src/app/api/profile/projects/route.ts
```
GET: list all project pages
POST: create project page
Body: { title, description?, coverImage?, tags?, projectUrl? }
```

**Path:** src/app/api/profile/projects/[projectId]/route.ts
```
PATCH: update project
DELETE: delete project (hard delete)
```

---

## PHASE 5 — Public Pages

### 5.1 — Update /u/[username]/page.tsx
This becomes the HOME page router:
```tsx
// Fetch profile + pages
// Redirect /u/username → /u/username/home (or render home inline)
// Find page with slug='home', render with ClassicDark template
// Pass pages list to template for navigation
```

### 5.2 — Create /u/[username]/[pageSlug]/page.tsx
```tsx
// Fetch profile + specific page by slug
// Find matching ProfilePage
// If not found → notFound()
// Render with ClassicDark, passing page sections
```

### 5.3 — Create /u/[username]/projects/[projectSlug]/page.tsx
```tsx
// Fetch profile + ProjectPage by slug
// Render project detail page
// Same ClassicDark template with project layout
```

### 5.4 — Preview Route
```
/u/[username]?preview=true
Opens the real public page in preview mode
No editing — just viewing
```

### 5.5 — Update ClassicDark Template
The template needs to handle multi-page navigation:
- Top nav shows all ProfilePages as links
- Current page sections rendered in order
- Each section rendered based on sectionType
- Footer: © name + "Powered by PortfolioHub" if !hideBadge
- Template receives: profile, pages (all), currentPage, sections, isPro, lang, theme

---

## PHASE 6 — Navigation & Preview Flow

### Top Bar Buttons (in ProfileDashboard):

**"معاينة" button:**
```tsx
onClick={() => window.open(`/u/${username}?preview=true`, '_blank')}
```
Opens real public page in new tab. No iframe. No live preview sidebar.

**"نشر" button:**
```tsx
// PATCH /api/profile { isPublished: true }
// Shows success modal with:
// ✅ تم النشر!
// موقعك متاح على:
// portfoliohub.com/u/[username]
// [نسخ الرابط] [فتح الموقع]
```

**"نسخ الرابط" button:**
```tsx
navigator.clipboard.writeText(`${origin}/u/${username}`)
// Toast: ✅ تم نسخ الرابط
```

---

## PHASE 7 — Default Pages Content

When POST /api/profile/pages is called with selectedPages,
create default sections for each page type:

**home (individual):**
```json
sections: [
  { sectionType: "hero", sectionOrder: 0,
    content: { displayName: "", professionalTitle: "", bio: "" } },
  { sectionType: "skills", sectionOrder: 1, content: { skills: [] } },
  { sectionType: "projects_grid", sectionOrder: 2, content: { title: "أعمالي" } }
]
```

**home (company):**
```json
sections: [
  { sectionType: "hero", sectionOrder: 0, content: {} },
  { sectionType: "services", sectionOrder: 1, content: { services: [] } },
  { sectionType: "stats", sectionOrder: 2, content: { stats: [] } }
]
```

**about:** `[{ sectionType: "about", content: {} }]`
**contact:** `[{ sectionType: "contact", content: {} }]`
**projects:** `[{ sectionType: "projects_grid", content: {} }]`
**services:** `[{ sectionType: "services", content: {} }]`
**team:** `[{ sectionType: "team", content: {} }]`

---

## Design Requirements (Dashboard UI)

- Dark theme: background #0f172a, cards #1e293b, borders #334155
- Accent: #6366f1
- Font: system-ui (no Google Fonts in dashboard)
- Left sidebar: 200px fixed, sections list with hover states
- Main area: flex-1, white/dark cards for sections
- Section cards: show type icon + title + content preview + action buttons
- Drawer: slides from right, 480px wide, dark background
- All Arabic text RTL, all interactions smooth
- No inline styles — use Tailwind classes throughout

---

## Constraints
- No new npm packages without asking
- Keep: CVImportButton, ImageUpload, SafeImage, controls.tsx, i18n.ts
- Keep: /api/profile/route.ts base PATCH for appearance/username
- Keep: /api/profile/import-cv, /api/profile/unlock
- tsc --noEmit must pass after all changes
- prisma migrate dev must succeed
- The public /u/[username] pages must work without auth

## Execution Order
1. Read the 6 files listed at top
2. Run migration (Phase 1)
3. Delete old files (Phase 2)
4. Create new API routes (Phase 4)
5. Create new components (Phase 3)
6. Update public pages (Phase 5)
7. Update navigation (Phase 6)
8. tsc --noEmit
9. Report all changes

## Stop and Ask Before:
- Deleting any file NOT listed in Phase 2
- Adding any npm package
- Modifying prisma/schema.prisma beyond what Phase 1 describes
- Changing /api/profile/route.ts beyond adding isPro logic
- Making any DB query without proper auth check

## Progress Evidence
✅ [Files read] — [key findings]
✅ [Migration] — [new tables created]
✅ [Old files deleted] — [list]
✅ [API routes created] — [list with line counts]
✅ [Components created] — [list with line counts]
✅ [Public pages updated] — [URLs that work]
✅ [tsc --noEmit] — [0 errors]
✅ [Runtime check] — [onboarding → dashboard → preview flow]
```
