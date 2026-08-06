# Social Platform Compliance Audit Report

## Executive Summary

MarketOS currently has **partial Meta (Facebook/Instagram) integration** with a functional OAuth flow, token management, and publishing system. **X/Twitter and TikTok integrations are completely missing** despite being referenced in the UI and types. The architecture has solid foundations but lacks critical compliance elements: no token encryption, incomplete permission scopes, missing disconnect/revocation flows for Meta, no rate limiting implementation, and absent required legal pages for platform app reviews.

**Critical Findings:**
- X/Twitter integration: MISSING (only UI references exist)
- TikTok integration: MISSING (only UI references exist)
- Token storage: Access tokens stored in plaintext in Supabase
- No refresh token handling for expired tokens in callback flow
- Missing required compliance pages and text for all platforms
- No workspace-level permission validation for publishing actions
- No rate limit handling beyond basic error classification

**Overall Status: NOT READY for platform app review submissions.**

---

## Current Application Architecture

### Tech Stack
- **Framework**: Next.js 16.2.12 (App Router)
- **Database**: Supabase (PostgreSQL) with @supabase/supabase-js 2.110.9
- **Authentication**: Supabase Auth (email/password, OAuth providers)
- **Hosting**: Cloudflare Workers via OpenNext.js
- **Storage**: Cloudinary for media uploads
- **State Management**: React context + server actions

### Authentication System
- Supabase Auth handles user authentication (src/lib/supabase/server.ts:9-25)
- Email/password, Google, LinkedIn OAuth supported
- Session management via HTTP-only cookies
- Admin client available for server-side operations (src/lib/supabase/server.ts:27-31)

### Database Structure
**Tables identified from code analysis:**
- `workspaces`: Owner-based workspace model (src/types/index.ts:1-10)
- `connected_accounts`: Stores social account connections (src/types/index.ts:128-139)
  - Fields: id, workspace_id, platform (facebook|instagram), account_name, account_id, access_token, token_expires_at, status, created_at, updated_at
  - **CRITICAL**: access_token stored as plaintext
- `publish_logs`: Tracks publishing attempts (src/types/index.ts:141-151)
- `content`: User-created content with platform targeting (src/types/index.ts:19-33)
- `workspace_members`: Team collaboration with roles (viewer, editor, owner)

### User/Workspace Model
- **User**: Authenticated via Supabase, has profile (src/types/index.ts:12-17)
- **Workspace**: Owned by a user, can have multiple members (src/types/index.ts:1-10)
- **Permission System**: Role-based (owner, editor, viewer) in workspace_members table
- **Isolation**: Workspace-level data isolation enforced via requireWorkspaceOwner/requireWorkspaceAccess (src/lib/actions/auth.ts:17-72)

### Social Account Connection Architecture
**Meta Only (src/app/api/auth/meta/route.ts, src/app/api/auth/meta/callback/route.ts):**
- OAuth 2.0 flow with PKCE-like state validation
- CSRF protection via state parameter in cookies (src/app/api/auth/meta/route.ts:14-42)
- Redirect flow: `/api/auth/meta` -> Meta OAuth -> `/api/auth/meta/callback`
- Workspace context passed via cookies during auth flow
- User ownership validated in callback (src/app/api/auth/meta/callback/route.ts:32-40)

**Missing Platforms:**
- X/Twitter: No OAuth routes, no client library, no publishing logic
- TikTok: No OAuth routes, no client library, no publishing logic

### Publishing Workflow
**Queue System (src/lib/publishing/queue.ts):**
- Manual trigger via `publishSingleItem` (src/lib/actions/publishing.ts:130-230)
- Scheduled content fetched via `getPublishableContent` (src/lib/actions/publishing.ts:86-104)
- **No automated cron job found** - publishing appears to be manual or event-driven
- Token expiration checked before publishing (src/lib/publishing/queue.ts:41-44)
- Automatic token refresh attempted on failure (src/lib/publishing/queue.ts:76-93)

**Process Flow:**
1. User creates content with scheduled_at timestamp
2. Content status set to 'scheduled'
3. `getPublishableContent` queries for scheduled content due within last 7 days
4. `processPublishingQueue` processes each item sequentially
5. Platform-specific publish function called
6. Result logged to publish_logs table

