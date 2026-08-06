# Phase 4: X/Twitter Integration

## Phase Goal
Implement complete X/Twitter (formerly Twitter) integration, including OAuth 2.0 PKCE flow, token management, and publishing capabilities. This enables users to connect X accounts and publish tweets through MarketOS.

## Scope
- Implement X OAuth 2.0 PKCE flow
- Create X API client for publishing
- Add X-specific error handling
- Extend connected accounts storage for X
- Extend publishing queue for X
- Add X to the connection UI
- Add X-specific content validation

---

## Tasks

### Task 1: Create X Developer App
- **Description**: Register a new app in the X Developer Portal. Configure the app with the correct callback URL (`https://www.marktos.online/api/auth/x/callback`), app name, and description. Note the Client ID and Client Secret.
- **Why it is needed**: Required to obtain OAuth credentials for X integration.
- **Priority**: CRITICAL
- **Files that will be created/modified**: None (X Developer Portal configuration)
- **Dependencies**: None

### Task 2: Implement X OAuth 2.0 PKCE Flow
- **Description**: Create the OAuth flow for X, following the PKCE pattern used for Meta. Implement authorization endpoint, callback handler, state validation, and token exchange.
- **Why it is needed**: Core authentication flow for connecting X accounts.
- **Priority**: CRITICAL
- **Files that will be created/modified**:
  - `src/lib/x/oauth.ts` (new) — authorization URL, token exchange, refresh
  - `src/app/api/auth/x/route.ts` (new) — GET endpoint to start OAuth flow
  - `src/app/api/auth/x/callback/route.ts` (new) — GET callback to handle OAuth response
- **Dependencies**: Task 1 (X Developer App credentials)

### Task 3: Create X API Client
- **Description**: Implement the X API v2 client for publishing tweets. Include functions for creating tweets, handling media uploads (if needed), and fetching user profile info.
- **Why it is needed**: Core publishing functionality for X.
- **Priority**: CRITICAL
- **Files that will be created/modified**:
  - `src/lib/x/client.ts` (new) — publishTweet, uploadMedia, getUserProfile
  - `src/lib/x/types.ts` (new) — X-specific types (TweetResponse, UserProfile, etc.)
- **Dependencies**: Task 2 (OAuth flow)

### Task 4: Add X-Specific Error Handling
- **Description**: Create error classification for X API errors, mirroring the Meta error handling. Classify rate limits, authentication errors, content violations, etc.
- **Why it is needed**: Consistent error handling across all platforms.
- **Priority**: HIGH
- **Files that will be created/modified**:
  - `src/lib/x/errors.ts` (new) — error classification and parsing
- **Dependencies**: Task 3 (X API client)

### Task 5: Extend Connected Accounts Storage for X
- **Description**: Update the `connected_accounts` table and types to support X accounts. Add 'x' to the platform enum and ensure the publishing queue can handle X accounts.
- **Why it is needed**: Store X connected accounts alongside Meta accounts.
- **Priority**: CRITICAL
- **Files that will be created/modified**:
  - Supabase migration: update `connected_accounts.platform` enum to include 'x'
  - `src/types/index.ts` — update `Platform` type and `ConnectedAccount` interface
- **Dependencies**: Task 2 (OAuth flow)

### Task 6: Extend Publishing Queue for X
- **Description**: Update the publishing queue to support X accounts. Modify `getConnectedAccount` to handle 'x' platform and call the X publishing functions.
- **Why it is needed**: Enable scheduled publishing to X.
- **Priority**: CRITICAL
- **Files that will be created/modified**:
  - `src/lib/publishing/queue.ts` — add X platform handling
  - `src/lib/actions/publishing.ts` — update publishing logic for X
- **Dependencies**: Task 3 (X API client), Task 5 (storage)

### Task 7: Add X to Connection UI
- **Description**: Update the Settings UI to allow users to connect X accounts. Add X to the platform selector and update the connection flow.
- **Why it is needed**: Users need a way to connect their X accounts.
- **Priority**: HIGH
- **Files that will be created/modified**:
  - `src/app/(dashboard)/settings/SettingsClient.tsx` — add X platform option
  - `src/app/(dashboard)/settings/accounts/page.tsx` — display X accounts
- **Dependencies**: Task 2 (OAuth flow)

