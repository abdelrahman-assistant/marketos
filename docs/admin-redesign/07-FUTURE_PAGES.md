# Future Pages

## Overview

This document lists all Owner Dashboard pages that are **postponed to Post-MVP phases**.

These pages:
- ✅ Remain functional and accessible via direct URL
- ❌ Are NOT in the main sidebar navigation
- ❌ Have NO implementation work during MVP
- ❌ Have NO debugging or bug fixes during MVP
- ❌ Have NO sprint planning during MVP

They are documented here for **roadmap visibility** only.

---

## Post-MVP Phase 1 (High Priority)

### Publishing

**Current Location:** `/owner/publishing`, `/owner/publishing/queue`, `/owner/publishing/history`, `/owner/publishing/webhooks`

**Business Value:**
- Core product feature — the primary value proposition of MarketOS
- Customers need to monitor and manage their publishing
- Critical for platform operations

**Reason for Postponing:**
- MVP focuses on platform management (Customers, Billing, Settings)
- Publishing is a customer-facing feature, not owner-facing
- Current implementation works, just needs navigation consolidation

**Dependencies:**
- None — already functional

**Priority:** High

**Estimated Effort:** Medium (consolidate 4 pages into 1 with tabs)

**Acceptance Criteria:**
- [ ] Single `/owner/publishing` page with tabs
- [ ] Dashboard tab: Overview, Platform Health, Dead Jobs, Recent Webhooks
- [ ] Queue tab: Full queue management (retry, cancel, bulk actions)
- [ ] History tab: Full history with filters and export
- [ ] Webhooks tab: Full webhook event logs
- [ ] All existing functionality preserved
- [ ] Old URLs redirect to new location

---

## Post-MVP Phase 2 (Medium Priority)

### Analytics

**Current Location:** `/owner/analytics`

**Business Value:**
- Advanced insights into platform usage
- Helps owner understand trends and make decisions
- Useful for reporting to stakeholders

**Reason for Postponing:**
- MVP Dashboard shows key KPIs
- Advanced analytics are nice-to-have, not essential
- Requires more complex data aggregation

**Dependencies:**
- None — already functional

**Priority:** Medium

**Estimated Effort:** Low (already exists, just needs to be moved to Future Pages)

**Acceptance Criteria:**
- [ ] Page remains functional
- [ ] Not in main navigation
- [ ] Accessible via direct URL

---

### Support

**Current Location:** `/owner/support`

**Business Value:**
- Customer support ticket management
- Critical for customer satisfaction
- Needed as platform grows

**Reason for Postponing:**
- MVP focuses on platform operation, not customer service
- Support can be handled externally (email, etc.) initially
- Requires dedicated support workflow

**Dependencies:**
- None — already functional

**Priority:** Medium

**Estimated Effort:** Low (already exists)

**Acceptance Criteria:**
- [ ] Page remains functional
- [ ] Not in main navigation
- [ ] Accessible via direct URL

---

### Audit Logs

**Current Location:** `/owner/audit-logs`

**Business Value:**
- Full history of all administrative actions
- Critical for security and compliance
- Needed for debugging issues

**Reason for Postponing:**
- MVP Dashboard shows recent activity (last 10)
- Full audit history is important but not urgent
- Can be accessed via direct URL when needed

**Dependencies:**
- None — already functional

**Priority:** Medium

**Estimated Effort:** Low (already exists)

**Acceptance Criteria:**
- [ ] Page remains functional
- [ ] Not in main navigation
- [ ] Accessible via direct URL
- [ ] Dashboard shows recent activity as fallback

---

## Post-MVP Phase 3 (Low Priority)

### AI Usage

**Current Location:** `/owner/ai-usage`

**Business Value:**
- Track AI generation costs
- Monitor usage by user/workspace
- Identify top consumers

**Reason for Postponing:**
- MVP Customers page shows usage summary per customer
- Detailed AI tracking is nice-to-have
- Costs can be monitored via provider dashboards initially

