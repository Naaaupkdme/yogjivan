import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const { PGlite } = await import(process.env.PGLITE_MODULE || "@electric-sql/pglite");
const db = new PGlite();
let checks = 0;
async function test(query, expected) {
  const { rows } = await db.query("select " + query + " as r");
  assert.deepEqual(rows[0].r, expected, query);
  checks++;
}
async function deny(stmt) {
  await assert.rejects(db.exec(stmt));
  checks++;
}
try {
  await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;create table auth.users(id uuid primary key);
 create table auth.sessions(id uuid primary key,user_id uuid,created_at timestamptz,not_after timestamptz);create table inbox (payload jsonb);create function public.enqueue_email(text,jsonb) returns void language sql as $$insert into public.inbox values($2)$$;`);
  await db.exec(await readFile(new URL("./staging.sql", import.meta.url), "utf8"));
  const [teacher, one, two, other, contact, seat] = Array.from(
    { length: 6 },
    () => "'" + randomUUID() + "'",
  );
  const id = "'INV2-TEST-TEST-TEST-0001'",
    phone = "'+12025550101'",
    guest = "'demo@example.invalid'",
    portal = "'https://staging.example.invalid/class-pass'";
  await db.exec(`insert into auth.users values(${one}),(${two}),(${teacher}),(${other});
 insert into yj_pass_orders(invoice,format,people,sessions,currency,minor,expires,contact,phone,receipt_email,consent)values
 (${id},'family',3,12,'SGD',2000,now()+interval '1 day',${contact},${phone},${guest},true)`);
  const sid = "'" + randomUUID() + "'",
    touch = `yj_pass_session(${one},${sid})`;
  await test(touch, "expired");
  await db.exec(`insert into auth.sessions values(${sid},${one},now(),null)`);
  await test(`yj_pass_session(${two},${sid})`, "expired");
  await test(touch, "ok");
  await db.exec("update yj_pass_activity set hits=40");
  await test(touch, "limited");
  await db.exec("update yj_pass_activity set bucket=now()-interval '2 minutes'");
  await test(touch, "ok");
  await db.exec("update yj_pass_activity set last_seen=now()-interval '31 minutes'");
  await test(touch, "expired");
  await db.exec(
    "update yj_pass_activity set last_seen=now();update auth.sessions set created_at=now()-interval '9 hours'",
  );
  await test(touch, "expired");
  await db.exec("update auth.sessions set created_at=now(),not_after=now()-interval '1 second'");
  await test(touch, "expired");
  await db.exec("delete from auth.sessions");
  await test(touch, "expired");
  const seatSql = `insert into yj_pass_seats(id,invoice,seat,student,teacher,nickname,consent_at) values(${seat},${id},1,${one},${teacher},'Alex',now()-interval '8 days')`;
  await deny(seatSql);
  const claim = (kind) => `yj_pass_claim(${id},'${kind}',${contact},${phone})`;
  await test(
    `yj_pass_record(${id},2000,'SGD','due',now(),'https://www.sandbox.paypal.com/invoice/p/#DEMO')`,
    "due",
  );
  await test(claim("pay"), false);
  await test(`yj_pass_incoming('old',${contact},now()-interval '1 day','pay')`, false);
  await test(claim("pay"), false);
  await test(`yj_pass_incoming('first',${contact},now(),'pay')`, true);
  await test(`yj_pass_incoming('first',${contact},now(),'pay')`, false);
  await test(claim("pay"), true);
  await test(claim("pay"), false);
  await test(`yj_pass_record(${id},2000,'SGD','paid',now())`, "paid");
  await test(`yj_pass_record(${id},2000,'SGD','paid',now()+interval '1 millisecond')`, "paid");
  await test(`yj_pass_record(${id},2000,'SGD','due',now()-interval '1 hour')`, "skip");
  await test(`yj_pass_email(${id},'wrong@example.invalid',${portal})`, false);
  for (const expected of [true, false])
    await test(`yj_pass_email(${id},${guest},${portal})`, expected);
  await test("(select count(*)::int from inbox)", 1);
  await test(`yj_pass_incoming('block',${contact},now(),'stop')`, false);
  await test(`yj_pass_incoming('again',${contact},now(),'pay')`, false);
  await test(claim("welcome"), false);
  await db.exec(seatSql);
  const addSeat = (n) =>
    `insert into yj_pass_seats(invoice,seat,student,teacher,nickname,consent_at)values(${id},${n},${two},${teacher},'Bea',now())`;
  await deny(`update yj_pass_seats set student=${other} where id=${seat}`);
  await deny(addSeat(4));
  await db.exec(addSeat(2));
  const note = (actor) =>
    `yj_pass_checkin(${actor},${seat},current_date,1,10,3,4,'First check','Repeat',19.5,0,10,'Setup A')`;
  await test(note(other), false);
  await test(note(teacher), true);
  await test(note(teacher), false);
  await test(`yj_pass_reports(${one})->0->'reviews'->0->>'note'`, "First check");
  await test(`yj_pass_reports(${two})->0->'reviews'`, []);
  await test(`yj_pass_reports(${other})`, []);
  await test(`jsonb_array_length(yj_pass_roster(${teacher}))`, 2);
  await test(`yj_pass_roster(${other})`, []);
  await test(`yj_pass_reports(${one})->0->'reviews'->0->>'reach_cm'`, "0.0");
  await test(`yj_pass_reports(${one})->0->'reviews'->0->>'backbend_cm'`, "19.5");
  const file = randomUUID(),
    expired = randomUUID();
  await db.exec(`insert into yj_pass_clips(id,seat_id,title,permission_at,recorded_at,expires) values
  ('${file}',${seat},'Personal clip',now()-interval '2 days',now()-interval '1 day',now()+interval '5 days'),
  ('${expired}',${seat},'Old clip',now()-interval '2 days',now()-interval '1 day',now()-interval '1 hour')`);
  await test(`jsonb_array_length(yj_pass_reports(${one})->0->'clips')`, 1);
  await test(`yj_pass_clip(${one},'${file}')`, file + ".mp4");
  await test(`yj_pass_clip(${two},'${file}')`, null);
  await test(`yj_pass_clip(${teacher},'${file}')`, null);
  await test(`yj_pass_clip(${one},'${expired}')`, null);
  await db.exec(`update yj_pass_clips set withdrawn_at=now() where id='${file}'`);
  await test(`yj_pass_clip(${one},'${file}')`, null);
  await test(`jsonb_array_length(yj_pass_reports(${one})->0->'clips')`, 0);
  const log = (who, n) =>
    `yj_pass_lesson(${who},${seat},current_date,${n},'Steady gaze','Check in again')`;
  await test(log(teacher, 2), false);
  const pair = "'INV2-TEST-TEST-TEST-0002'",
    part = "'" + randomUUID() + "'";
  await db.exec(`insert into yj_pass_orders(invoice,format,people,sessions,currency,minor,expires,state) values(${pair},'couples',2,2,'USD',100,now()+interval '1 day','paid');
  insert into yj_pass_seats(id,invoice,seat,student,teacher,nickname,consent_at) values(${part},${pair},1,${other},${teacher},'Test',now());`);
  const add = (who, n) => log(who, n).replace(seat, part);
  await test(add(one, 1), false);
  await test(add(teacher, 2), false);
  await test(add(teacher, 1), true);
  await test(add(teacher, 1), false);
  await test(add(teacher, 2), true);
  await test(add(teacher, 3), false);
  await test(`jsonb_array_length(yj_pass_reports(${other})->0->'lessons')`, 2);
  await test(`jsonb_array_length(yj_pass_reports(${one})->0->'lessons')`, 0);
  await db.exec("update yj_pass_seats set revoked=true where id=" + part);
  await test(`yj_pass_reports(${other})`, []);
  await db.exec("set role authenticated");
  await deny("select * from yj_pass_lessons");
  await deny("select " + add(teacher, 1));
  await deny("select " + touch);
  await deny("select * from yj_pass_activity");
  await deny(`select yj_pass_clip(${one},'${file}')`);
  await deny(`select yj_pass_roster(${teacher})`);
  await deny(`select yj_pass_reports(${one})`);
  await deny("select * from yj_pass_reviews");
  await db.exec("reset role;update yj_pass_seats set revoked=true where id=" + seat);
  await deny("update yj_pass_seats set revoked=false where id=" + seat);
  await test(`jsonb_array_length(yj_pass_roster(${teacher}))`, 1);
  await test(`yj_pass_reports(${one})`, []);
  await test(`yj_pass_record(${id},2000,'USD','paid',now()+interval '2 milliseconds')`, "review");
  await test(`yj_pass_reports(${two})`, []);
  console.log(checks + " database checks passed");
} finally {
  await db.close();
}
