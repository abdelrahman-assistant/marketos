# Pages Overview (from code)

## 1. Portfolio Builder page (`/profile/builder`)

**Main purpose**
Edit the logged-in user's personal public portfolio. Page requires login and loads/creates the user's profile (`getOrCreateProfile`), then renders `BuilderClient`.

**Key UI elements the user sees**
- Top header: desktop/mobile preview toggle, builder dark-mode toggle, `View Live` link (`/u/[username]` or `/u/[username]/projects/[slug]`), `Publish` button.
- Left panel: `Sections` / `Pages` pill tabs; sortable section list (drag handle, visibility eye toggle, chevron); site pages list (Home card + project pages with slug and `Live` badge); `New Project Page` button; `Theme & Bio Settings` button; `Analytics` link.
- Center canvas: live portfolio preview (`LivePreview`) or project-page preview, framed as desktop card or mobile phone frame.
- Right panel: `Edit | [Section/Page name]` header; form cards per selection (hero, experience, services, skills, projects/testimonials, footer, theme); bottom `Save Changes` bar with `Unsaved changes` / `Saved` indicator.

**Actions the user can take**
- Drag-reorder sections; show/hide sections via eye toggle; click a section to edit and scroll preview to it.
- Edit texts, headings, images/URLs (avatar, covers, logos via URL or Cloudinary upload), links, skills/experience/services items (add/remove).
- Create, select, edit, and delete project pages: title, URL slug, back-button label, cover, description, grid/list display mode, project items (title, description, image, external link).
- Switch desktop/mobile preview; open live public URL; save/publish changes.

## 2. Content (post creation) page (`/workspace/[id]/content`)

**Main purpose**
Browse the workspace's posts and create new post drafts. Library renders `ContentLibrary`; clicking `Create Post` creates a draft (`createContent`) and navigates to `/workspace/[id]/content/[contentId]`, which renders `PostStudio`.

**Key UI elements the user sees**
- Library header: `Content` title, post count, `Create Post` button (hidden when role is `employee`).
- Toolbar: search-by-caption input, status filter dropdown.
- Post grid: `PostCard` with cover image (or placeholder), platform badge, caption excerpt, status badge, approved-by line, planned date or relative created time; hover menu with Edit / Share / Delete.
- Pagination bar; loading skeletons; empty states (`No content yet` / `No content matches your filters`); error state with `Retry`.
- Share dialog generating a public `/share/content/[public_id]` link.
- Editor (`PostStudio`): title/caption fields, platform selector with per-platform preview, media list, autosave status, workflow action bar (including `Approve Post` for reviewers).

**Actions the user can take**
- Search and filter posts by status; paginate; open a post in the editor.
- Create a post; edit caption/title, select platforms, add/remove/reorder media; autosaved.
- Delete a post (with Undo restore); generate/revoke a public share link.
- In the editor: move post through review workflow (submit/approve per role).

## 3. Planning page (`/workspace/[id]/planning`)

**Main purpose**
List and manage the workspace's planning documents. Page loads documents (`listPlanningDocuments`) plus a platform/status item summary, then renders `PlanningLibraryClient`.

**Key UI elements the user sees**
- Top bar: `Planning` title, search-plans input, sort select (`Last edited` / `Name` / `Created`), `New Planning` button.
- Document cards: color cover bar, `Draft` / `Published` badge, name, brand, description, platform icons with counts, completion % bar, month/year, post count, last-updated time; per-card menu.
- Empty states (`No planning documents yet` / `No results found`); error state with `Retry`.
- Modals: Create (name*, brand, month, year, description, color, template), Rename, Delete confirm, Share modal.

**Actions the user can take**
- Search and sort plans; click a card to open the planning document.
- Create a plan from a template; duplicate, rename, delete, and share a plan via its card menu.

## 4. Members page (`/workspace/[id]/members`)

**Main purpose**
View and manage the workspace team. Page checks `members` module access (redirects to dashboard if denied) and renders `TeamPage` with current role.

**Key UI elements the user sees**
- `Members` heading; three role-legend cards (Admin / Manager / Employee with descriptions).
- Team header with member count and `Create member` button (only if current role may invite).
- Member rows: avatar initial, display name, role badge, owner crown, `Pending` / `Active` badge, email + added date; Manager/Employee toggle, reset-password key button, remove trash button (each permission-gated).
- `CreateMemberModal`; loading and `No members yet` empty states.

**Actions the user can take**
- Create a member account in the workspace.
- Switch a member between Manager/Employee (if permitted); reset a member's password via prompt; remove a member; refresh the list after changes.
