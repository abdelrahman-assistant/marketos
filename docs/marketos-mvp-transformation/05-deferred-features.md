# MarketOS MVP Transformation - Deferred Features

---

## Overview

This document lists all features that are **explicitly EXCLUDED** from the MarketOS MVP transformation. These features are either:
- **FUTURE** - Will be implemented after MVP
- **PREMIUM** - Will be premium/enterprise features
- **DEFER** - May or may not be implemented later
- **REMOVED** - Will not be implemented (replaced by alternative)

---

## 1. Publishing & Scheduling Features (POST-MVP / PREMIUM)

### Core Publishing

| Feature | Current Status | Deferral Reason | Target Phase | Notes |
|---------|---------------|-----------------|--------------|-------|
| Publishing Queue | ✅ Implemented | Moving away from scheduling-centric model | POST-MVP | Keep infrastructure, hide UI |
| Scheduled Publishing | ✅ Implemented | Not core to new direction | POST-MVP | Preserve data |
| Manual Publishing | ✅ Implemented | Not core to new direction | POST-MVP | Preserve functionality |
| Publishing Status | ✅ Implemented | Remove from workflow | POST-MVP | Replace with work status |
| Publishing Calendar View | ✅ Implemented | Keep data, hide UI | POST-MVP | Calendar shows all events |

### Platform Integrations

| Feature | Current Status | Deferral Reason | Target Phase | Notes |
|---------|---------------|-----------------|--------------|-------|
| Meta (Facebook/Instagram) Publishing | ✅ Implemented | Publishing is deferred | POST-MVP / PREMIUM | Keep OAuth, hide publishing |
| TikTok Publishing | ✅ Implemented | Publishing is deferred | POST-MVP / PREMIUM | Keep OAuth, hide publishing |
| X (Twitter) Publishing | ✅ Implemented | Publishing is deferred | POST-MVP / PREMIUM | Keep OAuth, hide publishing |
| LinkedIn Publishing | ❌ Not Implemented | Publishing is deferred | POST-MVP / PREMIUM | Future integration |
| YouTube Publishing | ❌ Not Implemented | Publishing is deferred | POST-MVP / PREMIUM | Future integration |
| Threads Publishing | ❌ Not Implemented | Publishing is deferred | POST-MVP / PREMIUM | Future integration |

### Publishing Infrastructure

| Feature | Current Status | Deferral Reason | Target Phase | Notes |
|---------|---------------|-----------------|--------------|-------|
| Cron Jobs (Publishing) | ✅ Implemented | Publishing is deferred | POST-MVP | Keep for future, disable for MVP |
| Publishing Queue Table | ✅ Implemented | Publishing is deferred | POST-MVP | Preserve data |
| Publish Logs | ✅ Implemented | Publishing is deferred | POST-MVP | Preserve data |
| Webhooks (Platform) | ✅ Implemented | Publishing is deferred | POST-MVP | Keep for future |
| Token Management | ✅ Implemented | Publishing is deferred | POST-MVP | Keep for future |

### Publishing UI

| Feature | Current Status | Deferral Reason | Target Phase | Notes |
|---------|---------------|-----------------|--------------|-------|
| Publishing Page | ✅ Implemented | Publishing is deferred | POST-MVP | Remove from navigation |
| Publishing Client | ✅ Implemented | Publishing is deferred | POST-MVP | Hide from users |
| Publish Button | ✅ Implemented | Publishing is deferred | POST-MVP | Hide from content |
| Schedule Picker | ✅ Implemented | Publishing is deferred | POST-MVP | Hide from content |
| Platform Selector (Publishing) | ✅ Implemented | Replaced by multi-platform | POST-MVP | New selector for content |

**Publishing Decision:**
- **Infrastructure:** KEEP (tables, code, OAuth)
- **UI:** HIDE (remove from navigation, hide buttons)
- **Data:** PRESERVE (existing scheduled posts remain)
- **Future:** PREMIUM feature

---

## 2. Platform Owner Features (FUTURE)

### Admin Dashboard

| Feature | Current Status | Deferral Reason | Target Phase | Notes |
|---------|---------------|-----------------|--------------|-------|
| Admin Dashboard Page | ✅ Implemented | Out of scope for MVP | FUTURE | Platform-level admin |
| Admin User Management | ✅ Implemented | Out of scope | FUTURE | Platform users |
| Admin Workspace Management | ✅ Implemented | Out of scope | FUTURE | All workspaces |
| Admin Analytics | ✅ Implemented | Out of scope | FUTURE | Platform metrics |
| Admin Settings | ✅ Implemented | Out of scope | FUTURE | Platform configuration |

