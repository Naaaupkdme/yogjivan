# Booking measurement • release review

The report is for the operator. No public dashboard, scheduled job, schema change or deployment is included.

## Read each stage separately

| Stage | Source | How to read |
| --- | --- | --- |
| Booking interest | GA4 book_trial_click | Filter by form_id and service_category. Use sessions with the event, since several links in a journey can be clicked. Separate destination_type schedule and form_anchor. |
| Started | GA4 booking_form_start | Use this exact event only. Filter by service_category and form_id. A named field must change with analytics consent. Focus and empty validation do not qualify. One start per form per loaded app. Ignore automatic form_start and form_submit, plus enquiry_form_focus for other forms. |
| Accepted | Server records | Submitted website leads only. One event key per funnel, ID fallback for older records. Use GA4 generate_lead for diagnostics only. Duplicate, received and failed requests never record a new conversion. |
| Attended | CRM event history | After a real trial, use Trial Attended. A later status cannot erase this milestone. |
| Converted | CRM event history | Mark Converted after payment is confirmed. This is an operator signal, not payment processor evidence. A direct package can convert without a trial. Reconcile with the payment register. |

Group uses online_group_quick_enquiry + online_group. The separate /book-online-yoga landing form uses book_online_yoga + online_group. Its first field edit with analytics consent now triggers booking_form_start. Earlier enquiry_form_focus events measured focus only and are not comparable. Accepted landing submissions use online_yoga_paid_landing and the database source website_paid_online_yoga. This identifies a form. Verify the acquisition channel before reporting ad conversions. Private uses private_yoga_enquiry + private_online. Accepted requests distinguish online_group_inline, private_yoga_demo and private_yoga_organic. Never sum browser and database leads. Advertising permissions, blockers, different devices and later follow-ups make a raw ratio between browser counts and server counts unreliable.

## Read-only review

Run booking-funnel.sql only through an existing authorised reporting session with read access to both tables. The last 28 complete Vietnam days define the acquisition cohort. Follow-up events through query time count once. A newer lead may still be awaiting its trial. Archived real leads remain in the cohort. Exclude additional unmarked tests separately. The eight known launch checks and test flags are already filtered. Never paste raw records, contact details or health information into reporting tools. Do not publish internal totals.

For trial-to-conversion rate use converted_with_trial divided by trial_attended, leaving a zero denominator blank. Keep converted_without_trial_record separate. For enquiry conversion use crm_converted divided by accepted in the same row. These are lead cohorts, not distinct people or confirmed revenue.

Before release verify the three custom dimensions in the authorised analytics property, check no duplicate automatic form events in DebugView, and compare a known demo with its CRM history. Local tests deliberately intercept lead writes. No real payment, messaging or production receipt is proved here.

## Release boundary and checks

Before this release use only form_start with both the reviewed form ID and service. Afterwards use booking_form_start. Never add automatic starts to either period. Use the actual deployment time to label any day spanning the change. No change to Google Enhanced Measurement is required.

Use a separate session funnel for each service. Compare book_trial_click, booking_form_start, then generate_lead in that order. Direct links to forms can skip the click. Check event-scoped dimensions for service_category, form_id and funnel before interpreting segments. Do not register per-lead IDs. Do not import personal details. A collection response is transport evidence only. Check processed Analytics reports after 24–48 hours and compare to consented traffic. Do not replay production submissions to reconcile a gap.

Use group-demand.sql to assess specialist demand in aggregate. A contact counts once per latest preference in the period. Only a confirmed teacher and enough compatible times can justify opening a group. A request is not a paid enrolment.

## Service-specific duplicate handling

Deploy the 0010 migration before the web client. Keep the old 0003 guard available for rollback. Inspect any production drift in that function before applying. This branch does not apply database migrations on its own.

1. On an isolated database, start from the existing schema and check the guard as a server role. To reproduce the local fixture, copy docs/ops/check-service-enquiries.mjs into a temporary folder, install @electric-sql/pglite@0.3.14 there with scripts disabled, and run node check-service-enquiries.mjs /absolute/path/to/repo. It uses in-memory PostgreSQL, the submission function, CRM numbering and queue triggers. The network wake function is stubbed. This test cannot prove live notifications.
2. Contact overlap means matching phone OR email. Within 24 hours group and private are separate. Private demo and package requests share a bucket, as do family and parent-child. Contact and paid form choices map to the same service where unambiguous. Unknown labels share one general bucket. The session and IP limits remain global. A repeated idempotency key still represents one action.
3. Confirm the deployed flow with one owner-controlled contact across the two services, one request each. Expect two distinct CRM IDs, rows and Telegram receipts. A same-service repeat opens an update option and fires no conversion. Do not re-send uncertain deliveries or expose lead data in analytics. Report unique contacts separately from service enquiries.
4. In GA4 the /contact page_view rule should only emit contact_page_view. It must never be a lead. Verify each accepted service in DebugView under permitted consent. Compare against delivery receipts, exclude clearly labelled QA rows and keep the pre-correction reporting window separate.
5. To roll back the service rule, restore only the submit_lead_guarded function and grants from 0003, then remove the unused yj_enquiry_service helper. Preserve all existing submissions and their queue states. Do not replay the rest of the earlier migration.

## Shared online sessions

Use shared_enquiry_click for the couples and family form links. Neither is a free trial.
The family entry link identifies the page. A visitor may then switch to parent–child.
Use booking_form_start on the first edited field of each shared format, then generate_lead
only after acceptance. Separate the three shared formats using form_id and funnel.
All use the private_online product category. Do not interpret that category alone as solo demand.
Aggregate family and parent–child for the four-service report, retaining the split for operations.
Exclude QA and repeated event keys. A CRM status alone cannot verify a settled payment.
