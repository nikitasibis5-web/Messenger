# Pigeon Mail — Supabase Auth preparation

Project ref: `ypmgjuyrucflqykgcgys`
Project URL: `https://ypmgjuyrucflqykgcgys.supabase.co`
Region: `eu-west-1` (Ireland)
Branch: `supabase-auth-prep-2026-12-16`

## Safety rules

- Do not delete, rename, or regenerate existing Pigeon Mail UIDs.
- Keep the existing Railway database as the source of truth for profiles, chats, messages, and sync data during migration.
- `cf_messages.sender_uid`, `cf_messages.recipient_uid`, `cf_sync_items.uid`, and `cf_accounts.data.uid` must continue to use the existing legacy UID.
- Never put a Supabase secret/service-role key in the browser or in Git.
- Keep the current Firebase/custom-session sign-in available until the new flow has been tested with existing accounts on two devices.

## Database preparation completed

A non-destructive migration created `private.auth_identity_links`:

- `supabase_user_id` — Supabase Auth UUID
- `legacy_uid` — existing Pigeon Mail UID, unique
- email/phone and verification timestamps
- RLS enabled; access revoked from public, anon, and authenticated roles

The table is empty by design. Do not populate it by guessing or by matching unverified email/phone values. A link must only be created after the user proves control of the relevant identity and the existing account.

## Current application state discovered

The API currently authenticates with Firebase JWTs and its own HMAC session tokens. Email one-time codes are currently issued through Resend and stored in Railway's `cf_email_otps`. The UI offers an SMS option, but the inspected API branch does not implement `/api/auth/verify-phone-code`; do not present SMS as working yet.

The app's profile/message data remains in Railway. Supabase Auth should initially be an identity provider only; it should not become a second source of truth for chat data.

## Supabase Auth setup still required

1. Enable Email provider and configure email OTP templates/SMTP. For reliable production delivery, configure a custom SMTP sender.
2. Enable Phone provider and configure a supported SMS provider (for example Twilio, Vonage, or MessageBird). SMS delivery is not included merely by creating a Supabase project; provider charges may apply.
3. Configure redirect URLs for the GitHub Pages web app and Capacitor app.
4. Only after provider configuration, wire the client to Supabase Auth and add server-side JWT verification plus a verified identity-linking flow.
5. Test a new account, an existing account, login on a second device, and message history before changing the default login path.

## Project public client config

The project URL and publishable/anon key are public client configuration. The service-role/secret key is not. Retrieve current keys from the Supabase dashboard when configuring the client; never commit a secret key.

## Verification

At preparation time the Supabase project reported `ACTIVE_HEALTHY`. The migration completed successfully. The new private mapping table was confirmed present with RLS enabled and zero rows. Supabase project issue checks returned no warning-level findings.