### Queue/Background Jobs
- **Status: MISSING**
- No cron implementation found (src/app/api/cron/publish/route.ts does not exist)
- No background job queue (Redis, Bull, etc.)
- Publishing appears to be synchronous or manually triggered
- **Scalability Risk**: Sequential processing will bottleneck with volume

### Token Management
**Strengths:**
- Short-lived token exchange for long-lived tokens (src/lib/meta/oauth.ts:44-57)
- Token expiration tracking in database
- Automatic refresh on publish failure (src/lib/publishing/queue.ts:76-93)

**Weaknesses:**
- **CRITICAL**: Access tokens stored in plaintext (connected_accounts.access_token)
- No encryption at rest
- No refresh token storage (only access_token stored)
- revokeToken function exists but not called on disconnect (src/lib/meta/oauth.ts:70-80)
- Token revocation not implemented in disconnectAccount (src/lib/actions/publishing.ts:21-39)

### Permission System
**Strengths:**
- Workspace-level role enforcement (src/lib/actions/auth.ts:17-72)
- requireWorkspaceOwner used for sensitive operations
- requireWorkspaceAccess for read operations

**Weaknesses:**
- No platform-specific permission validation
- No check if user has permission to publish to specific connected account
- Connected accounts can be used by any workspace member with access
- No audit trail for permission changes

---

## Platform Integration Status

| Platform | OAuth | Publishing | Status |
|----------|-------|------------|--------|
| Meta (Facebook/Instagram) | Partial | Partial | WARNING |
| X/Twitter | Missing | Missing | MISSING |
| TikTok | Missing | Missing | MISSING |

---

## Meta Integration Audit

### OAuth Implementation
- **Status: PARTIAL**

**Files:**
- `src/lib/meta/oauth.ts` - Core OAuth functions
- `src/app/api/auth/meta/route.ts` - Authorization endpoint
- `src/app/api/auth/meta/callback/route.ts` - Callback handler

### Login/Connect Flow
**Implementation:**
1. User clicks connect in Settings (src/app/(dashboard)/settings/SettingsClient.tsx:80)
2. Redirect to `/api/auth/meta?workspace_id={id}&platform={platform}`
3. State generated and stored in cookies (src/app/api/auth/meta/route.ts:14-42)
4. Redirect to Meta OAuth URL with scopes

**Status: PASS** - Basic flow functional

### Callback Endpoints
**Implementation:**
- GET `/api/auth/meta/callback` (src/app/api/auth/meta/callback/route.ts:8-76)
- Validates state parameter (line 21-23)
- Exchanges code for short-lived token (line 45)
- Exchanges short-lived for long-lived token (line 47)
- Fetches user pages (line 49)
- Stores first account (line 58-65)

**Status: WARNING**
- Only stores first page/account (line 56)
- No handling of multiple pages
- No refresh token storage

### Redirect URLs
- **Configured**: `${request.nextUrl.origin}/api/auth/meta/callback`
- **Status: PASS** - Dynamic origin handling

### State Validation
- **Implementation**: CSRF state via cookies (src/app/api/auth/meta/route.ts:14,20-26)
- **Validation**: Compares returned state with stored (src/app/api/auth/meta/callback/route.ts:21-23)
- **Status: PASS**

### CSRF Protection
- **Status: PASS** - State parameter with cookie storage

### Access Token Handling
- **Storage**: Plaintext in Supabase connected_accounts table
- **Status: CRITICAL** - No encryption

### Refresh Token Handling
- **Implementation**: exchangeShortLivedForLongLived (src/lib/meta/oauth.ts:44-57)
- **Storage**: Only access_token stored, no refresh_token
- **Status: WARNING** - Cannot refresh without re-authentication

### Disconnect Flow
- **Implementation**: disconnectAccount (src/lib/actions/publishing.ts:21-39)
- **Deletes**: Database record only
- **Does NOT**: Call revokeToken, invalidate platform-side access
- **Status: CRITICAL** - Tokens remain valid on Meta side

### Scopes Requested
```
pages_show_list,pages_manage_posts,publish_video,instagram_basic,instagram_content_publish
```
**Status: WARNING**
- Missing `pages_read_engagement` for reading insights
- `publish_video` may not be needed for all use cases

