# Phase 03 — QA Checklist

---

## Core Functionality

- [ ] "Generate caption" returns 3 options
- [ ] "Generate hook" returns 3 options
- [ ] "Generate hashtags" returns 20 tags
- [ ] "Improve writing" returns 3 style variants
- [ ] Clicking "Use this" inserts text into caption field
- [ ] Close button dismisses suggestion drawer

## States

- [ ] Loading: skeleton cards shown while generating
- [ ] Empty: "No suggestions available" when 0 results
- [ ] Error: error message when AI fails
- [ ] Idle: toolbar visible, no drawer

## Edge Cases

- [ ] Rapid button clicks: only first fires
- [ ] Switch to another post: AI state resets
- [ ] Very long caption + AI: combines correctly
- [ ] Empty caption + "improve": returns generic improvement
- [ ] Hashtags add to existing caption (don't replace)
- [ ] Hook prepends to existing caption

## Console

- [ ] No console errors
- [ ] No TypeScript errors
- [ ] No ESLint warnings
