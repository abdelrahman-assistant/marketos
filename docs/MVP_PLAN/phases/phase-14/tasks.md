# Phase 14 — Task Breakdown

---

## Task 14.1: Branded Public Calendar

- Update public calendar page (`/share/[slug]`)
- Read workspace strategy data for brand_name and logo_url
- Display workspace name in header with logo (if available)
- Apply brand colors from strategy (or fall back to MarketOS defaults)
- Responsive layout for public page

## Task 14.2: SEO Meta Tags

- Generate dynamic `<title>` and `<meta>` tags for `/share/[slug]`
- Open Graph tags: `og:title` (workspace name + "Calendar"), `og:description`, `og:image`
- `twitter:card` meta tags for Twitter preview
- Handle case where workspace has no strategy data

## Task 14.3: Signup CTA

- Add "Create your own marketing workspace" button to public calendar page
- Primary CTA button in header
- Footer CTA with "Powered by MarketOS" branding
- Both link to `/register` with optional `?ref={workspace_id}`

## Task 14.4: Referral Tracking

- Create referrals table
- On registration page: check for `?ref=` parameter
- If present: create referral record after signup
- View referral stats in Settings: "X people signed up through your shared calendar"
- Owner view: see all referrals across workspaces

## Task 14.5: QA

- Run QA checklist
- Verify zero console/TS/ESLint errors
- Test shared link on Facebook, Twitter, WhatsApp preview