**Dependencies:**
- AI provider integration (already exists)
- ai_usage_logs table (already exists)

**Priority:** Low

**Estimated Effort:** Low (already exists)

**Acceptance Criteria:**
- [ ] Page remains functional
- [ ] Not in main navigation
- [ ] Accessible via direct URL
- [ ] Customers page shows AI usage summary

---

### System Health

**Current Location:** `/owner/system-health`

**Business Value:**
- Detailed service status monitoring
- Helps diagnose platform issues
- Proactive problem detection

**Reason for Postponing:**
- MVP Dashboard shows health score summary
- Detailed health can be accessed via direct URL
- Provider health checks run automatically

**Dependencies:**
- None — already functional

**Priority:** Low

**Estimated Effort:** Low (already exists)

**Acceptance Criteria:**
- [ ] Page remains functional
- [ ] Not in main navigation
- [ ] Accessible via direct URL
- [ ] Dashboard shows health summary

---

### Content

**Current Location:** `/owner/content`

**Business Value:**
- Content management across all workspaces
- Useful for support and moderation
- Can bulk edit/delete content

**Reason for Postponing:**
- Content is managed within workspaces by customers
- Owner-level content management is rarely needed
- Can be accessed via Customers page (per-customer content)

**Dependencies:**
- None — already functional

**Priority:** Low

**Estimated Effort:** Low (already exists)

**Acceptance Criteria:**
- [ ] Page remains functional
- [ ] Not in main navigation
- [ ] Accessible via direct URL
- [ ] Consider adding to Customers page detail

---

### Members

**Current Location:** `/owner/members`

**Business Value:**
- Workspace member management
- Useful for understanding team structures
- Can bulk manage members

**Reason for Postponing:**
- Members are already shown in Customers page (per-customer)
- Standalone Members page duplicates functionality
- Can be merged into Customers page

**Dependencies:**
- None — already functional

**Priority:** Low

**Estimated Effort:** Low (already exists, but consider removing)

**Acceptance Criteria:**
- [ ] Decide: Keep as Future Page or remove entirely
- [ ] If kept: Not in main navigation, accessible via URL
- [ ] If removed: Redirect to Customers page

---

## Post-MVP Phase 4 (Backlog)

### Reports

**Current Location:** Not yet implemented

**Business Value:**
- Advanced reporting and insights
- Custom report generation
- Scheduled report delivery

**Reason for Postponing:**
- Not yet implemented
- Requires significant development effort
- Low priority compared to core features

**Dependencies:**
- Data aggregation RPCs (partially implemented)
- Charting library
- Export functionality

**Priority:** Low

**Estimated Effort:** High

---

### Notifications

**Current Location:** Not yet implemented

**Business Value:**
- Platform notification management
- Send notifications to users
- Notification templates

**Reason for Postponing:**
- Not yet implemented
- Can use email for notifications initially
- Requires notification system design

**Dependencies:**
- Email provider integration
- Notification preferences

**Priority:** Low

**Estimated Effort:** Medium

---

### Automation

**Current Location:** Not yet implemented

**Business Value:**
- Automated workflows
- Trigger-based actions
- Reduces manual work

**Reason for Postponing:**
- Not yet implemented
- Complex feature requiring careful design
- Low priority for MVP

**Dependencies:**
- Event system
- Workflow engine
- Action definitions

**Priority:** Low

**Estimated Effort:** High

---

## Implementation Rules

### During MVP

1. **No work on Future Pages** — Focus only on 4 MVP pages
2. **No debugging Future Pages** — If broken, leave broken or minimal fix
3. **No new features for Future Pages** — No enhancements, no improvements
4. **No sprint planning for Future Pages** — Not part of MVP roadmap

### After MVP

1. **Phase by phase** — Complete Phase 1 before starting Phase 2
2. **QA required** — Each phase must pass QA before next phase
3. **Documentation first** — Update docs before implementation
4. **Backward compatibility** — Old URLs must redirect or remain functional

