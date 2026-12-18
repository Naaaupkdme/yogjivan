-- Owner-only, read-only. No customer fields leave the database.
-- Leads acquired in the last 28 complete Vietnam calendar days.
-- Event history includes follow-up through the time this query runs.
WITH bounds AS (
  SELECT date_trunc('day', now() AT TIME ZONE 'Asia/Ho_Chi_Minh')
    AT TIME ZONE 'Asia/Ho_Chi_Minh' AS until_at
), routes(funnel) AS (
  -- The landing page identifies the form, not proof of paid acquisition.
  VALUES ('online_group_inline'), ('private_yoga_demo'), ('private_yoga_organic'),
         ('couples_yoga_enquiry'), ('family_yoga_enquiry'), ('parent_child_yoga_enquiry'),
         ('online_yoga_paid_landing')
), cohort AS (
  SELECT l.id, l.created_at, r.funnel,
         coalesce(nullif(l.meta->>'lead_event_id', ''), l.id::text) AS event_key
  FROM public.leads l
  JOIN routes r ON r.funnel = l.meta->>'funnel'
  CROSS JOIN bounds b
  WHERE l.source = CASE WHEN r.funnel = 'online_yoga_paid_landing'
                        THEN 'website_paid_online_yoga' ELSE 'website' END
    AND l.status = 'submitted'
    AND l.created_at >= b.until_at - interval '672 hours' AND l.created_at < b.until_at
    AND lower(trim(coalesce(l.meta->>'is_test','false'))) NOT IN ('true','1','yes')
    -- Confirmed synthetic production checks from the December owner, PR 23, PR 25 and PR 29 checks.
    AND coalesce(l.crm_lead_id, '') NOT IN ('YJ-WEB-0034','YJ-WEB-0035','YJ-WEB-0036','YJ-WEB-0037','YJ-WEB-0038','YJ-WEB-0039','YJ-WEB-0040','YJ-WEB-0041')
), milestones AS (
  SELECT c.funnel, c.event_key,
         bool_or(e.action = 'Trial Booked') AS booked,
         bool_or(e.action = 'Trial Attended') AS attended,
         bool_or(e.action = 'Converted') AS converted
  FROM cohort c
  LEFT JOIN public.lead_crm_events e ON e.lead_id = c.id
    AND e.created_at >= c.created_at AND e.created_at <= now()
  GROUP BY c.funnel, c.event_key
)
SELECT r.funnel, count(m.event_key) AS accepted,
       count(*) FILTER (WHERE booked) AS trial_booked,
       count(*) FILTER (WHERE attended) AS trial_attended,
       count(*) FILTER (WHERE converted) AS crm_converted,
       count(*) FILTER (WHERE converted AND attended) AS converted_with_trial,
       count(*) FILTER (WHERE converted AND NOT coalesce(attended,false)) AS converted_without_trial_record
FROM routes r LEFT JOIN milestones m USING (funnel)
GROUP BY r.funnel ORDER BY r.funnel;