### File Paths
| Component | Path | Lines |
|-----------|------|-------|
| OAuth functions | src/lib/meta/oauth.ts | 1-81 |
| Authorization endpoint | src/app/api/auth/meta/route.ts | 1-45 |
| Callback handler | src/app/api/auth/meta/callback/route.ts | 1-76 |
| Token exchange | src/lib/meta/oauth.ts | 27-42 |
| Token refresh | src/lib/meta/oauth.ts | 59-68 |
| Token revocation | src/lib/meta/oauth.ts | 70-80 |
| Account storage | src/lib/actions/publishing.ts | 232-247 |
| Account disconnect | src/lib/actions/publishing.ts | 21-39 |

---

## X/Twitter Integration Audit

### Status: MISSING

**Evidence of Missing Implementation:**
- No `src/lib/x/` or `src/lib/twitter/` directory
- No `/api/auth/x/` or `/api/auth/twitter/` routes
- No X/Twitter client library in package.json
- Platform referenced in UI only (src/components/PlatformSelector.tsx:6)
- Platform in types (src/types/index.ts:24,276)
- Character limit defined (src/lib/meta/errors.ts:149)

**Required for Compliance:**
- OAuth 2.0 PKCE flow
- API v2 endpoints
- tweet.read, tweet.write permissions
- users.read for profile access
- offline.access for refresh tokens

**Status: CRITICAL - Complete implementation needed**

---

## TikTok Integration Audit

### Status: MISSING

**Evidence of Missing Implementation:**
- No `src/lib/tiktok/` directory
- No `/api/auth/tiktok/` routes
- No TikTok client library in package.json
- Platform referenced in UI only (src/components/PlatformSelector.tsx:5)
- Platform in types (src/types/index.ts:24,276)
- Character limit defined (src/lib/meta/errors.ts:151)

**Required for Compliance:**
- OAuth flow with TikTok-specific scopes
- video.publish, video.upload permissions
- user.info.basic for profile access
- Business account verification

**Status: CRITICAL - Complete implementation needed**

---

## API Review

### Meta API

**Configuration:**
- API Version: v22.0 (configurable via META_API_VERSION env)
- Base URL: `https://graph.facebook.com/v22.0`

**Endpoints Used:**

| Endpoint | Method | Purpose | Status |
|----------|--------|---------|--------|
| `/oauth/access_token` | POST | Token exchange | PASS |
| `/oauth/access_token?grant_type=fb_exchange_token` | GET | Long-lived token | PASS |
| `/me/accounts` | GET | User pages | PASS |
| `/{page_id}` | GET | Page info + Instagram business account | PASS |
| `/{page_id}/photos` | POST | Upload photo | PASS |
| `/{page_id}/feed` | POST | Create post | PASS |
| `/{ig_account_id}/media` | POST | Create Instagram container | PASS |
| `/{ig_account_id}/media_publish` | POST | Publish Instagram media | PASS |
| `/{post_id}` | GET | Post status | PASS |
| `/{app_id}/permissions` | DELETE | Revoke token | UNUSED |

**Request Methods:**
- POST for create operations
- GET for read operations
- DELETE for revocation (unused)

**Payload Structure:**
- JSON body with access_token in payload (src/lib/meta/publish.ts:22,48-51,71-78)
- URL-encoded for OAuth (src/lib/meta/oauth.ts:30-34)

**Response Handling:**
- Success: JSON parsing with type assertions
- Error: Classified via parseMetaError (src/lib/meta/errors.ts:12-121)

**Error Handling:**
- Classified errors: token_expired, rate_limited, permission_error, content_too_long, duplicate, media_error, network_error, platform_unavailable, unknown
- Retry logic: Automatic retry on token_expired (src/lib/publishing/queue.ts:76-93)
- Network errors: Timeout after 30 seconds (src/lib/meta/errors.ts:123-128)

**Rate Limits:**
- **Detection**: Status code 429, error code 4, 17, 32 (src/lib/meta/errors.ts:13-21,64-72)
- **Handling**: Error classification, retryable flag set
- **Retry Strategy**: None - relies on queue reprocessing
- **Status: WARNING** - No exponential backoff, no jitter

**Failed Publishing Scenarios:**
1. Token expired: Automatic refresh retry (src/lib/publishing/queue.ts:76-93)
2. Rate limited: Returns error, no retry
3. Permission error: Returns error, no retry
4. Network error: Returns error, retryable flag set
5. Content too long: Returns error, not retryable

### X/Twitter API
**Status: NOT IMPLEMENTED**
- No API calls
- No endpoints defined
- No error handling