### Platform-Level Features

| Feature | Current Status | Deferral Reason | Target Phase | Notes |
|---------|---------------|-----------------|--------------|-------|
| Platform Owner Role | ❌ Not Implemented | Out of scope | FUTURE | Separate from Admin |
| Organization Management | ❌ Not Implemented | Enterprise feature | POST-MVP | Multi-org support |
| Multi-Organization | ❌ Not Implemented | Enterprise feature | POST-MVP | Admin manages multiple orgs |
| Enterprise Permissions | ❌ Not Implemented | Enterprise feature | POST-MVP | Complex permission model |
| White Labeling | ❌ Not Implemented | Enterprise feature | POST-MVP | Custom branding |

**Platform Owner Decision:**
- **Current Admin:** KEEP for platform owners
- **New Admin (Org):** DEFER to post-MVP
- **Organization Model:** DEFER to post-MVP

---

## 3. Advanced Collaboration Features (DEFER)

### Comments & Mentions

| Feature | Current Status | Deferral Reason | Target Phase | Notes |
|---------|---------------|-----------------|--------------|-------|
| Generic Comments System | ❌ Not Implemented | Use task-centric model | DEFER | SWOT/Strategy have comments |
| Mentions (@user) | ❌ Not Implemented | Use assignment instead | DEFER | Not core to MVP |
| Comment Threading | ✅ Implemented (Strategy) | Keep existing | KEEP | Strategy comments work |
| Comment Reactions | ❌ Not Implemented | Nice-to-have | DEFER | Low priority |
| Comment Editing | ❌ Not Implemented | Nice-to-have | DEFER | Low priority |
| Comment Deletion | ❌ Not Implemented | Nice-to-have | DEFER | Low priority |

### Chat & Messaging

| Feature | Current Status | Deferral Reason | Target Phase | Notes |
|---------|---------------|-----------------|--------------|-------|
| Internal Chat | ❌ Not Implemented | Not core to marketing operations | DEFER | Use tasks for collaboration |
| Direct Messaging | ❌ Not Implemented | Not core to marketing operations | DEFER | Use tasks for collaboration |
| Group Chat | ❌ Not Implemented | Not core to marketing operations | DEFER | Use tasks for collaboration |
| Message History | ❌ Not Implemented | Not core to marketing operations | DEFER | Use activity feed instead |
| Message Search | ❌ Not Implemented | Not core to marketing operations | DEFER | Use search in other modules |

### Notifications (Advanced)

| Feature | Current Status | Deferral Reason | Target Phase | Notes |
|---------|---------------|-----------------|--------------|-------|
| Email Notifications | ⚠️ Partial | Complex infrastructure | POST-MVP | Keep basic in-app |
| Push Notifications | ❌ Not Implemented | Complex infrastructure | POST-MVP | Future enhancement |
| SMS Notifications | ❌ Not Implemented | Complex infrastructure | POST-MVP | Future enhancement |
| Notification Preferences | ❌ Not Implemented | Nice-to-have | POST-MVP | Basic settings in MVP |
| Notification Digest | ❌ Not Implemented | Nice-to-have | POST-MVP | Future enhancement |

**Collaboration Decision:**
- **Task-Centric:** Use tasks as primary collaboration mechanism
- **Existing Comments:** Keep Strategy comments
- **New Comments:** DEFER generic system
- **Chat:** DEFER entirely

---

## 4. Advanced Features (POST-MVP / PREMIUM)

### Reports

| Feature | Current Status | Deferral Reason | Target Phase | Notes |
|---------|---------------|-----------------|--------------|-------|
| PDF Report Generation | ❌ Not Implemented | Infrastructure overhead | POST-MVP | In-app reports for MVP |
| Scheduled Reports | ❌ Not Implemented | Complex feature | POST-MVP | Manual reports for MVP |
| Email Reports | ❌ Not Implemented | Complex feature | POST-MVP | In-app reports for MVP |
| Custom Report Builder | ❌ Not Implemented | Complex feature | POST-MVP | Pre-built reports for MVP |
| Report Export (Excel) | ❌ Not Implemented | Nice-to-have | POST-MVP | CSV export for MVP |

### Bulk Operations

