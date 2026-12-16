// Run in an isolated folder with @electric-sql/pglite installed. Pass repo root as argv[2].
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
const root = process.argv[2] + '/drizzle/migrations/';
const read = n => fs.readFileSync(root + fs.readdirSync(root).find(x => x.startsWith(n+'_') && x.endsWith('.sql')), 'utf8');
const base=read('0000'), original=read('0003');
const range=(s,a,b)=>s.split('\n').slice(a-1,b).join('\n');
const db = new PGlite();
try {
await db.exec(`
CREATE ROLE anon;
CREATE ROLE authenticated;
CREATE ROLE service_role;
CREATE TABLE public.leads (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),name text,whatsapp text,email text,
  goals text[],preferred_experience text,preferred_time text,health_notes text,health_tags text[],experience_level text,
  status text,source text,session_id uuid,meta jsonb,created_at timestamptz,updated_at timestamptz);
${range(base,1,22)}
${range(base,38,57)}
${range(base,93,123)}
CREATE FUNCTION public.lead_outbox_wake() RETURNS void LANGUAGE plpgsql AS $$ BEGIN RETURN; END $$;
${range(base,211,229)}
${range(original,4,37)}
${original.slice(original.indexOf('CREATE OR REPLACE FUNCTION public.submit_lead_guarded'),original.indexOf('SELECT cron.schedule'))}
`);
let n=0;
async function check(label,expected,funnel,seconds,phone='one',exp='',id=label,hash=label,session='session',ip='ip'){
 const lead={source:'website',whatsapp:'+447700900100',name:'QA Only',meta:{funnel},preferred_experience:exp};
 const res=await db.query("select public.submit_lead_guarded($1::jsonb,$2,$3,ARRAY[$4::text],$5,$6,'2026-12-17 00:00:00+00'::timestamptz + ($7::int * interval '1 second'))->>'outcome' result",[JSON.stringify(lead),ip,session,phone,id,hash,seconds]);
 assert.equal(res.rows[0].result,expected,label); console.log('PASS',label,expected); n++;
}
await check('group','accepted','online_group_inline',0);
await check('old-private','duplicate','private_yoga_demo',58);
await db.exec(read('0010'));
await check('private-after-upgrade','accepted','private_yoga_demo',60,'one','','private','group');
await check('group-retry','duplicate','online_group_inline',61);
await check('private-package','duplicate','private_yoga_organic',62);
await check('paid-group','duplicate','online_yoga_paid_landing',63,'one','Live group classes');
await check('contact-private','duplicate',null,64,'one','Private Session');
await check('same-retry-key','duplicate','online_group_inline',65,'one','','group');
const box = await db.query("SELECT count(distinct crm_lead_id)::int n FROM lead_outbox WHERE sheet_status='pending' AND telegram_status='pending'");
assert.equal(box.rows[0].n,2); console.log('PASS 2 distinct CRM ids queued for both channels, no network delivery');
await check('next day','accepted','online_group_inline',86400);
await check('family','accepted','family_yoga_enquiry',86401);
await check('parent-child','duplicate','parent_child_yoga_enquiry',86402);
await check('couples','accepted','couples_yoga_enquiry',86403);
await check('session cap','rate_limited','corporate_yoga_pilot_enquiry',86404);
await check('unknown','accepted','arbitrary',86405,'two','','unknown','unknown','other');
await check('unknown again','duplicate','arbitrary2',86406,'two','','unknown2','unknown2','other');
await check('school','accepted','school_yoga_pilot_enquiry',86407,'two','','school','school','other');
await check('ip cap','rate_limited','corporate_yoga_pilot_enquiry',86408,'two','','corporate','corporate','other');
assert.equal((await db.query("select has_function_privilege('anon','public.submit_lead_guarded(jsonb,text,text,text[],text,text,timestamptz)','execute') AS allowed")).rows[0].allowed,false);
console.log('PASS anon has no direct execute privilege. '+n+' guard cases.');
} finally { await db.close(); }
