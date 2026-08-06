# Phase 2: Security Improvements

## Phase Goal
Strengthen the security posture of the entire platform. This phase addresses critical vulnerabilities identified in the audit and implements best practices for token management, access control, and data protection across all platforms.

## Scope
- Implement rate limiting and retry logic for all platform APIs
- Add platform-specific permission validation for connected accounts
- Create centralized connected accounts management UI
- Add token expiration warnings
- Implement workspace-level account access control
- Add platform-specific error handling for X/Twitter and TikTok (preparatory)

---

## Tasks

### Task 1: Implement Rate Limiting with Exponential Backoff
- **Description**: Add a rate limiting utility that tracks API calls per platform and implements exponential backoff with jitter for retries. Integrate with existing error classification in `src/lib/meta/errors.ts`.
- **Why it is needed**: Meta and other platforms enforce rate limits. Without proper handling, the system will fail unpredictably. Meta's Graph API has strict limits (e.g., 200 calls/15 min per token).
- **Priority**: HIGH
- **Files that will be created/modified**:
  - `src/lib/rate-limit.ts` (new) — rate limit tracking and backoff utilities
  - `src/lib/meta/errors.ts` — integrate rate limit detection with retry logic
  - `src/lib/meta/client.ts` — wrap API calls with rate limit handling
- **Dependencies**: None

### Task 2: Add Platform-Specific Permission Validation
- **Description**: Before publishing, verify that the authenticated user owns the connected account being used and has permission to publish to it. Add a check in the publishing queue and single-item publishing.
- **Why it is needed**: Security best practice. Currently, any workspace member can use any connected account in the workspace. This prevents unauthorized use of connected accounts.
- **Priority**: HIGH
- **Files that will be created/modified**:
  - `src/lib/publishing/queue.ts` — add ownership validation before publishing
  - `src/lib/actions/publishing.ts` — add validation in `publishSingleItem`
- **Dependencies**: None

### Task 3: Create Connected Accounts Management Page
- **Description**: Build a dedicated page for managing all connected social accounts across all platforms. Allow users to view, disconnect, reconnect, and see token expiration status for each account.
- **Why it is needed**: Centralized management improves user experience and transparency. Required for platform app reviews to demonstrate user control.
- **Priority**: HIGH
- **Files that will be created/modified**:
  - `src/app/(dashboard)/settings/accounts/page.tsx` (new) — connected accounts list, status, actions
  - `src/app/(dashboard)/settings/SettingsClient.tsx` — update to link to the new page
- **Dependencies**: None

### Task 4: Add Token Expiration Warnings
- **Description**: Display a warning in the UI when a connected account's token is nearing expiration (e.g., within 7 days). Add a "Reconnect" button that triggers the OAuth flow again to refresh the token.
- **Why it is needed**: Proactive notification prevents publishing failures due to expired tokens. Improves user experience and reduces support requests.
- **Priority**: MEDIUM
- **Files that will be created/modified**:
  - `src/app/(dashboard)/settings/accounts/page.tsx` — add expiration warning and reconnect button
  - `src/app/(dashboard)/settings/SettingsClient.tsx` — add expiration warning to existing account cards
- **Dependencies**: Task 3 (Connected Accounts Management Page)

### Task 5: Implement Workspace-Level Account Access Control
- **Description**: Ensure that connected accounts are scoped to their workspace and cannot be accessed by other workspaces. Add validation in all publishing paths to confirm the account's workspace matches the content's workspace.
- **Why it is needed**: Prevents cross-workspace token misuse. Critical for multi-tenant security.
- **Priority**: HIGH
- **Files that will be created/modified**:
  - `src/lib/publishing/queue.ts` — add workspace validation
  - `src/lib/actions/publishing.ts` — add workspace validation in `getConnectedAccounts` and publishing functions
- **Dependencies**: None

### Task 6: Add Platform-Specific Error Handling for X/Twitter
- **Description**: Create an error classification utility for X/Twitter API errors, mirroring the existing Meta error handling. Classify errors like rate limits, authentication failures, and content violations.
- **Why it is needed**: Preparatory work for X/Twitter integration. Ensures consistent error handling across all platforms.
- **Priority**: MEDIUM
- **Files that will be created/modified**:
  - `src/lib/x/errors.ts` (new) — error classification for X API
