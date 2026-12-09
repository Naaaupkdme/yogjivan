# Yog Jivan member portal

## What staff and members can do

- Members sign in with an existing account. The dashboard shows their membership ID, assigned teacher, package balance, confirmed sessions and history in the member's time zone. The calendar shows a Google Meet link inside the 24-hour join window and removes it after the session buffer or cancellation.
- The Owner account has a searchable member directory, seven-day booking view, teacher onboarding checklists and the existing member operations. It uses the `admin` role with MFA. Ordinary staff cannot access the Owner directory or training controls.
- Teachers see sessions assigned to them and the participant name. Staff can link a verified account, record a cleared payment, confirm a Calendar slot and close or cancel a session after checking the class outcome.
- Staff records a payment reference only after independently verifying settlement. The original amount, currency, title, duration and credit grant are preserved. VND amounts are entered as whole đồng. Each receipt can grant credits once.
- One free 60-minute demo per member can be active or completed. It uses no member package credit. Staff may book a replacement after a cancellation. This does not track teacher compensation.
- The portal handles individual member bookings, including a single account for a household. Shared group capacity, self-service rescheduling, loyalty tiers, recording storage, automated reminders and payment checkout require separate work.

## Staging and production setup

1. Check the migration baseline and review `supabase/migrations/20261209000100_member_portal.sql`. Apply it to a verified staging Supabase project first, followed by `supabase/migrations/20261210000100_member_owner_workspace.sql`. Use a separate Supabase project or preview branch with no copied customer data. It references the existing `public.leads` table without changing it.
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
    "$PWD/supabase/migrations/20261210000100_member_owner_workspace.sql"
  ```

- Local development offers `/member-preview` with fictional data. Production builds return 404 there. The real route is `/member` and private by default.
- Keep recording and outbound automations off until permissions, access and retention are agreed. Limit team access to authorized users. Remove a departing team member's profile association promptly.
- To roll back the UI, revert the deploy and keep the database and audit ledger intact. Avoid dropping the portal tables once real orders or bookings exist.