| Feature | Current Status | Deferral Reason | Target Phase | Notes |
|---------|---------------|-----------------|--------------|-------|
| Bulk Task Creation | ❌ Not Implemented | Nice-to-have | POST-MVP | Single task creation for MVP |
| Bulk Content Creation | ❌ Not Implemented | Nice-to-have | POST-MVP | Single content creation for MVP |
| Bulk Task Assignment | ❌ Not Implemented | Nice-to-have | POST-MVP | Single assignment for MVP |
| Bulk Content Publishing | ❌ Not Implemented | Publishing deferred | POST-MVP | Not applicable for MVP |
| Bulk Delete | ❌ Not Implemented | Nice-to-have | POST-MVP | Single delete for MVP |
| Bulk Edit | ❌ Not Implemented | Nice-to-have | POST-MVP | Single edit for MVP |

### Advanced Analytics

| Feature | Current Status | Deferral Reason | Target Phase | Notes |
|---------|---------------|-----------------|--------------|-------|
| Social Platform Analytics | ⚠️ Partial | Requires external APIs | PREMIUM | Operational metrics for MVP |
| Cross-Workspace Analytics | ❌ Not Implemented | Enterprise feature | POST-MVP | Single workspace for MVP |
| Custom Metrics | ❌ Not Implemented | Complex feature | POST-MVP | Pre-built metrics for MVP |
| Advanced Charts | ❌ Not Implemented | Nice-to-have | POST-MVP | Basic charts for MVP |
| Data Export | ❌ Not Implemented | Nice-to-have | POST-MVP | In-app viewing for MVP |
| API Access | ❌ Not Implemented | Enterprise feature | POST-MVP | Not applicable for MVP |

### Client Portal

| Feature | Current Status | Deferral Reason | Target Phase | Notes |
|---------|---------------|-----------------|--------------|-------|
| Client Portal Access | ❌ Not Implemented | Complex feature | POST-MVP | Workspace sharing for MVP |
| Client Dashboard | ❌ Not Implemented | Complex feature | POST-MVP | Public sharing for MVP |
| Client Approval | ❌ Not Implemented | Complex workflow | POST-MVP | Task workflow for MVP |
| Client Comments | ❌ Not Implemented | Complex feature | POST-MVP | Task comments for MVP |
| Client Reporting | ❌ Not Implemented | Complex feature | POST-MVP | Public sharing for MVP |

**Client Portal Decision:**
- **MVP:** Use public sharing for client access
- **Future:** Full client portal with approval workflows

---

## 5. AI Features (POST-MVP / PREMIUM)

### Existing AI (KEEP for MVP)
- SWOT → Strategy generation
- AI Assistant in Strategy Studio
- AI usage tracking

### Deferred AI

| Feature | Current Status | Deferral Reason | Target Phase | Notes |
|---------|---------------|-----------------|--------------|-------|
| AI Content Generation | ❌ Not Implemented | Requires more infrastructure | POST-MVP | Manual creation for MVP |
| AI Content Improvement | ❌ Not Implemented | Requires more infrastructure | POST-MVP | Manual editing for MVP |
| AI Task Suggestions | ❌ Not Implemented | Nice-to-have | POST-MVP | Manual task creation for MVP |
| AI Campaign Planning | ❌ Not Implemented | Nice-to-have | POST-MVP | Manual planning for MVP |
| AI Media Suggestions | ❌ Not Implemented | Nice-to-have | POST-MVP | Manual media selection for MVP |
| AI Analytics | ❌ Not Implemented | Complex feature | POST-MVP | Basic analytics for MVP |
| AI Automation | ❌ Not Implemented | Advanced feature | PREMIUM | Manual workflow for MVP |
| Custom AI Prompts | ❌ Not Implemented | Nice-to-have | POST-MVP | Pre-built prompts for MVP |
| AI Model Selection | ❌ Not Implemented | Nice-to-have | POST-MVP | Single model for MVP |

**AI Decision:**
- **MVP:** Keep existing AI (SWOT→Strategy, Assistant)
- **Future:** Expand AI to other modules

---

## 6. Integration Features (POST-MVP)

### Social Platforms

