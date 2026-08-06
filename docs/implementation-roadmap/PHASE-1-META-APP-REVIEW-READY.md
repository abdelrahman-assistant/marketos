# Phase 1: Meta App Review Ready

## Phase Goal
Achieve minimum compliance for Meta (Facebook/Instagram) App Review submission. This phase focuses on fixing critical security issues and ensuring the Meta integration meets Facebook's platform policy requirements.

## Scope
- Fix critical security vulnerabilities in Meta OAuth flow
- Implement token encryption at rest
- Add token revocation on disconnect
- Store refresh tokens
- Update legal pages with Meta-specific content
- Verify Meta callback URLs and redirect URIs

---

## Tasks

### Task 1: Encrypt Access Tokens at Rest
- **Description**: Implement AES-256 encryption for access tokens stored in the `connected_accounts` table. Create a crypto utility module that uses a server-side encryption key (from Cloudflare secrets) to encrypt tokens before storage and decrypt when retrieved.
- **Why it is needed**: Meta App Review requires secure storage of user access tokens. Plaintext storage violates Facebook Platform Policy IV.1 (Protecting Data).
- **Priority**: CRITICAL
- **Files that will be created/modified**:
  - `src/lib/crypto.ts` (new) — encrypt/decrypt utilities
  - `src/types/index.ts` — add `encrypted_access_token` field (or migrate existing)
  - `src/lib/actions/publishing.ts` — update `storeConnectedAccount` to encrypt, `getConnectedAccounts` to decrypt
- **Dependencies**: None

### Task 2: Store Refresh Tokens
- **Description**: Update the OAuth flow to capture and store the refresh token returned by Meta's long-lived token exchange. Add a `refresh_token` column to the `connected_accounts` table and store it encrypted alongside the access token.
- **Why it is needed**: Required for automatic token refresh without user re-authentication. Meta long-lived tokens expire after 60 days; refresh tokens enable silent renewal.
- **Priority**: CRITICAL
- **Files that will be created/modified**:
  - Supabase migration: add `refresh_token` column to `connected_accounts`
  - `src/lib/meta/oauth.ts` — update `exchangeShortLivedForLongLived` to return and store refresh_token
  - `src/types/index.ts` — add `refresh_token` field to `ConnectedAccount`
  - `src/lib/actions/publishing.ts` — update `storeConnectedAccount` to store refresh_token
- **Dependencies**: Task 1 (encryption utilities)

### Task 3: Implement Token Revocation on Disconnect
- **Description**: When a user disconnects a Meta account, call Meta's revoke endpoint (`/{app-id}/permissions?access_token=...`) to invalidate the token on Meta's side, then delete the local record.
- **Why it is needed**: Meta Platform Policy requires apps to provide a way for users to revoke access. Currently, disconnect only deletes the local DB record; the Meta-side token remains valid.
- **Priority**: CRITICAL
- **Files that will be created/modified**:
  - `src/lib/actions/publishing.ts` — update `disconnectAccount` to call `revokeToken` before deletion
  - `src/lib/meta/oauth.ts` — ensure `revokeToken` is exported and works with stored tokens
- **Dependencies**: Task 1 (encryption for token retrieval)

### Task 4: Add Meta-Specific Content to Privacy Policy
- **Description**: Add a dedicated "Meta Platform Data" section to the Privacy Policy explaining what data is collected when connecting Facebook/Instagram accounts, how it's used, and how users can revoke access.
- **Why it is needed**: Meta App Review requires clear disclosure of data collection and usage for connected accounts.
- **Priority**: HIGH
- **Files that will be created/modified**:
  - `src/app/privacy/page.tsx` — add Meta Platform Data section
- **Dependencies**: None

### Task 5: Add Publishing Terms to Terms of Service
- **Description**: Add a section to the Terms of Service covering user responsibilities when publishing through MarketOS, including compliance with platform terms and content ownership.
- **Why it is needed**: Meta App Review requires terms that clarify user responsibilities for published content.
- **Priority**: HIGH
- **Files that will be created/modified**:
  - `src/app/terms/page.tsx` — add Publishing Permissions section
- **Dependencies**: None

### Task 6: Add Platform-Specific Permission Explanations
- **Description**: Add a section to the Privacy Policy or a new dedicated page that lists each Meta permission requested, why it's needed, and how it's used.
- **Why it is needed**: Meta App Review requires transparency about requested permissions.
- **Priority**: HIGH
- **Files that will be created/modified**:
  - `src/app/privacy/page.tsx` — add "Meta Permissions" subsection