- **Dependencies**: None

### Task 7: Add Platform-Specific Error Handling for TikTok
- **Description**: Create an error classification utility for TikTok API errors, mirroring the existing Meta error handling.
- **Why it is needed**: Preparatory work for TikTok integration. Ensures consistent error handling across all platforms.
- **Priority**: MEDIUM
- **Files that will be created/modified**:
  - `src/lib/tiktok/errors.ts` (new) — error classification for TikTok API
- **Dependencies**: None

### Task 8: Add Input Validation for OAuth Callback
- **Description**: Validate all query parameters in the OAuth callback routes (state, code, error) for type, length, and format. Reject malformed requests early.
- **Why it is needed**: Prevents injection attacks and malformed data from reaching the token exchange logic.
- **Priority**: MEDIUM
- **Files that will be created/modified**:
  - `src/app/api/auth/meta/callback/route.ts` — add input validation
- **Dependencies**: None

---

## Expected Result After Completion
- All platform API calls respect rate limits with exponential backoff
- Users cannot publish using connected accounts they don't own
- Centralized page for managing all connected accounts with status and actions
- Users receive warnings before tokens expire
- Connected accounts are properly scoped to workspaces
- Error handling is consistent across all platforms
- Input validation prevents malformed OAuth callback requests

---

## Testing Plan

### Manual Tests
1. **Rate Limiting Test**
   - Trigger rapid successive publishing requests
   - Verify the system backs off and retries appropriately
   - Verify no unhandled errors occur

2. **Permission Validation Test**
   - As User A, connect a Facebook Page in Workspace A
   - As User B in Workspace B, attempt to publish using Workspace A's account
   - Verify the request is rejected with a clear error

3. **Connected Accounts Page Test**
   - Connect multiple accounts (Facebook, Instagram)
   - Visit the new Connected Accounts page
   - Verify all accounts are listed with correct names, platforms, and status
   - Verify disconnect and reconnect buttons work

4. **Token Expiration Warning Test**
   - Manually set a token's `token_expires_at` to a date 5 days in the future
   - Refresh the Settings page
   - Verify a warning appears for that account

5. **Workspace Isolation Test**
   - Connect a Facebook Page in Workspace A
   - Create content in Workspace B targeting Facebook
   - Attempt to publish
   - Verify the request fails with a clear workspace isolation error

### Automated Tests
- Unit test: rate limit tracking and backoff calculation
- Unit test: permission validation logic
- Integration test: connected accounts page renders correctly
- Integration test: token expiration warning logic
- Integration test: workspace isolation validation

### Acceptance Criteria
- [ ] Rate limiting with exponential backoff is implemented and tested
- [ ] Permission validation prevents unauthorized account usage
- [ ] Connected Accounts Management page is functional
- [ ] Token expiration warnings appear correctly
- [ ] Workspace-level account access control is enforced
- [ ] Error handling utilities exist for X/Twitter and TikTok
- [ ] OAuth callback input validation is in place

---

## Risks
- **Rate Limit False Positives**: Overly aggressive rate limiting may block legitimate requests. Mitigation: Use platform-specific limits and allow configuration.
- **Performance Overhead**: Additional validation checks may impact performance. Mitigation: Optimize queries and cache validation results.
- **Token Expiration Edge Cases**: Timezone differences may cause incorrect warnings. Mitigation: Use UTC for all date comparisons.
- **Workspace Isolation Complexity**: Multi-workspace scenarios may have edge cases. Mitigation: Thoroughly test with shared users across workspaces.

---

## Deployment Checklist
- [ ] Deploy rate limiting and error handling utilities
- [ ] Deploy permission validation in publishing paths
- [ ] Deploy Connected Accounts Management page
- [ ] Deploy token expiration warning UI
- [ ] Deploy workspace isolation validation
- [ ] Test all security features in staging
- [ ] Verify no regressions in existing publishing flow
- [ ] Update documentation with new security features