# Phase 5: TikTok Integration

## Phase Goal
Implement complete TikTok integration, including OAuth flow, token management, and video publishing capabilities. This enables users to connect TikTok accounts and publish videos through MarketOS.

## Scope
- Implement TikTok OAuth flow (Login Kit)
- Create TikTok API client for video publishing
- Add TikTok-specific error handling
- Extend connected accounts storage for TikTok
- Extend publishing queue for TikTok
- Add TikTok to the connection UI
- Add TikTok-specific content validation
- Handle TikTok business verification requirements

---

## Tasks

### Task 1: Create TikTok Developer App
- **Description**: Register a new app in the TikTok Developer Portal. Configure the app with the correct callback URL (`https://www.marktos.online/api/auth/tiktok/callback`), app name, and description. Note the Client Key and Client Secret. Apply for the required permissions (video.publish, video.upload, user.info.basic).
- **Why it is needed**: Required to obtain OAuth credentials for TikTok integration.
- **Priority**: CRITICAL
- **Files that will be created/modified**: None (TikTok Developer Portal configuration)
- **Dependencies**: None

### Task 2: Implement TikTok OAuth Flow (Login Kit)
- **Description**: Create the OAuth flow for TikTok using TikTok Login Kit. Implement authorization endpoint, callback handler, state validation, and token exchange. TikTok uses a slightly different flow than Meta, so follow their official documentation.
- **Why it is needed**: Core authentication flow for connecting TikTok accounts.
- **Priority**: CRITICAL
- **Files that will be created/modified**:
  - `src/lib/tiktok/oauth.ts` (new) — authorization URL, token exchange, refresh
  - `src/app/api/auth/tiktok/route.ts` (new) — GET endpoint to start OAuth flow
  - `src/app/api/auth/tiktok/callback/route.ts` (new) — GET callback to handle OAuth response
- **Dependencies**: Task 1 (TikTok Developer App credentials)

### Task 3: Create TikTok API Client
- **Description**: Implement the TikTok API client for publishing videos. Include functions for uploading videos, creating video posts, and fetching user profile info. TikTok's publishing API requires a multi-step process: upload video, then publish.
- **Why it is needed**: Core publishing functionality for TikTok.
- **Priority**: CRITICAL
- **Files that will be created/modified**:
  - `src/lib/tiktok/client.ts` (new) — uploadVideo, publishVideo, getUserProfile
  - `src/lib/tiktok/types.ts` (new) — TikTok-specific types (VideoResponse, UserProfile, etc.)
- **Dependencies**: Task 2 (OAuth flow)

### Task 4: Add TikTok-Specific Error Handling
- **Description**: Create error classification for TikTok API errors, mirroring the Meta error handling. Classify rate limits, authentication errors, content violations, and business verification errors.
- **Why it is needed**: Consistent error handling across all platforms.
- **Priority**: HIGH
- **Files that will be created/modified**:
  - `src/lib/tiktok/errors.ts` (new) — error classification and parsing
- **Dependencies**: Task 3 (TikTok API client)

### Task 5: Extend Connected Accounts Storage for TikTok
- **Description**: Update the `connected_accounts` table and types to support TikTok accounts. Add 'tiktok' to the platform enum and ensure the publishing queue can handle TikTok accounts.
- **Why it is needed**: Store TikTok connected accounts alongside Meta and X accounts.
- **Priority**: CRITICAL
- **Files that will be created/modified**:
  - Supabase migration: update `connected_accounts.platform` enum to include 'tiktok'
  - `src/types/index.ts` — update `Platform` type and `ConnectedAccount` interface
- **Dependencies**: Task 2 (OAuth flow)

### Task 6: Extend Publishing Queue for TikTok
- **Description**: Update the publishing queue to support TikTok accounts. Modify `getConnectedAccount` to handle 'tiktok' platform and call the TikTok publishing functions. Note: TikTok video publishing is asynchronous and may require polling for completion status.
- **Why it is needed**: Enable scheduled publishing to TikTok.
- **Priority**: CRITICAL
- **Files that will be created/modified**:
  - `src/lib/publishing/queue.ts` — add TikTok platform handling
  - `src/lib/actions/publishing.ts` — update publishing logic for TikTok
- **Dependencies**: Task 3 (TikTok API client), Task 5 (storage)

### Task 7: Add TikTok to Connection UI
- **Description**: Update the Settings UI to allow users to connect TikTok accounts. Add TikTok to the platform selector and update the connection flow.
- **Why it is needed**: Users need a way to connect their TikTok accounts.
- **Priority**: HIGH
- **Files that will be created/modified**:
  - `src/app/(dashboard)/settings/SettingsClient.tsx` — add TikTok platform option
  - `src/app/(dashboard)/settings/accounts/page.tsx` — display TikTok accounts
- **Dependencies**: Task 2 (OAuth flow)

### Task 8: Add TikTok-Specific Content Validation
- **Description**: Add TikTok-specific validation to the content length validator. TikTok has a 2200-character caption limit and specific video requirements (aspect ratio, duration, file size).
- **Why it is needed**: Prevent publishing failures due to content that doesn't meet TikTok's requirements.
- **Priority**: MEDIUM
- **Files that will be created/modified**:
  - `src/lib/tiktok/errors.ts` — add TikTok content limits
  - Content creation components — integrate TikTok validation