### TikTok API
**Status: NOT IMPLEMENTED**
- No API calls
- No endpoints defined
- No error handling

---

## Security Review

### Connected Social Account Storage
**Current Implementation:**
- Table: connected_accounts
- Fields: workspace_id, platform, account_name, account_id, access_token, token_expires_at, status
- **CRITICAL**: access_token stored as plaintext string

**Status: CRITICAL**

### Token Storage Security
**Issues:**
1. **Plaintext Storage**: Access tokens stored without encryption
2. **No Refresh Tokens**: Only access_token stored, no refresh_token
3. **Database Access**: Any Supabase admin can read all tokens
4. **No Key Rotation**: No mechanism for rotating encryption keys

**Required:**
- Encrypt access_token at rest (AES-256 or equivalent)
- Store refresh_token separately
- Implement key management system

### Encryption Requirements
**Current State:**
- No encryption implemented
- Sensitive data exposed in database

**Required for Compliance:**
- Access tokens: Encrypted at rest
- Refresh tokens: Encrypted at rest
- User data: Encrypted in transit (HTTPS - PASS)

### User Ownership Validation
**Current Implementation:**
- Workspace ownership checked in callback (src/app/api/auth/meta/callback/route.ts:32-40)
- requireWorkspaceOwner used for sensitive operations
- **PASS** for workspace-level validation

**Missing:**
- No validation that connected account belongs to authenticated user
- No check that user has permission to use specific connected account
- Connected accounts accessible by any workspace member

### Workspace Isolation
**Current Implementation:**
- Data queries filtered by workspace_id
- requireWorkspaceOwner/requireWorkspaceAccess enforce isolation
- **PASS** for basic isolation

**Risk:**
- Connected accounts not validated against workspace membership
- Publishing actions don't verify account ownership

### Permission Checks
**Current Implementation:**
- Role-based access control (owner, editor, viewer)
- Workspace-level permissions enforced
- **PASS** for workspace access

**Missing:**
- No platform-specific permissions
- No account-level permissions
- No granular permission system

### Sensitive Data Exposure
**Issues:**
1. **Access tokens in plaintext**: Visible to anyone with database access
2. **Tokens in logs**: Error messages may include token data
3. **No data masking**: Full tokens returned in API responses (potential)
4. **Environment variables**: App credentials in env, not secret manager

**Risk Level: CRITICAL**

### Identified Security Risks

| Risk | Severity | Location | Mitigation |
|------|----------|----------|------------|
| Plaintext token storage | CRITICAL | connected_accounts table | Encrypt tokens at rest |
| No token revocation on disconnect | HIGH | src/lib/actions/publishing.ts:21-39 | Call revokeToken on disconnect |
| Missing refresh token storage | HIGH | connected_accounts table | Add refresh_token column |
| No rate limiting | MEDIUM | All API routes | Implement rate limiting |
| No workspace permission for accounts | MEDIUM | Publishing flow | Validate account ownership |
| No input validation | MEDIUM | OAuth callback | Validate all inputs |
| Sequential queue processing | LOW | src/lib/publishing/queue.ts | Parallel processing |

---

## Required Application Pages

### Missing Pages

| Page | URL Path | Why Required | Recommended Content |
|------|----------|--------------|---------------------|
| Connected Accounts Management | `/settings/accounts` | Platform app review requires user control | List all connected accounts, disconnect options, connection status, permission explanations |
| Platform Permissions | `/settings/permissions` | Transparency for app review | Detailed explanation of each permission, why needed, how used |
| Data Deletion Request | `/data-deletion` | **EXISTS** but incomplete | Form for requesting data deletion, automated where possible |
| Privacy Policy | `/privacy` | **EXISTS** but needs platform-specific sections | Platform-specific data handling, third-party sharing |
| Terms of Service | `/terms` | **EXISTS** but needs publishing terms | Publishing permissions, user responsibilities, liability |
| Account Settings | `/settings/profile` | User control | Profile management, password change, connected accounts |
| Workspace Settings | `/workspace/[id]/settings` | Workspace-level control | Workspace-specific connected accounts, member permissions |

### Existing Pages Status

