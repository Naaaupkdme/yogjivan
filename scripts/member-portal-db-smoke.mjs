// Run against an isolated in-memory database with @electric-sql/pglite installed.
import { readFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";

const db = new PGlite();
const query = (sql, args = []) => db.query(sql, args);
const value = async (sql, args) => (await query(sql, args)).rows[0]?.value;
const key = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const [staff, teacher, member, another, unlinked, otherTeacher, owner] = [1, 2, 3, 4, 5, 6, 7].map(key);

try {
  await db.exec(`
    CREATE ROLE anon;
    CREATE ROLE authenticated;
    CREATE ROLE service_role BYPASSRLS;
    CREATE SCHEMA auth;
    CREATE TABLE auth.users (id uuid PRIMARY KEY, email text, email_confirmed_at timestamptz, deleted_at timestamptz);
    CREATE TABLE public.leads (id uuid PRIMARY KEY);
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS
      $$ SELECT nullif(current_setting('test.member_user', true), '')::uuid $$;
    CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql STABLE AS
      $$ SELECT nullif(current_setting('test.request_role', true), '') $$;
    CREATE FUNCTION auth.jwt() RETURNS jsonb LANGUAGE sql STABLE AS
      $$ SELECT jsonb_build_object('aal',current_setting('test.member_aal', true)) $$;
  `);
  const migration = process.argv[2] ?? new URL("../supabase/migrations/20261209000100_member_portal.sql", import.meta.url);
  await db.exec(await readFile(migration, "utf8"));

  const ownerMigration = process.argv[3] ?? new URL("../supabase/migrations/20261210000100_member_owner_workspace.sql", import.meta.url);
  await db.exec(await readFile(ownerMigration, "utf8"));

  const teacherMigration = process.argv[4] ?? new URL("../supabase/migrations/20261210000200_member_teacher_dashboard.sql", import.meta.url);
  await db.exec(await readFile(teacherMigration, "utf8"));

  const bookingMigration = process.argv[5] ?? new URL("../supabase/migrations/20261210000300_member_booking_policy.sql", import.meta.url);
  await db.exec(await readFile(bookingMigration, "utf8"));
  const careersBaseline = process.argv[6] ?? new URL("../drizzle/migrations/0009_teacher_recruitment.sql", import.meta.url);
  const careersHardening = process.argv[7] ?? new URL("../drizzle/migrations/0010_recruitment_intake_hardening.sql", import.meta.url);
  await db.exec(await readFile(careersBaseline, "utf8"));
  // Lovable's automatic grants can exist even when RLS already denies requests.
  await db.exec("GRANT ALL ON public.teacher_applications TO anon; GRANT INSERT,TRUNCATE ON public.teacher_applications TO authenticated;");
  await db.exec(await readFile(careersHardening, "utf8"));

  async function as(user, aal = "aal1") {
    await db.exec("RESET ROLE");
    await query("SELECT set_config('test.member_user',$1,false),set_config('test.member_aal',$2,false)", [user, aal]);
    await db.exec(`SET ROLE ${user ? "authenticated" : "anon"}`);
  }

  for (const [id, email] of [[staff,"staff"],[teacher,"teacher"],[otherTeacher,"other-teacher"],[member,"member"],[another,"another"],[unlinked,"unlinked"],[owner,"owner"]]) {
    await query("INSERT INTO auth.users VALUES ($1, $2, now(), null)", [id, email + "@example.test"]);
  }
  await query(`INSERT INTO public.member_profiles(id, auth_user_id,member_code,full_name,role)
    VALUES ($1,$1,'YJ-S-1001','Staff','staff'), ($2,$2,'YJ-T-1002','Teacher A','teacher'),
           ($3,$3,'YJ-T-1003','Teacher B','teacher'), ($4,$4,'YJ-S-1004','Owner','admin')`, [staff, teacher, otherTeacher, owner]);

  await as("");
  await assert.rejects(query("SELECT member_portal_snapshot()"), /permission denied/);
  await as(unlinked);
  assert.equal(await value("SELECT member_portal_snapshot() AS value"), null);
  await assert.rejects(query("SELECT * FROM member_profiles"), /permission denied/);
  await assert.rejects(query("SELECT member_portal_staff_roster()"), /MFA required/);
  await as(unlinked, "aal2");
  await assert.rejects(query("SELECT member_portal_staff_roster()"), /MFA required/);
  await as(staff);
  await assert.rejects(query("SELECT member_portal_staff_roster()"), /MFA required/);
  await as(staff, "aal2");

  const link = "SELECT member_portal_link_member($1,$2,'Europe/London',$3)";
  await query(link, ["member@example.test", "Member A", teacher]);
  await query(link, ["another@example.test", "Member B", teacher]);
  await assert.rejects(query(link, ["staff@example.test", "Staff", teacher]), /another role/);
  const roster = await value("SELECT member_portal_staff_roster() AS value");
  const a = roster.members.find(m => m.name === "Member A").id;
  const b = roster.members.find(m => m.name === "Member B").id;
  assert.equal(roster.teachers.length, 2);
  const packageSql = "SELECT member_portal_record_package($1,'Private yoga',2,60,9900,'USD',$2,null)";
  await query(packageSql, [a, "TEST-0001"]);
  await query(packageSql, [a, "test-0001"]);
  await assert.rejects(query(packageSql, [b, "TEST-0001"]), /Receipt already applied/);
  await assert.rejects(query(packageSql, [a, null]), /Invalid package/);
  const staffDetails = await value("SELECT member_portal_staff_member($1) AS value", [a]);
  assert.equal(staffDetails.packages.length, 1);
  const order = staffDetails.packages[0].id;
  assert.equal(staffDetails.packages[0].available, 2);

  const slot = new Date(Date.now() + 3_600_000).toISOString();
  const later = new Date(Date.now() + 12 * 3_600_000).toISOString();
  const far = new Date(Date.now() + 48 * 3_600_000).toISOString();
  const meet = "https://meet.google.com/abc-defg-hij";
  const schedule = "SELECT member_portal_schedule($1,$2,$3,$4,$5)";
  await query(schedule, [a, order, slot, meet, key(10)]);
  await query(schedule, [a, order, slot, meet, key(10)]);
  await assert.rejects(query(schedule, [a, order, later, meet, key(10)]), /different details/);
  await assert.rejects(query(schedule, [b, null, slot, meet, key(11)]), /already booked/);
  await assert.rejects(query(schedule, [b, order, later, meet, key(11)]), /no rows/);
  await query(schedule, [b, null, far, meet, key(12)]);
  await assert.rejects(query(schedule, [b, null, later, meet, key(13)]), /already has a demo/);
  await assert.rejects(query(link, ["member@example.test", "Member A", otherTeacher]), /future sessions/);
  await as(another);
  const their = await value("SELECT member_portal_snapshot() AS value");
  assert.equal(their.packages.length, 0);
  assert.equal(their.sessions.length, 1);
  assert.equal(their.sessions[0].meetUrl, null);
  await as(member);
  const own = await value("SELECT member_portal_snapshot() AS value");
  assert.equal(own.packages[0].available, 1);
  assert.equal(own.sessions.length, 1);
  assert.equal(own.sessions[0].meetUrl, meet);
  assert.equal(own.sessions[0].participant, null);
  await assert.rejects(query("SELECT member_portal_staff_member($1)", [b]), /MFA required/);
  await as(teacher, "aal2");
  assert.equal((await value("SELECT member_portal_snapshot() AS value")).sessions.length, 2);
  await as(otherTeacher, "aal2");
  assert.equal((await value("SELECT member_portal_snapshot() AS value")).sessions.length, 0);
  await as(staff, "aal2");
  const settle = "SELECT member_portal_settle_session($1,$2)";
  await assert.rejects(query(settle, [own.sessions[0].id,"completed"]), /Future sessions/);
  await query(settle, [own.sessions[0].id,"cancelled"]);
  await query(settle, [own.sessions[0].id,"cancelled"]);
  await as(member);
  const cancelled = await value("SELECT member_portal_snapshot() AS value");
  assert.equal(cancelled.packages[0].available, 2);
  assert.equal(cancelled.sessions[0].meetUrl, null);
  const ownerSql = "SELECT member_portal_owner_directory($1,$2,$3) AS value";
  const trainingSql = "SELECT member_portal_owner_training($1,$2,$3)";
  await as("");
  await assert.rejects(query(ownerSql, ["",0,null]), /permission denied/);
  await as(owner);
  await assert.rejects(query(ownerSql, ["",0,null]), /MFA required/);
  for (const user of [staff, teacher, member, unlinked]) {
    await as(user, "aal2");
    await assert.rejects(query(ownerSql, ["",0,null]), /Owner access required|MFA required/);
    await assert.rejects(query(trainingSql, [teacher,"orientation",true]), /Owner access required|MFA required/);
  }
  await as(owner, "aal2");
  await assert.rejects(query("SELECT * FROM public.member_teacher_training"), /permission denied/);
  await query(trainingSql, [teacher,"orientation",true]);
  await query(trainingSql, [teacher,"orientation",true]);
  await assert.rejects(query(trainingSql, [member,"orientation",true]), /Active teacher/);
  await assert.rejects(query(trainingSql, [teacher,"other",true]), /Invalid training/);
  const found = await value(ownerSql, ["member@example.test",0,teacher]);
  assert.equal(found.memberCount, 2);
  assert.equal(found.matching, 1);
  assert.equal(found.members[0].name, "Member A");
  assert.equal(found.members[0].email, "member@example.test");
  assert.equal(found.teachers.find(t => t.id === teacher).training.orientation, true);
  assert.equal(found.upcomingCount, 1);
  assert.equal(found.upcoming[0].meetUrl, undefined);
  assert.equal((await value(ownerSql, ["",1,null])).members.length, 1);

  const trainingRead = "SELECT member_portal_teacher_training() AS value";
  await as("");
  await assert.rejects(query(trainingRead), /permission denied/);
  for (const user of [staff, member, owner, unlinked]) {
    await as(user, "aal2");
    assert.equal(await value(trainingRead), null);
  }
  await as(teacher, "aal2");
  assert.deepEqual(await value(trainingRead), { orientation: true, online_setup: false, practice_class: false });
  const teacherDashboard = await value("SELECT member_portal_snapshot() AS value");
  assert.equal(teacherDashboard.packages.length, 0);
  assert.ok(teacherDashboard.sessions.every(s => !("email" in s) && !("memberId" in s)));
  await as(otherTeacher, "aal2");
  assert.deepEqual(await value(trainingRead), { orientation: false, online_setup: false, practice_class: false });
  assert.equal((await value("SELECT member_portal_snapshot() AS value")).sessions.length, 0);

  await as(owner, "aal2");
  await query(schedule, [a, order, later, meet, key(14)]);
  await db.exec("RESET ROLE");
  await query("UPDATE member_bookings SET starts_at=now()-interval '2 hours' WHERE member_id=$1 AND status='booked'", [a]);
  await as(owner, "aal2");
  const paid = (await value("SELECT member_portal_staff_member($1) AS value", [a])).sessions.find(s => s.status === "booked");
  await query(settle, [paid.id, "completed"]);
  await query(settle, [paid.id, "completed"]);
  await as(member);
  const afterClass = await value("SELECT member_portal_snapshot() AS value");
  assert.equal(afterClass.packages[0].available, 1);
  assert.equal(afterClass.packages[0].completed, 1);
  assert.equal(afterClass.packages[0].reserved, 0);
  await db.exec("RESET ROLE");
  assert.equal(Number(await value("SELECT count(*) AS value FROM member_audit_log WHERE action='teacher_training_updated'")), 1);
  await query("UPDATE member_bookings SET starts_at=now()-interval '2 hours' WHERE member_id=$1 AND booking_type='demo'", [b]);
  await as(owner, "aal2");
  const demo = (await value("SELECT member_portal_staff_member($1) AS value", [b])).sessions[0];
  await query(settle, [demo.id, "completed"]);
  await as(another);
  const finished = await value("SELECT member_portal_snapshot() AS value");
  assert.equal(finished.sessions[0].status, "completed");
  assert.equal(finished.packages.length, 0);
  await as(owner, "aal2");
  await query("SELECT member_portal_link_member($1,$2,'Europe/London',$3)", ["member@example.test","Member A",teacher]);
  const teacherProvision = "SELECT member_portal_owner_provision_teacher($1,$2,'Asia/Kolkata') AS value";
  await assert.rejects(query(teacherProvision, ["member@example.test","Invalid"]), /different role/);
  const code = await value(teacherProvision, ["unlinked@example.test","New Teacher"]);
  assert.match(code, /^YJ-T-/);
  assert.equal(await value(teacherProvision, ["unlinked@example.test","New Teacher"]),code);
  await as(staff, "aal2");
  await assert.rejects(query(teacherProvision, ["member@example.test","Invalid"]), /Owner access/);

  const requestSlot = "SELECT member_portal_request_session($1) AS value";
  const upcoming = new Date(Date.now()+96*3600000).toISOString();
  const requests = "SELECT member_portal_requests() AS value";
  const manage = "SELECT member_portal_manage_request($1,$2,$3,$4)";
  const cancelOwn = "SELECT member_portal_cancel_own_booking($1,$2) AS value";
  await as(member);
  assert.equal((await value(requests)).length,0);
  await assert.rejects(query(requestSlot, [new Date(Date.now()+12*3600000).toISOString()]), /24 hours/);
  const requestId = await value(requestSlot,[upcoming]);
  assert.equal(await value(requestSlot,[upcoming]),requestId);
  await as(another);
  assert.equal((await value(requests)).length,0);
  await assert.rejects(query(manage,[requestId,"withdraw",null,null]), /access denied/);
  await as(teacher);
  await assert.rejects(query(requests), /MFA required/);
  assert.equal((await value("SELECT member_portal_snapshot() AS value")).sessions.length,0);
  await as(otherTeacher,"aal2");
  assert.equal((await value(requests)).length,0);
  await as(teacher,"aal2");
  assert.equal((await value(requests))[0].id,requestId);
  await assert.rejects(query(manage,[requestId,"confirm",order,meet]), /MFA required/);
  await as(owner,"aal2");
  await query(manage,[requestId,"confirm",order,meet]);
  await query(manage,[requestId,"confirm",order,meet]);
  await as(member);
  const booked = await value("SELECT member_portal_snapshot() AS value");
  assert.equal(booked.packages[0].available,0);
  const future = booked.sessions.find(session => session.status==="booked");
  assert.equal(await value(cancelOwn,[future.id,false]),"cancelled_eligible");
  assert.equal(await value(cancelOwn,[future.id,false]),"cancelled_eligible");
  assert.equal((await value("SELECT member_portal_snapshot() AS value")).packages[0].available,1);

  await as(owner,"aal2");
  const after = new Date(Date.now()+120*3600000).toISOString();
  await query(schedule,[a,order,after,meet,key(20)]);
  const late = (await value("SELECT member_portal_staff_member($1) AS value",[a])).sessions.find(session => session.status==="booked");
  await db.exec("RESET ROLE");
  await query("UPDATE member_bookings SET created_at=now()-interval '2 hours 1 minute' WHERE id=$1",[late.id]);
  await as(another);
  await assert.rejects(query(cancelOwn,[late.id,true]), /access denied/);
  await as(member);
  assert.equal(await value(cancelOwn,[late.id,false]),"late_confirmation_required");
  assert.equal(await value(cancelOwn,[late.id,true]),"cancelled_late");
  assert.equal((await value("SELECT member_portal_snapshot() AS value")).packages[0].available,0);
  await as(owner,"aal2");
  await query(packageSql, [a, "TEST-0002"]);
  const active = (await value("SELECT member_portal_staff_member($1) AS value",[a])).packages.find(pack=>pack.available===2);
  await query(schedule,[a,active.id,after,meet,key(21)]);
  const teacherCancellation = (await value("SELECT member_portal_staff_member($1) AS value",[a])).sessions.find(session => session.status==="booked");
  await as(teacher);
  await assert.rejects(query(cancelOwn,[teacherCancellation.id,false]), /access denied/);
  await as(teacher,"aal2");
  assert.equal(await value(cancelOwn,[teacherCancellation.id,false]),"teacher_cancelled");
  await as(member);
  assert.equal((await value("SELECT member_portal_snapshot() AS value")).packages.find(pack=>pack.id===active.id).available,2);
  await assert.rejects(query("SELECT member_portal_recent_cancellations()"), /MFA required/);
  await as(owner,"aal2");
  assert.equal((await value("SELECT member_portal_recent_cancellations() AS value")).length,3);

  await db.exec("RESET ROLE");
  await db.exec("UPDATE public.recruitment_job_roles SET status='open', date_posted=current_date; UPDATE public.recruitment_settings SET retention_days=90, retention_policy='Test', reviewers_nominated=true;");
  await as("");
  assert.equal((await query("SELECT slug FROM recruitment_job_roles")).rows.length,1);
  await assert.rejects(query("SELECT * FROM teacher_applications"), /permission denied/);
  await assert.rejects(query("INSERT INTO teacher_applications DEFAULT VALUES"), /permission denied/);
  await as(teacher, "aal2");
  assert.equal((await query("SELECT * FROM teacher_applications")).rows.length,0);
  await assert.rejects(query("TRUNCATE teacher_applications"), /permission denied/);
  await db.exec("RESET ROLE; SET ROLE service_role");
  const careers = "SELECT submit_teacher_application('online-yoga-teacher',$1,'payload',$2,'Test Applicant',$3,'+12025550101','{}','{}','{}','test',false,$4) AS value";
  const submit = (n, ip, email) => value(careers,[`idempotency-test-${n}`,ip,email,`YJT-TEST-${n}`]);
  assert.equal((await submit(1,"connection-a","Applicant@example.test")).outcome,"accepted");
  assert.equal((await submit(1,"connection-a","Applicant@example.test")).outcome,"replay");
  assert.equal((await submit(2,"connection-b"," applicant@example.test ")).outcome,"rate_limited");
  for (let i=3;i<=6;i++) assert.equal((await submit(i,"connection-a",`applicant-${i}@example.test`)).outcome,"accepted");
  assert.equal((await submit(7,"connection-a","other@example.test")).outcome,"rate_limited");
  assert.equal((await query("SELECT * FROM teacher_applications")).rows.length,5);
  console.log("PASS: booking request scope, 24-hour window, cancellation credit rules, role grants, MFA, recruitment read restrictions and duplicate-email cooldown");
  // Identical temporary database checks locally and in the existing isolated CI job.
  const fixture = process.argv[2]
    ? resolve(dirname(process.argv[2]), "../../scripts/portal-group-stage.sql")
    : new URL("./portal-group-stage.sql", import.meta.url);
  await db.exec("RESET ROLE");
  await db.exec(await readFile(fixture, "utf8"));
  console.log("PASS: isolated group seat, replacement window, single credit, trial and feedback consent checks");
} finally {
  await db.close();
}
