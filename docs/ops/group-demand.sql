-- Operator only. No contact identifiers or free-text values in output.
-- The latest preference per normalized phone replaces older preferences,
-- including when the latest choice is General or blank.
WITH bounds AS (
  SELECT date_trunc('day', now() AT TIME ZONE 'Asia/Ho_Chi_Minh')
         AT TIME ZONE 'Asia/Ho_Chi_Minh' AS until_at
), requests AS (
  SELECT regexp_replace(l.whatsapp, '[^0-9]', '', 'g') AS contact,
         l.created_at, l.id, l.meta->>'group_interest' AS topic,
         l.meta->>'group_slot' AS slot
  FROM public.leads l CROSS JOIN bounds b
  WHERE l.source = 'website' AND l.status = 'submitted'
    AND l.meta->>'funnel' = 'online_group_inline'
    AND l.created_at >= b.until_at - interval '672 hours' AND l.created_at < b.until_at
    AND lower(trim(coalesce(l.meta->>'is_test','false'))) NOT IN ('true','1','yes')
    AND coalesce(l.crm_lead_id, '') NOT IN ('YJ-WEB-0034','YJ-WEB-0035','YJ-WEB-0036','YJ-WEB-0037','YJ-WEB-0038','YJ-WEB-0039','YJ-WEB-0040')
), latest AS (
  SELECT DISTINCT ON (contact) topic, slot FROM requests
  WHERE length(contact) BETWEEN 7 AND 15
  ORDER BY contact, created_at DESC, id DESC
), topics(topic) AS (VALUES ('Hip mobility'), ('Backbends'), ('Advanced flow'))
SELECT t.topic, count(l.topic) AS interested,
       count(*) FILTER (WHERE slot = 'A') AS batch_a,
       count(*) FILTER (WHERE slot = 'B') AS batch_b,
       count(*) FILTER (WHERE slot = 'C') AS batch_c,
       count(*) FILTER (WHERE slot = 'D') AS batch_d,
       count(*) FILTER (WHERE slot = 'custom') AS custom_time
FROM topics t LEFT JOIN latest l USING (topic)
GROUP BY t.topic ORDER BY t.topic;
