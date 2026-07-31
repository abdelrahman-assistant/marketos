# Phase 2 — Production Fixes (P1)

## 1. Payments Page — User Email

### Problem
`getAdminPayments()` sets `userEmail: null` for all rows.

### Changes
- [ ] Resolve user email via `auth.admin.getUserById()` in batch
- [ ] Display workspace name + plan + payment info

## 2. Audit Logs Export

### Problem
`exportAuditLogs()` ignores search text, date_from, date_to filters.

### Changes
- [ ] Pass all active filters to the export query
- [ ] Include search in the DB query

## 3. System Health

### Problem
Cloudinary, Meta, Paymob, Resend only check env vars, never make API calls.

### Changes
- [ ] Cloudinary: ping API with `ping` or list resources
- [ ] Meta: call Graph API `/me` endpoint
- [ ] Paymob: call authentication endpoint
- [ ] Resend: call `/emails` endpoint
- [ ] Report latency + last check timestamp for each