---

## Migration Path

When a Future Page is ready to be promoted to MVP:

1. **Update architecture docs** — Add to main navigation in `01-DASHBOARD_ARCHITECTURE.md`
2. **Update page mapping** — Move from Future Pages to main pages in `02-PAGE_MAPPING.md`
3. **Update navigation** — Add to sidebar in `03-NAVIGATION.md`
4. **Implement** — Build the page according to new architecture
5. **Test** — Full QA including edge cases
6. **Deploy** — Release to production
7. **Monitor** — Track usage and issues

---

## Current Status Summary

| Page | Status | Phase | Priority |
|------|--------|-------|----------|
| Dashboard | ✅ MVP | N/A | N/A |
| Customers | ✅ MVP | N/A | N/A |
| Billing | ✅ MVP | N/A | N/A |
| Settings | ✅ MVP | N/A | N/A |
| Publishing | ⏸️ Postponed | Phase 1 | High |
| Analytics | ⏸️ Postponed | Phase 2 | Medium |
| Support | ⏸️ Postponed | Phase 2 | Medium |
| Audit Logs | ⏸️ Postponed | Phase 2 | Medium |
| AI Usage | ⏸️ Postponed | Phase 3 | Low |
| System Health | ⏸️ Postponed | Phase 3 | Low |
| Content | ⏸️ Postponed | Phase 3 | Low |
| Members | ⏸️ Postponed | Phase 3 | Low |
| Reports | ❌ Not Implemented | Phase 4 | Low |
| Notifications | ❌ Not Implemented | Phase 4 | Low |
| Automation | ❌ Not Implemented | Phase 4 | Low |

---

## Decision Log

### Why Publishing is Phase 1 (not MVP)

**Decision:** Publishing is the core product feature, but it's customer-facing, not owner-facing.

**Rationale:**
- MVP focuses on **operating the platform** (managing customers, billing, configuration)
- Publishing is what **customers use** to get value from MarketOS
- The owner doesn't need to use Publishing to operate the platform
- Current Publishing pages work fine, just need navigation consolidation

**Revisit When:**
- MVP is complete and stable
- Owner feedback indicates need for better Publishing oversight

---

### Why Support is Phase 2 (not MVP)

**Decision:** Customer support is important but not required for platform operation.

**Rationale:**
- MVP must be able to **operate the SaaS** without support tickets
- Support is a **customer service** function, not a platform operation function
- Early on, support can be handled via email or other external tools
- Support page can be added when customer base grows

**Revisit When:**
- Platform has 100+ customers
- Support volume exceeds manual handling capacity

---

### Why Audit Logs is Phase 2 (not MVP)

**Decision:** Full audit history is important but recent activity is sufficient for MVP.

**Rationale:**
- MVP Dashboard shows **last 10 audit log entries**
- This provides visibility into recent administrative actions
- Full history is useful for **debugging** but not for **operation**
- Can be accessed via direct URL when needed

**Revisit When:**
- Need to debug historical issues
- Compliance requirements demand full audit trail

---

### Why AI Usage, System Health, Content are Phase 3

**Decision:** These are nice-to-have monitoring features, not essential for operation.

**Rationale:**
- MVP provides **summary data** in Dashboard and Customers
- Detailed monitoring is useful but not urgent
- Can be accessed via direct URL when needed
- Low priority compared to core features

**Revisit When:**
- Platform scales to need detailed monitoring
- Owner requests these features

---

### Why Reports, Notifications, Automation are Phase 4

**Decision:** These are advanced features requiring significant development.

**Rationale:**
- Not yet implemented
- Require complex systems (reporting engine, notification system, workflow engine)
- Low priority compared to core MVP and Phase 1-3 features
- Can be built after platform is stable

**Revisit When:**
- Core platform is stable and profitable
- Clear business need is identified