| Page | Path | Status | Issues |
|------|------|--------|--------|
| Privacy Policy | src/app/privacy/page.tsx | PARTIAL | Missing platform-specific data handling details |
| Terms of Service | src/app/terms/page.tsx | PARTIAL | Missing detailed publishing permissions |
| Data Deletion | src/app/data-deletion/page.tsx | PARTIAL | No automated deletion, email-only |
| Settings | src/app/(dashboard)/settings/page.tsx | PARTIAL | Only shows Meta accounts, no permission details |

---

## Required Application Text

### Privacy Policy Sections (Meta App Review Requirements)

**Add to src/app/privacy/page.tsx:**

```markdown
### Meta Platform Data

When you connect a Facebook Page or Instagram account, MarketOS receives and stores:
- Page/Account ID and name
- Access tokens required for publishing
- Page access tokens for managing content

We use these permissions for the following purposes:
- `pages_show_list`: Display your available Pages to connect
- `pages_manage_posts`: Create, edit, and delete posts on your Page
- `pages_read_engagement`: Read post insights and engagement metrics
- `publish_video`: Upload and publish videos to your Page
- `instagram_basic`: Access your Instagram Business account information
- `instagram_content_publish`: Publish content to your Instagram Business account

Your access tokens are stored securely and used only to perform publishing actions you initiate. We never post to your accounts without your explicit action.

### Data Shared with Social Platforms

When you publish content through MarketOS, the following data is transmitted to the respective platform:
- Post content (caption, text)
- Media files (images, videos)
- Scheduling information
- Your access token (for authentication)

This data becomes subject to the platform's own privacy policy and terms of service.
```

### Data Deletion Instructions

**Add to src/app/data-deletion/page.tsx:**

```markdown
### Automated Data Deletion

You can delete the following data automatically through your account settings:

1. **Connected Social Accounts**: Go to Settings > Publishing > Connected Accounts and click "Disconnect"
2. **Workspace Data**: As a workspace owner, you can delete your workspace which will remove all content and connected accounts
3. **Individual Content**: Delete posts, strategies, and media from their respective sections

### Manual Deletion Request

To request deletion of data not covered above, or to delete your entire account:

1. Send an email to support@marktos.online with the subject "Data Deletion Request"
2. Include your email address and workspace name
3. Specify what data you want deleted (account, workspaces, content, etc.)
4. We will process your request within 30 days

### Social Platform Token Revocation

When you disconnect a social account in MarketOS:
- We remove the access token from our database
- We request the platform to revoke our access
- You should also review and revoke access in your platform settings:
  - Facebook: Settings > Apps and Websites
  - Instagram: Settings > Security > Apps and Websites
  - X/Twitter: Settings > Security and account access > Apps
  - TikTok: Settings > Privacy > Authorized applications
```

### Social Account Connection Explanation

**Add to connection flow (create new component or add to SettingsClient.tsx):**

```markdown
### Connect Your Social Account

To publish content to {platform}, we need your permission to:

**For Facebook Pages:**
- View your Pages (to let you select which to connect)
- Manage your posts (to create and publish content)
- Publish videos (to upload video content)
- Access Instagram Business accounts linked to your Page

**For Instagram:**
- Access your Business account information
- Publish content to your Instagram profile

**For X/Twitter:**
- Read your profile information
- Create and delete tweets
- Access your account when you're offline

**For TikTok:**
- Access your basic profile information
- Upload and publish videos

We will only publish content when you explicitly initiate it. You can disconnect at any time from your Settings.

By connecting, you agree to our Terms of Service and Privacy Policy.
```

### Permission Usage Explanation

**For App Review Documentation:**

```markdown
### How MarketOS Uses Platform Permissions

#### Meta (Facebook & Instagram)

| Permission | Why We Need It | How It's Used |
|------------|----------------|---------------|
| `pages_show_list` | Display your available Pages | Shown in connection flow for selection |
| `pages_read_engagement` | Access post insights | Display engagement metrics in dashboard |
| `pages_manage_posts` | Create and manage posts | Publish scheduled content to your Page |
| `publish_video` | Upload video content | Publish video posts to your Page |
| `instagram_basic` | Access Instagram Business info | Display connected Instagram account details |
| `instagram_content_publish` | Publish to Instagram | Publish images and videos to Instagram |

#### X/Twitter

| Permission | Why We Need It | How It's Used |
|------------|----------------|---------------|
| `tweet.read` | Read your tweets | Verify publishing, show history |
| `tweet.write` | Create tweets | Publish scheduled content |
| `users.read` | Access profile info | Display your profile in settings |
| `offline.access` | Refresh access | Maintain connection without re-authentication |

#### TikTok

| Permission | Why We Need It | How It's Used |
|------------|----------------|---------------|
| `user.info.basic` | Access profile info | Display your profile in settings |
| `video.publish` | Publish videos | Publish scheduled video content |
| `video.upload` | Upload videos | Upload video files for publishing |
```

