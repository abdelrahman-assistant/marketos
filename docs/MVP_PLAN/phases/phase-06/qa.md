# Phase 06 — QA Checklist

---

## Cross-Cutting

- [ ] Every page has a loading state (skeleton matching layout)
- [ ] Every page has an empty state (explanation + next action)
- [ ] Every page has an error state (human message + recovery)
- [ ] Every create/update/delete shows a toast (success or error)
- [ ] All mutations respect soft delete (set deleted_at, never DELETE)
- [ ] All RLS policies prevent cross-workspace access
- [ ] Zero console errors on every page
- [ ] Zero TypeScript errors (`npx tsc --noEmit`)
- [ ] Zero ESLint warnings (`npm run lint`)

## Mobile (375px)

- [ ] Login renders correctly
- [ ] Register renders correctly
- [ ] Workspace create renders correctly
- [ ] Content list + editor renders correctly
- [ ] Calendar renders correctly
- [ ] Strategy renders correctly
- [ ] Settings renders correctly
- [ ] No horizontal scroll on any page
- [ ] Touch targets >= 44px on all interactive elements
- [ ] Sidebar collapses on mobile, toggle works

## Keyboard

- [ ] Tab order is logical on every form
- [ ] Enter submits active form
- [ ] Escape closes drawers/modals
- [ ] Arrow keys navigate content list
- [ ] Visible focus ring on all interactive elements

## Performance

- [ ] LCP < 2s on login page
- [ ] LCP < 2s on content page
- [ ] LCP < 2s on calendar page
- [ ] LCP < 2s on strategy page
- [ ] No unnecessary re-renders (check React DevTools)

## Edge Cases

- [ ] Empty workspace — all pages show correct empty states
- [ ] 1000+ content items — list scrolls, no UI freeze
- [ ] Rapid double-click on buttons — no duplicate side effects
- [ ] Network offline — graceful message, no crash
- [ ] Very long text (500+ chars) — truncates or scrolls correctly
- [ ] Special characters — renders correctly (Arabic, emoji, HTML)
- [ ] Browser back/forward — correct page state
- [ ] Page refresh — preserves auth and current page
- [ ] Two browser tabs — changes visible after refresh