- **Dependencies**: None

### Task 7: Add Data Deletion Instructions for Meta
- **Description**: Update the Data Deletion page to include specific instructions for revoking MarketOS access from Facebook/Instagram settings, in addition to the email request flow.
- **Why it is needed**: Meta App Review requires clear instructions for users to delete their data.
- **Priority**: HIGH
- **Files that will be created/modified**:
  - `src/app/data-deletion/page.tsx` — add "Social Platform Token Revocation" section with Meta-specific steps
- **Dependencies**: None

### Task 8: Verify Meta App Dashboard Configuration
- **Description**: Ensure the Meta Developer App is configured with the correct Valid OAuth Redirect URIs (`https://www.marktos.online/api/auth/meta/callback`), App Domains (`marktos.online`), and all required permissions.
- **Why it is needed**: Meta will reject OAuth requests if the redirect URI or domain isn't whitelisted.
- **Priority**: CRITICAL
- **Files that will be created/modified**: None (dashboard configuration)
- **Dependencies**: None

---

## Expected Result After Completion
- Meta OAuth flow is secure and compliant with Facebook Platform Policy
- Access tokens and refresh tokens are encrypted at rest in the database
- Disconnecting a Meta account revokes the token on Meta's servers
- Privacy Policy includes Meta-specific data handling and permission explanations
- Terms of Service includes publishing responsibilities
- Data Deletion page includes Meta-specific revocation instructions
- Meta App Dashboard is properly configured for production

---

## Testing Plan

### Manual Tests
1. **Token Encryption Test**
   - Connect a Facebook Page
   - Check the `connected_accounts` table in Supabase
   - Verify `access_token` and `refresh_token` are encrypted (not plaintext)
   - Verify publishing still works (decryption successful)

2. **Token Revocation Test**
   - Connect a Facebook Page
   - Disconnect the account from Settings
   - Verify the Meta token is revoked (check Facebook App Dashboard > User Token Debugger)
   - Verify the local record is deleted

3. **Refresh Token Test**
   - Connect a Facebook Page
   - Wait for the short-lived token to expire (or manually test with expired token)
   - Trigger publishing
   - Verify the system automatically refreshes the token and publishes successfully

4. **Legal Pages Test**
   - Visit `/privacy` and verify Meta-specific sections exist
   - Visit `/terms` and verify publishing terms exist
   - Visit `/data-deletion` and verify Meta revocation steps are listed

5. **OAuth Flow Test**
   - Click "Connect" in Settings
   - Complete the Meta OAuth flow
   - Verify redirect to `/api/auth/meta/callback` works
   - Verify the account appears in Settings > Publishing > Connected Accounts

### Automated Tests
- Unit test: `src/lib/crypto.ts` encrypt/decrypt functions
- Integration test: OAuth callback with mock Meta responses
- Integration test: Token revocation API call
- Integration test: Publishing with encrypted tokens

### Acceptance Criteria
- [ ] All access tokens in `connected_accounts` are encrypted at rest
- [ ] Refresh tokens are stored and used for silent renewal
- [ ] Disconnecting an account revokes the Meta-side token
- [ ] Meta-specific content exists in Privacy Policy
- [ ] Publishing terms exist in Terms of Service
- [ ] Meta revocation steps exist in Data Deletion page
- [ ] Meta App Dashboard has correct redirect URIs and domains
- [ ] OAuth flow completes successfully in production

---

## Risks
- **Encryption Key Management**: Losing the encryption key will make all tokens unrecoverable. Mitigation: Store key in Cloudflare Workers Secrets with backup.
- **Token Migration**: Existing plaintext tokens will need migration. Mitigation: Create a migration script to encrypt existing tokens on first access.
- **Meta API Changes**: Meta may change their revocation endpoint. Mitigation: Use the documented endpoint and monitor for deprecations.
- **Performance Impact**: Encryption/decryption adds overhead. Mitigation: Use efficient AES-GCM and cache decrypted tokens in memory for the request lifecycle.

---

## Deployment Checklist
- [ ] Run database migration to add `refresh_token` column to `connected_accounts`
- [ ] Set `ENCRYPTION_KEY` in Cloudflare Workers Secrets (32-byte base64)
- [ ] Deploy code changes and verify build passes
- [ ] Test OAuth flow in staging with a test Meta app
- [ ] Verify token encryption in production database
- [ ] Verify token revocation works with production Meta app
- [ ] Verify publishing works with encrypted tokens
- [ ] Update Meta App Dashboard with production redirect URIs
- [ ] Submit Meta App Review with updated configuration