### User Consent Messages

**For OAuth Flow (add to callback or connection modal):**

```
You are connecting {account_name} ({platform}) to MarketOS.

MarketOS will be able to:
- Publish content to this account when you schedule it
- Access basic account information
- Manage posts and media

You can disconnect at any time from Settings > Publishing > Connected Accounts.

[Connect Account] [Cancel]
```

---

## Permissions Matrix

| Platform | Permission | Why Needed | Used In Code | Review Required |
|----------|------------|------------|---------------|-----------------|
| Meta | `pages_show_list` | Display available Pages for connection | src/lib/meta/accounts.ts:7-18 | YES - App Review |
| Meta | `pages_read_engagement` | Access post insights and metrics | NOT USED | YES - Add for analytics |
| Meta | `pages_manage_posts` | Create, edit, delete posts | src/lib/meta/publish.ts:38-93 | YES - App Review |
| Meta | `publish_video` | Upload and publish videos | src/lib/meta/publish.ts:16-36 | YES - App Review |
| Meta | `instagram_basic` | Access Instagram Business account info | src/lib/meta/accounts.ts:20-36 | YES - App Review |
| Meta | `instagram_content_publish` | Publish content to Instagram | src/lib/meta/publish.ts:95-143 | YES - App Review |
| X/Twitter | `tweet.read` | Read tweets for verification | NOT IMPLEMENTED | YES - App Review |
| X/Twitter | `tweet.write` | Create tweets | NOT IMPLEMENTED | YES - App Review |
| X/Twitter | `users.read` | Access user profile | NOT IMPLEMENTED | YES - App Review |
| X/Twitter | `offline.access` | Maintain connection | NOT IMPLEMENTED | YES - App Review |
| TikTok | `user.info.basic` | Access profile information | NOT IMPLEMENTED | YES - App Review |
| TikTok | `video.publish` | Publish videos | NOT IMPLEMENTED | YES - App Review |
| TikTok | `video.upload` | Upload video files | NOT IMPLEMENTED | YES - App Review |

---

## Missing Requirements

### Critical Priority

| What is Missing | Platform Affected | Why Required | Priority | Proposed Solution | Files to Change | Implementation Steps |
|-----------------|-------------------|--------------|----------|-------------------|------------------|---------------------|
| X/Twitter OAuth integration | X/Twitter | Enable X publishing | CRITICAL | Implement OAuth 2.0 PKCE flow | New: src/lib/x/oauth.ts, src/lib/x/client.ts, src/lib/x/publish.ts, src/app/api/auth/x/route.ts, src/app/api/auth/x/callback/route.ts | 1. Create X developer app, 2. Implement OAuth flow, 3. Add publishing logic, 4. Update types |
| TikTok OAuth integration | TikTok | Enable TikTok publishing | CRITICAL | Implement OAuth flow with TikTok | New: src/lib/tiktok/oauth.ts, src/lib/tiktok/client.ts, src/lib/tiktok/publish.ts, src/app/api/auth/tiktok/route.ts, src/app/api/auth/tiktok/callback/route.ts | 1. Create TikTok developer app, 2. Implement OAuth, 3. Add publishing, 4. Handle business verification |
| Token encryption | All platforms | Security compliance | CRITICAL | Encrypt tokens at rest | src/lib/actions/publishing.ts, src/types/index.ts, new encryption utility | 1. Add encryption library, 2. Create encrypt/decrypt utilities, 3. Update storeConnectedAccount, 4. Update getConnectedAccounts to decrypt |
| Token revocation on disconnect | Meta | Security best practice | CRITICAL | Call revokeToken when disconnecting | src/lib/actions/publishing.ts:21-39 | Add revokeToken call before database delete |
| Refresh token storage | Meta | Token management | HIGH | Store and use refresh tokens | src/lib/meta/oauth.ts, src/types/index.ts, src/lib/actions/publishing.ts | 1. Update exchangeShortLivedForLongLived to return refresh_token, 2. Add refresh_token column, 3. Use refresh_token in refresh flow |
| Rate limiting | All platforms | API compliance | HIGH | Implement rate limit handling | src/lib/meta/errors.ts, new rate limit utilities | 1. Add rate limit tracking, 2. Implement exponential backoff, 3. Add retry with jitter |
| Platform permission validation | All platforms | Security | HIGH | Validate user owns connected account | src/lib/actions/publishing.ts, src/lib/publishing/queue.ts | Add ownership check before publishing |

