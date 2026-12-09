# Yog Jivan member portal

## What staff and members can do

- Members sign in with an existing account. The dashboard shows their membership ID, assigned teacher, package balance, confirmed sessions and history in the member's time zone. The calendar shows a Google Meet link inside the 24-hour join window and removes it after the session buffer or cancellation.
- The Owner account has a searchable member directory, seven-day booking view, teacher onboarding checklists and the existing member operations. It uses the `admin` role with MFA. Ordinary staff cannot access the Owner directory or training controls.
- Teachers see only their assigned sessions, the participant display name needed for teaching, and their own onboarding checklist. The checklist is editable by the Owner. Staff can link a verified account, record a cleared payment, confirm a Calendar slot and close or cancel a session after checking the class outcome.
- Staff records a payment reference only after independently verifying settlement. The original amount, currency, title, duration and credit grant are preserved. VND amounts are entered as whole đồng. Each receipt can grant credits once.
- One free 60-minute demo per member can be active or completed. It uses no member package credit. Staff may book a replacement after a cancellation. This does not track teacher compensation.
- The portal handles individual member bookings, including a single account for a household. Shared group capacity, self-service rescheduling, loyalty tiers, recording storage, automated reminders and payment checkout require separate work.

## Staging and production setup

1. Check the migration baseline and review `supabase/migrations/20261209000100_member_portal.sql`. Apply it to a verified staging Supabase project first, followed by `20261210000100_member_owner_workspace.sql` `20261210000200_member_teacher_dashboard.sql`, and `20261210000300_member_booking_policy.sql`. Use a separate Supabase project or preview branch with no copied customer data. It references the existing `public.leads` table without changing it.
2. In Supabase Auth, allowlist the exact staging and production `/member` return URLs. Verify the Google provider and its exact OAuth callback if using Google sign-in. Verify the existing SMTP and magic-link template with staging accounts. Do not paste secrets into Git or chat. Staging should have its own Supabase credentials when testing real authentication.
3. Verify the owner’s individual sign-in identity and assign it the `admin` role. Have the designated staff and teachers sign in and verify their own accounts. Bootstrap their roles using the reviewed user UUIDs from Auth. Use a separate individual login per staff member with an authenticator. Do not automatically use recruitment roles for access here. A trusted operator can run a statement like this for each verified UUID, replacing all placeholders:

   ```sql
   INSERT INTO public.member_profiles
     (auth_user_id, member_code, full_name, iana_timezone, role)
   SELECT id, '<YJ-S-0001 or YJ-T-0001>', '<display name>', '<IANA time zone>',
     '<admin, staff or teacher>'::public.member_role
   FROM auth.users
   WHERE id = '<verified auth UUID>'::uuid
     AND email_confirmed_at IS NOT NULL AND deleted_at IS NULL;
   ```

4. Invite new members from Supabase Auth or let them use the currently enabled Google sign-in. After verifying the email, staff links the account by that address and selects a teacher. Confirmed identity and an unlinked account grant zero portal data.
5. Confirm availability on the assigned teacher's Google Calendar. Create the Calendar invite and Meet link there, then enter the confirmed start and link in Staff Workspace. For cancellations or moves, update Calendar directly as well. The portal guards against overlaps in its own confirmed roster.
6. In staging, use controlled test inboxes and no customer data. Complete one Google sign-in and one email-link sign-in and verify both return to this staging site's exact `/member` URL. Sign in as two members, a teacher, ordinary staff and an owner. Verify an owner is denied before MFA, and that staff, teachers and members cannot access the Owner directory even after MFA. Mark one sample training step complete as Owner and verify it remains saved after reload. Link a test member, record one cleared test receipt, confirm a test Calendar slot, and verify a credit is reserved. Complete a past test session and verify the reserve is consumed once. Cancel a second slot and verify one credit is returned. Check the meeting link window and cross-account isolation. Then apply the reviewed migration and publish the same commit to production. Run a smoke check with a controlled staff and member account before inviting real members.

## Operational checks