| Feature | Current Status | Deferral Reason | Target Phase | Notes |
|---------|---------------|-----------------|--------------|-------|
| Meta Graph API (Analytics) | ⚠️ Partial | Requires setup | POST-MVP | Operational metrics for MVP |
| TikTok API (Analytics) | ❌ Not Implemented | Requires setup | POST-MVP | Operational metrics for MVP |
| X API (Analytics) | ❌ Not Implemented | Requires setup | POST-MVP | Operational metrics for MVP |
| LinkedIn API | ❌ Not Implemented | Requires setup | POST-MVP | Future integration |
| Instagram Basic Display | ⚠️ Partial | Limited value | POST-MVP | Not needed for MVP |
| Google Analytics | ❌ Not Implemented | Requires setup | POST-MVP | Future integration |
| Google Drive | ❌ Not Implemented | Replaced by Media Library | DEFER | Use Media Library |
| Dropbox | ❌ Not Implemented | Replaced by Media Library | DEFER | Use Media Library |
| Slack | ❌ Not Implemented | Not core to workflow | DEFER | Use tasks for collaboration |
| Zapier | ❌ Not Implemented | Enterprise feature | POST-MVP | Future integration |
| Webhooks (Outgoing) | ❌ Not Implemented | Enterprise feature | POST-MVP | Future integration |

### Payment Providers

| Feature | Current Status | Deferral Reason | Target Phase | Notes |
|---------|---------------|-----------------|--------------|-------|
| Paymob (Egypt) | ✅ Implemented | Keep for MVP | KEEP | Existing integration |
| Stripe | ❌ Not Implemented | International support | POST-MVP | Paymob for MVP |
| PayPal | ❌ Not Implemented | International support | POST-MVP | Paymob for MVP |
| Local Payment Methods | ❌ Not Implemented | Regional support | POST-MVP | Paymob for MVP |

---

## 7. Enterprise Features (FUTURE)

| Feature | Current Status | Deferral Reason | Target Phase | Notes |
|---------|---------------|-----------------|--------------|-------|
| Multi-Organization | ❌ Not Implemented | Enterprise | FUTURE | Single org for MVP |
| Organization Hierarchy | ❌ Not Implemented | Enterprise | FUTURE | Flat structure for MVP |
| Team Hierarchy | ❌ Not Implemented | Enterprise | FUTURE | Flat roles for MVP |
| Custom Roles | ❌ Not Implemented | Enterprise | FUTURE | Pre-defined roles for MVP |
| Custom Permissions | ❌ Not Implemented | Enterprise | FUTURE | Role-based for MVP |
| Audit Logs | ❌ Not Implemented | Enterprise | FUTURE | Basic activity for MVP |
| Compliance Features | ❌ Not Implemented | Enterprise | FUTURE | Not needed for MVP |
| SSO | ❌ Not Implemented | Enterprise | FUTURE | Supabase auth for MVP |
| SAML | ❌ Not Implemented | Enterprise | FUTURE | Supabase auth for MVP |
| LDAP | ❌ Not Implemented | Enterprise | FUTURE | Supabase auth for MVP |
| API Rate Limiting | ❌ Not Implemented | Enterprise | FUTURE | Basic limits for MVP |
| IP Whitelisting | ❌ Not Implemented | Enterprise | FUTURE | Not needed for MVP |

---

## 8. Nice-to-Have Features (DEFER)

| Feature | Current Status | Deferral Reason | Target Phase | Notes |
|---------|---------------|-----------------|--------------|-------|
| Dark Mode Toggle | ✅ Implemented | Already exists | KEEP | Existing feature |
| Theme Customization | ❌ Not Implemented | Nice-to-have | DEFER | Default theme for MVP |
| Custom Branding | ❌ Not Implemented | Nice-to-have | DEFER | MarketOS branding for MVP |
| Custom Domain | ❌ Not Implemented | Nice-to-have | DEFER | MarketOS domain for MVP |
| White Label | ❌ Not Implemented | Enterprise | FUTURE | MarketOS branding for MVP |
| Multi-Language | ❌ Not Implemented | Nice-to-have | DEFER | English only for MVP |
| Localization | ❌ Not Implemented | Nice-to-have | DEFER | English only for MVP |
| Timezone Support | ⚠️ Partial | Nice-to-have | POST-MVP | Basic timezone for MVP |
| Date/Time Preferences | ❌ Not Implemented | Nice-to-have | POST-MVP | Default format for MVP |
| Keyboard Shortcuts | ❌ Not Implemented | Nice-to-have | DEFER | Mouse-based for MVP |
| Touch Support | ⚠️ Partial | Nice-to-have | POST-MVP | Basic mobile for MVP |
| Offline Support | ❌ Not Implemented | Nice-to-have | DEFER | Online only for MVP |
| PWA | ❌ Not Implemented | Nice-to-have | DEFER | Web app for MVP |
| Desktop App | ❌ Not Implemented | Nice-to-have | DEFER | Web app for MVP |
| Mobile App | ❌ Not Implemented | Nice-to-have | DEFER | Responsive web for MVP |