### High Priority

| What is Missing | Platform Affected | Why Required | Priority | Proposed Solution | Files to Change | Implementation Steps |
|-----------------|-------------------|--------------|----------|-------------------|------------------|---------------------|
| Automated publishing queue | All platforms | Scheduled publishing | HIGH | Implement cron job | New: src/app/api/cron/publish/route.ts, update src/lib/publishing/queue.ts | 1. Create Cloudflare scheduled trigger, 2. Implement queue processor, 3. Add locking for concurrent runs |
| Multiple account selection | Meta | User experience | HIGH | Allow selecting which page to connect | src/app/api/auth/meta/callback/route.ts:49-56 | Update to show page selection UI, store selected page |
| Platform-specific error handling | X/Twitter, TikTok | Robust publishing | HIGH | Add error classification | New: src/lib/x/errors.ts, src/lib/tiktok/errors.ts | Copy pattern from src/lib/meta/errors.ts |
| Content length validation | All platforms | Publishing compliance | HIGH | Validate before scheduling | src/lib/meta/errors.ts:145-164 | Already exists, verify used for all platforms |

### Medium Priority

| What is Missing | Platform Affected | Why Required | Priority | Proposed Solution | Files to Change | Implementation Steps |
|-----------------|-------------------|--------------|----------|-------------------|------------------|---------------------|
| Connected accounts page | All platforms | User control | MEDIUM | Dedicated management page | New: src/app/(dashboard)/settings/accounts/page.tsx | Create page with connect/disconnect/reconnect for all platforms |
| Permission explanation page | All platforms | App review compliance | MEDIUM | Detailed permission info | New: src/app/(dashboard)/settings/permissions/page.tsx | Create page explaining each permission |
| Workspace-level account access | All platforms | Security | MEDIUM | Restrict accounts to workspace | src/lib/actions/publishing.ts | Add workspace_id validation when using accounts |
| Publishing history filtering | All platforms | User experience | MEDIUM | Filter by platform, date, status | src/app/(dashboard)/settings/SettingsClient.tsx:396-441 | Add filter controls to publishing history |
| Token expiration warnings | Meta | User experience | MEDIUM | Notify before expiration | src/app/(dashboard)/settings/SettingsClient.tsx:344-353 | Add warning when token expires soon |

### Low Priority

| What is Missing | Platform Affected | Why Required | Priority | Proposed Solution | Files to Change | Implementation Steps |
|-----------------|-------------------|--------------|----------|-------------------|------------------|---------------------|
| Parallel queue processing | All platforms | Performance | LOW | Process multiple items concurrently | src/lib/publishing/queue.ts | Use Promise.all for independent items |
| Batch API calls | Meta | Performance | LOW | Reduce API calls | src/lib/meta/accounts.ts | Combine getUserPages and getPageInstagramAccount |
| Analytics for publishing | All platforms | User insights | LOW | Track success rates, errors | New: analytics tracking | Add metrics collection and dashboard |
| Webhook support | All platforms | Real-time updates | LOW | Receive platform webhooks | New: src/app/api/webhooks/route.ts | Implement webhook endpoints for each platform |

---

## Implementation Roadmap

### Phase 1: Blocking Issues Before Platform Approval (Weeks 1-4)

**Goal: Achieve minimum compliance for app review submissions**