- SQL verification of scoped data, staff MFA, booking conflicts, duplicate receipt and credit release. Install PGlite outside the repository and use the staging test script from that directory:

  ```sh
  npm install --prefix /tmp/yj-member-db-test @electric-sql/pglite
  cp scripts/member-portal-db-smoke.mjs /tmp/yj-member-db-test/run.mjs
  node /tmp/yj-member-db-test/run.mjs "$PWD/supabase/migrations/20261209000100_member_portal.sql" \
    "$PWD/supabase/migrations/20261210000100_member_owner_workspace.sql" \
    "$PWD/supabase/migrations/20261210000200_member_teacher_dashboard.sql" \
    "$PWD/supabase/migrations/20261210000300_member_booking_policy.sql" \
    "$PWD/drizzle/migrations/0009_teacher_recruitment.sql" \
    "$PWD/drizzle/migrations/0010_recruitment_intake_hardening.sql"
  ```

- Local development offers three fictional-data previews at `/member-preview/member`, `/member-preview/teacher` and `/member-preview/owner`. Production builds return 404 on them. The public site links to `/member` for sign-in, then sends the session to `/member/practice`, `/member/teaching`, `/member/staff` or `/member/owner` using its authenticated role. Visiting a different workspace denies access. No role selector is shown.
- New users can request access or browse online classes. A verified login still needs a staff-linked membership or an explicitly provisioned team role. Existing site registration settings remain in effect.
- Keep recording and outbound automations off until permissions, access and retention are agreed. Limit team access to authorized users. Remove a departing team member's profile association promptly.
- To roll back the UI, revert the deploy and keep the database and audit ledger intact. Avoid dropping the portal tables once real orders or bookings exist.

## Booking timeline and access

- The member submits a preferred time at least 24 hours ahead. The portal routes it to the member's assigned teacher and the MFA-protected staff request queue. A request does not reserve a credit or confirm a class. The teacher sees the request after signing in with MFA. Staff checks Google Calendar, creates the invitation, and confirms the matching request with its Meet link.
- A confirmed paid booking starts a two-hour free cancellation window. If the member cancels before class and within that window, return the reserved credit. After the window, require explicit confirmation and consume the existing reservation once. Withdrawing a pending request and cancelling a free demo use no credit.
- A teacher can cancel their own upcoming appointment after MFA. It returns any reserved member credit and records a staff-visible cancellation. Staff updates Google Calendar. The portal has no automatic WhatsApp, email or external calendar sender for these changes.
- Keep teacher cancellation records for review. Pay or deduct teacher compensation only through the applicable contract and approved payroll procedure. No automatic penalty is configured.
- Owner enables a newly hired teacher from the Teachers page after the teacher signs in and verifies their email. The database allocates a Teacher ID. The Teacher ID identifies the profile in operations; the verified email or Google identity authenticates the user. A verified account already mapped to another role cannot be converted by this flow.
- Local database checks also use `supabase/migrations/20261210000300_member_booking_policy.sql`, after the three earlier files. Recruitment permission and duplicate-email controls are in the separately tracked Drizzle migration `0010_recruitment_intake_hardening.sql`. Reviews and applications remain separate from portal roles.

## Authentication release settings

- Bootstrap only the designated owner via their confirmed Auth UUID and email in the isolated environment, then independently in production after release approval. Keep live account identifiers and credentials out of committed seed data. Require TOTP MFA for teachers, staff and Owner. Use the lowest permissions for recruiters and remove staff access when they leave.
- In Auth, verify origin-specific redirect allowlists, Google OAuth provider, email delivery and CAPTCHA coverage before exposing portal entry. Existing account recovery and recruitment login must continue to work. The forms use generic errors and no-store private responses. The Auth provider must enforce throttling on its endpoints; a browser can be bypassed.
- Starting settings to approve in staging: 5 failed attempts in a short window followed by a temporary challenge or increasing delay, coordinated by account and trusted edge IP. Avoid permanent account lockout. Require 15+ characters for new password-only accounts, support password managers and password blocks at the provider. Suggested staff/owner session policy is 30 minutes idle and 8 hours maximum; suggested member policy is 30 days maximum on a trusted device. Enable only settings supported by the managed Auth project and validate session expiry and recovery before release. These thresholds are not production settings yet.
- Recruitment is public write-only through the website. The database checks five accepted submissions per IP per hour and one application per normalized email per role per 24 hours. Database role permissions remain independent of this limit. Introduce an edge challenge if abuse persists, and test the alternate applicant support path before enforcing it.
- The GitHub workflow runs disposable Supabase/Postgres with no production credentials. Local Mailpit checks auth email delivery and TOTP. A dummy OAuth client verifies the Google initiation redirect only; complete real Google consent, real email delivery and the selected Owner's real enrollment in the hosted staging environment.
