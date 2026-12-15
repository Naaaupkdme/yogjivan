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

Group uses online_group_quick_enquiry + online_group. Private uses private_yoga_enquiry + private_online. Accepted requests distinguish online_group_inline, private_yoga_demo and private_yoga_organic. Never sum browser and database leads. Advertising permissions, blockers, different devices and later follow-ups make a raw ratio between browser counts and server counts unreliable.

## Read-only review

Run booking-funnel.sql only through an existing authorised reporting session with read access to both tables. The last 28 complete Vietnam days define the acquisition cohort. Follow-up events through query time count once. A newer lead may still be awaiting its trial. Archived real leads remain in the cohort. Exclude additional unmarked tests separately. The six known launch checks and test flags are already filtered. Never paste raw records, contact details or health information into reporting tools. Do not publish internal totals.

For trial-to-conversion rate use converted_with_trial divided by trial_attended, leaving a zero denominator blank. Keep converted_without_trial_record separate. For enquiry conversion use crm_converted divided by accepted in the same row. These are lead cohorts, not distinct people or confirmed revenue.

Before release verify the three custom dimensions in the authorised analytics property, check no duplicate automatic form events in DebugView, and compare a known demo with its CRM history. Local tests deliberately intercept lead writes. No real payment, messaging or production receipt is proved here.

## Release boundary and checks

Before this release use only form_start with both the reviewed form ID and service. Afterwards use booking_form_start. Never add automatic starts to either period. Use the actual deployment time to label any day spanning the change. No change to Google Enhanced Measurement is required.

Use a separate session funnel for each service. Compare book_trial_click, booking_form_start, then generate_lead in that order. Direct links to forms can skip the click. Check event-scoped dimensions for service_category, form_id and funnel before interpreting segments. Do not register per-lead IDs. Do not import personal details. A collection response is transport evidence only. Check processed Analytics reports after 24–48 hours and compare to consented traffic. Do not replay production submissions to reconcile a gap.

Use group-demand.sql to assess specialist demand in aggregate. A contact counts once per latest preference in the period. Only a confirmed teacher and enough compatible times can justify opening a group. A request is not a paid enrolment.