| Task | Platform | Files Affected | Expected Result |
|------|----------|----------------|-----------------|
| Implement X/Twitter OAuth 2.0 PKCE flow | X/Twitter | New: src/lib/x/oauth.ts, src/lib/x/client.ts, src/app/api/auth/x/route.ts, src/app/api/auth/x/callback/route.ts | Functional X connection flow |
| Implement X/Twitter publishing | X/Twitter | New: src/lib/x/publish.ts, update src/lib/publishing/queue.ts | Ability to publish tweets |
| Implement TikTok OAuth flow | TikTok | New: src/lib/tiktok/oauth.ts, src/lib/tiktok/client.ts, src/app/api/auth/tiktok/route.ts, src/app/api/auth/tiktok/callback/route.ts | Functional TikTok connection flow |
| Implement TikTok publishing | TikTok | New: src/lib/tiktok/publish.ts, update src/lib/publishing/queue.ts | Ability to publish videos |
| Encrypt access tokens at rest | All | src/lib/actions/publishing.ts, src/types/index.ts, new: src/lib/crypto.ts | Tokens stored encrypted in database |
| Call token revocation on disconnect | Meta | src/lib/actions/publishing.ts:21-39 | Tokens invalidated on platform when disconnected |
| Store refresh tokens | Meta | src/lib/meta/oauth.ts, src/types/index.ts, src/lib/actions/publishing.ts | Automatic token refresh without re-auth |
| Create Privacy Policy additions | All | src/app/privacy/page.tsx | Platform-specific data handling documented |
| Create Terms of Service additions | All | src/app/terms/page.tsx | Publishing permissions documented |
| Create Data Deletion page | All | src/app/data-deletion/page.tsx | Automated and manual deletion options |

**Phase 1 Completion Criteria:**
- All three platforms have functional OAuth flows
- All three platforms can publish content
- Tokens are encrypted at rest
- Required legal pages exist with platform-specific content
- Token revocation implemented

### Phase 2: Security and Architecture Improvements (Weeks 5-8)

**Goal: Production-ready security and reliability**

| Task | Platform | Files Affected | Expected Result |
|------|----------|----------------|-----------------|
| Implement rate limiting with exponential backoff | All | src/lib/meta/errors.ts, new: src/lib/rate-limit.ts | Graceful handling of rate limits |
| Add platform permission validation | All | src/lib/actions/publishing.ts, src/lib/publishing/queue.ts | Users can only use their own connected accounts |
| Create dedicated Connected Accounts page | All | New: src/app/(dashboard)/settings/accounts/page.tsx | Centralized account management |
| Create Permission Explanation page | All | New: src/app/(dashboard)/settings/permissions/page.tsx | Transparency for app review |
| Add multiple account selection in Meta callback | Meta | src/app/api/auth/meta/callback/route.ts | Users can choose which page to connect |
| Implement automated publishing queue with cron | All | New: src/app/api/cron/publish/route.ts, update src/lib/publishing/queue.ts | Scheduled content publishes automatically |
| Add token expiration warnings | Meta | src/app/(dashboard)/settings/SettingsClient.tsx | Users notified before tokens expire |
| Add platform-specific error handling | X/Twitter, TikTok | New: src/lib/x/errors.ts, src/lib/tiktok/errors.ts | Consistent error classification |
| Implement workspace-level account access control | All | src/lib/actions/publishing.ts | Accounts restricted to workspace members |

**Phase 2 Completion Criteria:**
- Rate limiting handled gracefully
- Permission validation prevents unauthorized access
- Automated publishing works
- Users have clear account management interface

### Phase 3: Production Scaling Improvements (Weeks 9-12)

**Goal: Scale for production use**

| Task | Platform | Files Affected | Expected Result |
|------|----------|----------------|-----------------|
| Parallel queue processing | All | src/lib/publishing/queue.ts | Faster processing of scheduled content |
| Batch API calls for account fetching | Meta | src/lib/meta/accounts.ts | Reduced API calls |
| Implement webhook support | All | New: src/app/api/webhooks/route.ts | Real-time publishing status updates |
| Add publishing analytics | All | New: analytics components | Users can see publishing success rates |
| Optimize content length validation | All | src/lib/meta/errors.ts | Client-side validation before submission |
| Add concurrent publishing limits | All | src/lib/publishing/queue.ts | Prevent API rate limit issues |
| Implement retry queue for failed items | All | src/lib/publishing/queue.ts | Failed items retry automatically |
| Add publishing notifications | All | New: notification system | Users notified of publishing results |

**Phase 3 Completion Criteria:**
- System handles concurrent publishing efficiently
- Users receive timely notifications
- Analytics provide insights into publishing performance
- System is resilient to failures

---

*Report generated on: August 6, 2026*
*Codebase analyzed: MarketOS SaaS application*
*Platforms audited: Meta (Facebook/Instagram), X/Twitter, TikTok*