---

## 9. Technical Debt (DEFER)

| Feature | Current Status | Deferral Reason | Target Phase | Notes |
|---------|---------------|-----------------|--------------|-------|
| Database Optimization | ⚠️ Partial | Not critical for MVP | POST-MVP | Current performance acceptable |
| Query Optimization | ⚠️ Partial | Not critical for MVP | POST-MVP | Current performance acceptable |
| Caching Strategy | ⚠️ Partial | Not critical for MVP | POST-MVP | Basic caching for MVP |
| Error Handling | ⚠️ Partial | Improve over time | POST-MVP | Basic error handling for MVP |
| Logging | ⚠️ Partial | Improve over time | POST-MVP | Basic logging for MVP |
| Monitoring | ⚠️ Partial | Improve over time | POST-MVP | Basic monitoring for MVP |
| Performance Testing | ❌ Not Implemented | Nice-to-have | POST-MVP | Manual testing for MVP |
| Load Testing | ❌ Not Implemented | Nice-to-have | POST-MVP | Manual testing for MVP |
| Security Audit | ⚠️ Partial | Improve over time | POST-MVP | Basic security for MVP |
| Penetration Testing | ❌ Not Implemented | Nice-to-have | POST-MVP | Basic security for MVP |

---

## Summary: Deferred Feature Count

| Category | Count | Target Phase |
|----------|-------|--------------|
| Publishing & Scheduling | 25 | POST-MVP / PREMIUM |
| Platform Owner | 10 | FUTURE |
| Advanced Collaboration | 15 | DEFER |
| Advanced Features | 20 | POST-MVP / PREMIUM |
| Integrations | 15 | POST-MVP |
| Enterprise | 15 | FUTURE |
| Nice-to-Have | 20 | DEFER |
| Technical Debt | 10 | POST-MVP |
| **Total** | **130** | | |

---

## Decision Rationale

### Why These Features Are Deferred

1. **Publishing/Scheduling** - The new product direction explicitly moves away from scheduling as the primary value. Publishing will return as a premium feature.

2. **Platform Owner** - Out of scope for the MVP. The focus is on the customer (Admin) experience, not the platform owner experience.

3. **Advanced Collaboration** - The MVP uses a **task-centric collaboration model**. Generic comments/mentions/chat add complexity without clear MVP value.

4. **Advanced Features** - Features like PDF reports, bulk operations, and advanced analytics require significant infrastructure that isn't justified for MVP.

5. **Integrations** - Social platform integrations for analytics require external API access and setup that isn't necessary for the operational MVP.

6. **Enterprise** - Multi-organization, custom roles, SSO, etc. are enterprise features that add complexity without MVP value.

7. **Nice-to-Have** - These features would be nice but don't provide core value for the MVP. They can be added later based on user feedback.

8. **Technical Debt** - Performance, optimization, and security improvements can be made incrementally after MVP.

---

## What Happens to Deferred Features

### Preserved (Keep Code/Data)
- Publishing infrastructure (tables, actions, OAuth)
- Admin dashboard (for platform owners)
- Existing comments (Strategy)
- Existing sharing system
- Existing AI infrastructure

### Hidden (Keep but Don't Show)
- Publishing UI (buttons, pages, navigation items)
- Platform-specific publishing fields
- Connected accounts UI (keep OAuth for future)

### Removed (Delete from MVP)
- Publishing from navigation
- Publishing-specific statuses (from UI)
- Platform Owner features from customer UI

### Future (Build Later)
- All other deferred features

---

## Re-evaluation Criteria

Deferred features should be re-evaluated after MVP based on:

1. **User Feedback** - Are users requesting this feature?
2. **Business Value** - Will this feature drive adoption/revenue?
3. **Technical Feasibility** - Can this be implemented without major architecture changes?
4. **Competitive Pressure** - Are competitors offering this?
5. **Resource Availability** - Do we have the team capacity?

---

## Conclusion

The deferred features list ensures that the **MVP remains focused** on the core value proposition: **a Marketing Operating System for managing clients, teams, strategy, content operations, tasks, planning, campaigns, and insights from one workspace.**

By deferring these 130+ features, we can:
- **Focus** on the core workflow
- **Ship faster** with a leaner scope
- **Validate** the new direction with users
- **Iterate** based on feedback
- **Add back** features that prove valuable

---

*Document Version: 1.0*
*Last Updated: August 8, 2026*
*Status: Ready for Review*
