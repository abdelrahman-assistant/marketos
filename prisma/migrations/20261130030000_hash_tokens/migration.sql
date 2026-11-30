-- Store only SHA-256 hashes of session, password-reset and email-verification tokens.
-- Existing rows are converted in place, so current sessions and links keep working.
UPDATE "sessions" SET "token" = encode(sha256(convert_to("token", 'UTF8')), 'hex');
UPDATE "password_reset_tokens" SET "token" = encode(sha256(convert_to("token", 'UTF8')), 'hex');
UPDATE "email_verification_tokens" SET "token" = encode(sha256(convert_to("token", 'UTF8')), 'hex');
