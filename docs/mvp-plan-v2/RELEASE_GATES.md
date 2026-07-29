# MarketOS — Release Gates

Each gate is a set of conditions that must be met before moving to the next sprint. If any condition fails, stop and fix before proceeding.

---

## Gate 0: Before Sprint 1 Starts

The project must have a solid foundation before building the Plans UI.

- [ ] All migrations applied (0017–0020)
- [ ] Subscription foundation tested (system_settings, plan_features, subscription_events)
- [ ] FeatureService compiles and runs
- [ ] `tsc --noEmit` passes
- [ ] All existing pages render without errors
- [ ] Owner admin sidebar renders correctly
- [ ] Auth flow works (login, register, logout)

---

## Gate 1: Before Sprint 2 Starts

Plans & Subscription Management must be fully functional before building publishing.

- [ ] Sprint 1 QA passed (all items in sprint-1/qa.md checked)
- [ ] Plans CRUD works end-to-end (create, read, update, archive, restore)
- [ ] Plan features can be managed (add, remove, update values)
- [ ] Subscriptions list renders with correct data
- [ ] Subscription detail shows event history
- [ ] Change plan, cancel, reactivate all work
- [ ] Owner sidebar links work correctly
- [ ] Non-admin users get 403 on owner pages
- [ ] Zero TypeScript errors in all new files
- [ ] Zero console errors on /owner/plans and /owner/subscriptions
- [ ] Retrospective written for Sprint 1

---

## Gate 2: Before Sprint 3 Starts

Publishing must be production-ready before payments.

- [ ] Sprint 2 QA passed (all items in sprint-2/qa.md checked)
- [ ] Meta OAuth flow connects successfully (test mode)
- [ ] Connected accounts display correctly with status
- [ ] Publishing queue picks up scheduled content
- [ ] Published content shows platform post URL
- [ ] Failed posts show error message with retry
- [ ] Free users see "Upgrade to publish" gate
- [ ] Token expiry handled gracefully (error message + reconnect)
- [ ] Calendar shows publishing status on content cards
- [ ] Calendar "Publish now" button works for paid users
- [ ] Content editor shows publish status
- [ ] All states handled (loading, empty, error)
- [ ] Mobile responsive on publishing pages
- [ ] Zero TypeScript errors
- [ ] Zero console errors
- [ ] Retrospective written for Sprint 2

---

## Gate 3: Before Sprint 4 Starts

Payments must be functional before marketing can drive traffic.

- [ ] Sprint 3 QA passed (all items in sprint-3/qa.md checked)
- [ ] Paymob checkout renders and accepts test payment
- [ ] Paymob callback processes successful payment
- [ ] Webhook handler verifies HMAC signature
- [ ] Webhook idempotency works (duplicate webhooks don't double-upgrade)
- [ ] Subscription upgrades instantly after confirmed payment
- [ ] Publishing unlocks after successful payment
- [ ] Customer can cancel subscription
- [ ] Canceled subscription downgrades at period end
- [ ] Expired subscriptions auto-downgrade (cron tested)
- [ ] Customer plans comparison page renders correctly
- [ ] Settings page shows current plan + usage + upgrade/cancel
- [ ] Owner payments page shows payment history
- [ ] MRR and subscriber counts are correct
- [ ] All states handled (loading, empty, error)
- [ ] Zero TypeScript errors
- [ ] Retrospective written for Sprint 3

---

## Gate 4: Before Sprint 5 Starts

Marketing must be live before analytics can be useful.

- [ ] Sprint 4 QA passed (all items in sprint-4/qa.md checked)
- [ ] Share page shows workspace brand identity (name + logo)
- [ ] Open Graph tags render correctly (tested with Meta Sharing Debugger)
- [ ] Twitter Card tags present
- [ ] JSON-LD structured data on share page
- [ ] robots.txt returns valid content
- [ ] sitemap.xml lists public pages
- [ ] Signup CTA links to /register and works
- [ ] Landing page renders with hero, features, CTA
- [ ] Landing page LCP < 2s
- [ ] Share page SSR < 2s
- [ ] Zero TypeScript errors
- [ ] Retrospective written for Sprint 4

---

## Gate 5: Before Sprint 6 Starts

Analytics must be verified before the final polish pass.

- [ ] Sprint 5 QA passed (all items in sprint-5/qa.md checked)
- [ ] Overview cards show correct metrics
- [ ] Platform breakdown shows per-platform data
- [ ] Top content list renders sorted by engagement
- [ ] Monthly trends chart renders without errors
- [ ] Date range filter updates all sections
- [ ] AI insights generate coherent recommendations
- [ ] All empty states handled (no published data yet)
- [ ] Zero TypeScript errors
- [ ] Zero console errors
- [ ] Retrospective written for Sprint 5

---

## Gate 6: Before Sprint 7 Starts

Everything must be polished before deployment.

- [ ] Sprint 6 QA passed (all items in sprint-6/qa.md checked)
- [ ] Every page has loading, empty, and error states
- [ ] All layouts responsive at 375px (no horizontal scroll)
- [ ] Keyboard navigation works on all interactive pages
- [ ] All console errors fixed (zero tolerance)
- [ ] TypeScript compiles with zero errors
- [ ] Soft delete verified on all entities
- [ ] Cross-workspace isolation verified
- [ ] Toast notifications appear on all mutations
- [ ] Dark mode works on all pages
- [ ] Lighthouse: Performance ≥ 80, Accessibility ≥ 90
- [ ] Retrospective written for Sprint 6

---

## Gate 7: Launch Gate 🚀

The MVP can launch only if ALL of the following pass.

### Infrastructure
- [ ] Domain resolves to production IP
- [ ] SSL certificate valid (Labs grade ≥ A)
- [ ] HSTS, CSP, and security headers verified
- [ ] Supabase production project configured
- [ ] All migrations applied to production
- [ ] Database backups configured (daily, 7-day retention)

### Environment
- [ ] All environment variables set in production
- [ ] No secrets committed to git
- [ ] Production build succeeds (`npm run build`)
- [ ] Deployment pipeline works

### Core Flows (Tested on Production)
- [ ] Registration → email → workspace created
- [ ] Login → content creation → AI → save
- [ ] Schedule content on calendar
- [ ] Media upload → attach to content
- [ ] Team invite → accept → role-based access
- [ ] Owner admin: plans, subscriptions, users, workspaces
- [ ] Publishing: connect account → schedule → publish (if approved)
- [ ] Payments: checkout → upgrade → cancel (if live)

### Monitoring
- [ ] Error monitoring active (Sentry)
- [ ] Uptime monitoring active (health endpoint responding)
- [ ] Cron job monitoring active (publishing queue, expired subs)
- [ ] Alerts configured for errors and downtime

### Security
- [ ] Meta App published (or test users added)
- [ ] Paymob live mode tested with real card
- [ ] Rate limiting configured
- [ ] All RLS policies verified on production data
- [ ] Rollback plan documented

### Quality
- [ ] All 7 sprints complete
- [ ] All 7 retrospectives written
- [ ] All QA checklists passed
- [ ] No critical or high-severity bugs
- [ ] Performance acceptable (LCP < 2s)
- [ ] Soft launch completed (3-5 real users tested for 24h)

---

## Decision

When all Launch Gate items are checked:

1. Send the launch notification
2. Monitor errors closely for the first 48 hours
3. Respond to user issues within 4 hours
4. After 7 days with no critical issues → begin Phase 2 planning

If any Launch Gate item fails → **DO NOT LAUNCH**. Fix the failure, re-check the gate, then proceed.