- **Dependencies**: Task 4 (error handling)

### Task 9: Handle TikTok Business Verification
- **Description**: Implement logic to check if a TikTok account is a Business Account (required for API access). If not, guide the user through the verification process or show a clear error message.
- **Why it is needed**: TikTok API requires Business Accounts for publishing. Users need clear guidance if their account isn't verified.
- **Priority**: HIGH
- **Files that will be created/modified**:
  - `src/lib/tiktok/client.ts` — add business account verification check
  - `src/app/(dashboard)/settings/accounts/page.tsx` — display verification status and guidance
- **Dependencies**: Task 3 (TikTok API client)

### Task 10: Update Legal Pages for TikTok
- **Description**: Add TikTok-specific sections to the Privacy Policy and Terms of Service, explaining what data is collected, how it's used, and the permissions required.
- **Why it is needed**: TikTok Developer Review requires clear disclosure of data usage.
- **Priority**: HIGH
- **Files that will be created/modified**:
  - `src/app/privacy/page.tsx` — add TikTok Platform Data section
  - `src/app/terms/page.tsx` — add TikTok-specific terms
- **Dependencies**: None

---

## Expected Result After Completion
- Users can connect TikTok accounts via OAuth flow
- Connected TikTok accounts appear in Settings with status and actions
- Scheduled video content can be published to TikTok automatically
- TikTok-specific content validation prevents publishing failures
- TikTok errors are handled consistently with other platforms
- Legal pages include TikTok-specific data handling and permissions
- TikTok appears in all platform selectors
- Business account verification is checked and users are guided if needed

---

## Testing Plan

### Manual Tests
1. **OAuth Flow Test**
   - Click "Connect TikTok" in Settings
   - Complete the TikTok OAuth flow
   - Verify redirect to `/api/auth/tiktok/callback` works
   - Verify the account appears in Connected Accounts

2. **Business Account Verification Test**
   - Attempt to connect a non-Business TikTok account
   - Verify a clear error message appears guiding the user to verify their account

3. **Publishing Test**
   - Connect a verified TikTok Business account
   - Create video content with platform = 'tiktok'
   - Schedule it for immediate publishing
   - Trigger the cron or manual publish
   - Verify the video appears on TikTok

4. **Content Validation Test**
   - Create content with a caption exceeding 2200 characters
   - Attempt to schedule it for TikTok
   - Verify an error appears

5. **Error Handling Test**
   - Disconnect the TikTok account
   - Attempt to publish scheduled content
   - Verify a clear error appears

6. **Token Refresh Test**
   - Connect a TikTok account
   - Wait for the token to expire (or simulate expiration)
   - Attempt to publish
   - Verify the system refreshes the token and publishes successfully

### Automated Tests
- Unit test: TikTok OAuth URL generation
- Unit test: TikTok token exchange
- Integration test: TikTok OAuth flow with mock responses
- Integration test: TikTok publishing (mock video upload)
- Unit test: TikTok content validation
- Unit test: Business account verification check

### Acceptance Criteria
- [ ] TikTok OAuth flow completes successfully
- [ ] TikTok accounts are stored and displayed correctly
- [ ] Business account verification is checked
- [ ] Scheduled video content publishes to TikTok
- [ ] TikTok content validation works
- [ ] TikTok errors are handled gracefully
- [ ] Legal pages include TikTok-specific content
- [ ] TikTok appears in all platform selectors

---

## Risks
- **TikTok API Access**: TikTok may require business verification and approval for API access. Mitigation: Apply for access early and monitor the approval process.
- **OAuth Flow Complexity**: TikTok's OAuth flow may differ from Meta's. Mitigation: Follow TikTok's official documentation closely.
- **Video Upload Complexity**: TikTok's video upload is multi-step and asynchronous. Mitigation: Implement proper polling and error handling.
- **Business Verification Requirement**: Users may not have Business Accounts. Mitigation: Provide clear guidance and error messages.
- **Rate Limits**: TikTok has strict rate limits. Mitigation: Implement rate limiting (from Phase 2) and respect TikTok's limits.
- **Content Requirements**: TikTok has specific video requirements. Mitigation: Validate content thoroughly before upload.

---

## Deployment Checklist
- [ ] TikTok Developer App created with correct callback URL
- [ ] TikTok Client Key and Client Secret set in Cloudflare Workers Secrets (`TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET`)
- [ ] Deploy TikTok OAuth flow (routes and utilities)
- [ ] Deploy TikTok API client
- [ ] Deploy TikTok error handling
- [ ] Run database migration for TikTok platform support
- [ ] Deploy publishing queue updates for TikTok
- [ ] Deploy TikTok connection UI
- [ ] Deploy TikTok content validation
- [ ] Deploy Business Account verification
- [ ] Update legal pages with TikTok-specific content
- [ ] Test OAuth flow in staging
- [ ] Test publishing to TikTok in staging (with verified Business Account)
- [ ] Verify all acceptance criteria in production