### Task 8: Add X-Specific Content Validation
- **Description**: Add X-specific character limits and validation to the content length validator. X tweets have a 280-character limit (or 10,000 for long tweets if enabled).
- **Why it is needed**: Prevent publishing failures due to content that exceeds X's limits.
- **Priority**: MEDIUM
- **Files that will be created/modified**:
  - `src/lib/x/errors.ts` — add X character limits
  - Content creation components — integrate X validation
- **Dependencies**: Task 4 (error handling)

### Task 9: Add X to Platform Selector
- **Description**: Ensure X appears in all platform selectors throughout the app (content creation, calendar, etc.).
- **Why it is needed**: Consistent UX for X platform support.
- **Priority**: LOW
- **Files that will be created/modified**:
  - `src/components/PlatformSelector.tsx` — already includes 'x'
  - Other platform selectors in the app — verify and add if missing
- **Dependencies**: None

### Task 10: Update Legal Pages for X
- **Description**: Add X-specific sections to the Privacy Policy and Terms of Service, explaining what data is collected, how it's used, and the permissions required.
- **Why it is needed**: X Developer Review requires clear disclosure of data usage.
- **Priority**: HIGH
- **Files that will be created/modified**:
  - `src/app/privacy/page.tsx` — add X Platform Data section
  - `src/app/terms/page.tsx` — add X-specific terms
- **Dependencies**: None

---

## Expected Result After Completion
- Users can connect X accounts via OAuth 2.0 PKCE flow
- Connected X accounts appear in Settings with status and actions
- Scheduled content can be published to X automatically
- X-specific content validation prevents publishing failures
- X errors are handled consistently with other platforms
- Legal pages include X-specific data handling and permissions
- X appears in all platform selectors

---

## Testing Plan

### Manual Tests
1. **OAuth Flow Test**
   - Click "Connect X" in Settings
   - Complete the X OAuth flow
   - Verify redirect to `/api/auth/x/callback` works
   - Verify the account appears in Connected Accounts

2. **Publishing Test**
   - Connect an X account
   - Create content with platform = 'x'
   - Schedule it for immediate publishing
   - Trigger the cron or manual publish
   - Verify the tweet appears on X

3. **Content Validation Test**
   - Create content with a caption exceeding 280 characters
   - Attempt to schedule it for X
   - Verify an error appears

4. **Error Handling Test**
   - Disconnect the X account
   - Attempt to publish scheduled content
   - Verify a clear error appears

5. **Token Refresh Test**
   - Connect an X account
   - Wait for the token to expire (or simulate expiration)
   - Attempt to publish
   - Verify the system refreshes the token and publishes successfully

### Automated Tests
- Unit test: X OAuth URL generation
- Unit test: X token exchange
- Integration test: X OAuth flow with mock responses
- Integration test: X publishing
- Unit test: X content validation

### Acceptance Criteria
- [ ] X OAuth flow completes successfully
- [ ] X accounts are stored and displayed correctly
- [ ] Scheduled content publishes to X
- [ ] X content validation works
- [ ] X errors are handled gracefully
- [ ] Legal pages include X-specific content
- [ ] X appears in all platform selectors

---

## Risks
- **X API Access**: X may require Elevated or Academic access for certain endpoints. Mitigation: Apply for the appropriate access level and monitor X's developer program changes.
- **OAuth Flow Changes**: X may change their OAuth flow. Mitigation: Follow X's official documentation and use the latest API version.
- **Rate Limits**: X has strict rate limits. Mitigation: Implement rate limiting (from Phase 2) and respect X's limits.
- **Token Expiration**: X tokens may have different expiration behavior. Mitigation: Test token refresh thoroughly.
- **Content Limits**: X's character limits may change. Mitigation: Make limits configurable.

---

## Deployment Checklist
- [ ] X Developer App created with correct callback URL
- [ ] X Client ID and Client Secret set in Cloudflare Workers Secrets (`X_CLIENT_ID`, `X_CLIENT_SECRET`)
- [ ] Deploy X OAuth flow (routes and utilities)
- [ ] Deploy X API client
- [ ] Deploy X error handling
- [ ] Run database migration for X platform support
- [ ] Deploy publishing queue updates for X
- [ ] Deploy X connection UI
- [ ] Deploy X content validation
- [ ] Update legal pages with X-specific content
- [ ] Test OAuth flow in staging
- [ ] Test publishing to X in staging
- [ ] Verify all acceptance criteria in production