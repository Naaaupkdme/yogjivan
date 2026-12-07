import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import {
  addNote, deleteApplication, exportApplicationsCsv, getApplication, getMyRecruitmentAccess,
  listApplications, purgeExpiredApplications, updateApplication, updateRecruitmentSettings,
} from "@/lib/careers/admin.functions";
import { careersMeta } from "@/lib/careers/head";
import { SCORE_FIELDS, STATUSES, VERIFICATION_CHECKS } from "@/lib/careers/scorecard";

export const Route = createFileRoute("/admin/recruitment")({
  head: () => careersMeta({ title: "Recruitment review | Yog Jivan", description: "Private recruitment management.", path: "/admin/recruitment", noindex: true, image: false }),
  component: RecruitmentAdmin,
});

const field = "block w-full rounded-lg border border-[color:var(--careers-control-border)] bg-surface-2 px-3 py-2 text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--careers-accent)]";
const button = "inline-flex min-h-11 items-center rounded-lg border border-current px-4 py-2 font-semibold disabled:opacity-50";
const panel = "space-y-4 rounded-xl border border-gold/20 bg-surface-2 p-4 sm:p-6";
const formatDate = (value: string | null) => value ? new Date(value).toLocaleString() : "Not assigned";
const describe = (value: unknown): string => Array.isArray(value)
  ? value.map(describe).join(", ")
  : value == null || value === "" ? "—" : String(value);
const label = (key: string) => key.replace(/([A-Z])/g, " $1").replace(/_/g, " ");

function RecruitmentAdmin() {
  const [access, setAccess] = useState<"manager" | "reviewer" | null | undefined>();
  useEffect(() => {
    let active = true;
    getMyRecruitmentAccess().then(({ role }) => { if (active) setAccess(role); }, () => { if (active) setAccess(null); });
    return () => { active = false; };
  }, []);
  return (
    <section className="careers-controls min-h-screen bg-surface px-4 pb-16 pt-28 text-foreground sm:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <h1 className="font-display text-4xl">Teacher recruitment</h1>
        {access === undefined ? <p role="status">Checking recruitment access…</p> : access
          ? <RecruitmentWorkspace manager={access === "manager"} />
          : <p role="status">Recruitment access is restricted. <Link to="/auth" search={{ next: "/admin/recruitment" }} className="underline">Sign in with an authorized account</Link>.</p>}
      </div>
    </section>
  );
}

type Overview = Awaited<ReturnType<typeof listApplications>>;
type Detail = Awaited<ReturnType<typeof getApplication>>;

function RecruitmentWorkspace({ manager }: { manager: boolean }) {
  const [query, setQuery] = useState({ q: "", status: "", flagged: false, page: 1 });
  const [overview, setOverview] = useState<Overview>();
  const [selected, setSelected] = useState<string | null>(null);
  const [detail, setDetail] = useState<Detail>();
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const refresh = () => setRevision((v) => v + 1);
  useEffect(() => {
    let active = true;
    setLoading(true);
    listApplications({ data: query }).then((value) => { if (active) setOverview(value); }, () => {
      if (active) { setOverview(undefined); setMessage("Could not load applications. Please retry."); }
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [query, revision]);
  useEffect(() => {
    setDetail(undefined);
    if (!selected) return;
    let active = true;
    getApplication({ data: { id: selected } }).then((value) => { if (active) setDetail(value); }, () => {
      if (active) { setMessage("Could not open that application."); setSelected(null); }
    });
    return () => { active = false; };
  }, [selected, revision]);

  async function run(action: () => Promise<unknown>, success: string, reload = true) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      await action();
      setMessage(success);
      if (reload) refresh();
    } catch {
      setMessage("The operation did not complete. Check the values or permissions and try again.");
    } finally {
      setBusy(false);
    }
  }

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setQuery({ q: String(values.get("q") ?? ""), status: String(values.get("status") ?? ""), flagged: values.has("flagged"), page: 1 });
  }

  function exportCsv() {
    return run(async () => {
      const result = await exportApplicationsCsv();
      const url = URL.createObjectURL(new Blob([result.csv], { type: "text/csv;charset=utf-8" }));
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "yog-jivan-recruitment.csv";
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, "Export downloaded.", false);
  }

  return <>
    {message && <p role="status" className="rounded-lg border border-gold/30 bg-surface-2 p-3">{message}</p>}
    {manager && overview && (
      <Management key={revision} overview={overview} busy={busy} run={run} exportCsv={exportCsv} />
    )}
    <section className={panel} aria-labelledby="application-list">
      <h2 id="application-list" className="text-xl font-semibold">Applications</h2>
      <form onSubmit={search} className="grid gap-3 sm:grid-cols-[2fr_1fr_auto_auto] sm:items-end">
        <label>Search name, email or reference<input name="q" maxLength={100} defaultValue={query.q} className={field} /></label>
        <label>Status<select name="status" defaultValue={query.status} className={field}><option value="">All statuses</option>{STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></label>
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" name="flagged" defaultChecked={query.flagged} /> Flagged only</label>
        <button className={button}>Filter</button>
      </form>
      {loading ? <p role="status">Loading applications…</p> : overview && <>
        {overview.rows.length === 0 && <p>No matching applications.</p>}
        <ul className="divide-y divide-zinc-200">
          {overview.rows.map((item) => <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div><button type="button" onClick={() => setSelected(item.id)} className="min-h-11 text-left font-semibold underline">{item.full_name}</button>
              <p className="text-sm">{item.reference} · {label(item.status)} · {formatDate(item.created_at)}</p>
            </div>
            <p className="text-sm">{item.eligibility_flags?.length ? "Review flags" : "No eligibility flags"} · {item.score_total ?? "Score incomplete"}</p>
          </li>)}
        </ul>
        <div className="flex flex-wrap items-center gap-3">
          <button className={button} disabled={query.page <= 1} onClick={() => setQuery((v) => ({ ...v, page: v.page - 1 }))}>Previous</button>
          <span>Page {query.page} · {overview.total} results</span>
          <button className={button} disabled={query.page * overview.pageSize >= overview.total} onClick={() => setQuery((v) => ({ ...v, page: v.page + 1 }))}>Next</button>
        </div>
      </>}
    </section>
    {selected && <section className={panel} aria-label="Selected application">
      <button className={button} onClick={() => setSelected(null)}>Close application</button>
      {detail ? <ApplicationDetail key={detail.app.id + ":" + revision} detail={detail} manager={manager} busy={busy} run={run} close={() => setSelected(null)} /> : <p role="status">Loading application…</p>}
    </section>}
  </>;
}

type Runner = (action: () => Promise<unknown>, success: string, reload?: boolean) => Promise<void>;

function Management({ overview, busy, run, exportCsv }: { overview: Overview; busy: boolean; run: Runner; exportCsv: () => Promise<void> }) {
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const status = String(values.get("roleStatus"));
    if (status !== "open" && status !== "paused" && status !== "closed") return;
    const days = String(values.get("retentionDays") ?? "");
    void run(() => updateRecruitmentSettings({ data: {
      roleStatus: status,
      datePosted: String(values.get("datePosted") ?? "") || null,
      retentionPolicy: String(values.get("retentionPolicy") ?? "").trim() || null,
      retentionDays: days ? Number(days) : null,
      reviewersNominated: values.has("reviewersNominated"),
    } }), "Recruitment settings saved.");
  }
  return <section className={panel} aria-labelledby="management">
    <h2 id="management" className="text-xl font-semibold">Recruitment settings</h2>
    <p>Opening intake requires a publication date, a retention policy, and nominated reviewers. Staff access is provisioned through the existing authenticated accounts.</p>
    <form onSubmit={save} className="grid gap-3 sm:grid-cols-3">
      <label>Status<select className={field} name="roleStatus" defaultValue={overview.jobRole?.status ?? "closed"}><option value="closed">Closed</option><option value="paused">Paused</option><option value="open">Open</option></select></label>
      <label>Publication date<input className={field} name="datePosted" type="date" defaultValue={overview.jobRole?.date_posted ?? ""} /></label>
      <label>Retention days<input className={field} name="retentionDays" type="number" min={30} max={3650} defaultValue={overview.settings?.retention_days ?? ""} /></label>
      <label className="sm:col-span-3">Retention policy<textarea className={field} name="retentionPolicy" maxLength={1000} defaultValue={overview.settings?.retention_policy ?? ""} /></label>
      <label className="flex items-center gap-2 sm:col-span-3"><input name="reviewersNominated" type="checkbox" defaultChecked={overview.settings?.reviewers_nominated ?? false} /> Reviewers nominated</label>
      <button className={button} disabled={busy}>Save settings</button>
    </form>
    <div className="flex flex-wrap gap-3">
      <button className={button} disabled={busy} onClick={exportCsv}>Export CSV</button>
      <button className={button} disabled={busy || !overview.settings?.retention_days} onClick={() => {
        if (window.confirm("Permanently delete applications older than the configured retention period?")) void run(() => purgeExpiredApplications(), "Retention purge completed.");
      }}>Purge expired applications</button>
    </div>
  </section>;
}

function ApplicationDetail({ detail, manager, busy, run, close }: { detail: Detail; manager: boolean; busy: boolean; run: Runner; close: () => void }) {
  const { app } = detail;
  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const status = String(values.get("status"));
    const interview = String(values.get("interview") ?? "");
    const assigned = String(values.get("assigned") ?? "").trim();
    const scores = Object.fromEntries(SCORE_FIELDS.map(({ key }) => {
      const value = String(values.get(key) ?? "");
      return [key, value === "" ? null : Number(value)];
    }));
    const verification = Object.fromEntries(VERIFICATION_CHECKS.map(({ key }) => [key, values.has(key)]));
    void run(() => updateApplication({ data: {
      id: app.id, status, interview_at: interview ? new Date(interview).toISOString() : null, scores, verification,
      ...(manager ? { assigned_reviewer: assigned || null } : {}),
    } }), "Review saved.");
  }

  function note(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = String(new FormData(event.currentTarget).get("note") ?? "");
    void run(() => addNote({ data: { id: app.id, body } }), "Note saved.");
  }

  const localInterview = app.interview_at ? new Date(new Date(app.interview_at).getTime() - new Date(app.interview_at).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "";
  return <>
    <h2 className="text-2xl font-semibold">{app.full_name} · {app.reference}</h2>
    <p>{app.email} · {app.whatsapp}</p>
    <p>Submitted {formatDate(app.created_at)} · Notice {app.notice_version} acknowledged {formatDate(app.notice_acknowledged_at)}</p>
    <p>Future vacancy consent {app.future_vacancies_consent ? "given" : "not given"} · Receipt email {label(app.receipt_status)}</p>
    <p>Eligibility flags {describe(app.eligibility_flags)} · Score {app.score_total ?? "Incomplete"} / 100</p>
    <details>
      <summary className="cursor-pointer font-semibold">Application answers and campaign</summary>
      {Object.entries((app.answers ?? {}) as Record<string, Record<string, unknown>>).map(([section, rows]) => (
        <dl className="mt-3 grid gap-2 sm:grid-cols-2" key={section}>{Object.entries(rows).map(([key, value]) => <div key={key}><dt className="font-semibold capitalize">{label(key)}</dt><dd className="whitespace-pre-wrap break-words">{describe(value)}</dd></div>)}</dl>
      ))}
      <dl className="mt-3">{Object.entries(app.attribution ?? {}).map(([key, value]) => <div key={key}><dt className="font-semibold">{label(key)}</dt><dd>{describe(value)}</dd></div>)}</dl>
    </details>
    <form onSubmit={review} className="grid gap-3 sm:grid-cols-2">
      <label>Status<select name="status" className={field} defaultValue={app.status}>{STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></label>
      <label>Interview date and time (your device’s time zone)<input name="interview" type="datetime-local" className={field} defaultValue={localInterview} /></label>
      {manager ? <label>Assigned reviewer<select name="assigned" className={field} defaultValue={app.assigned_reviewer ?? ""}><option value="">Unassigned</option>{Array.from(new Map(detail.staff.map((staff: { user_id: string; role: string }) => [staff.user_id, staff.role]))).map(([id, role]) => <option key={id} value={id}>{role} · {id}</option>)}</select></label> : <p>Assigned reviewer {app.assigned_reviewer ?? "unassigned"}</p>}
      <fieldset className="space-y-2 sm:col-span-2">
        <legend className="font-semibold">Verification checks</legend>
        {VERIFICATION_CHECKS.map((check) => <label className="flex items-center gap-2" key={check.key}><input type="checkbox" name={check.key} defaultChecked={app.verification?.[check.key] === true} /> {check.label}</label>)}
      </fieldset>
      <fieldset className="grid gap-2 sm:col-span-2 sm:grid-cols-2">
        <legend className="font-semibold">Manual scorecard</legend>
        <p className="sm:col-span-2">Suggested review threshold 75/100. A reviewer makes the hiring decision and confirms qualification and safety.</p>
        {SCORE_FIELDS.map(({ key, label: criterion, max }) => <label key={key}>{criterion} / {max}<input className={field} type="number" min={0} max={max} name={key} defaultValue={app[key] ?? ""} /></label>)}
      </fieldset>
      <button disabled={busy} className={button}>Save review</button>
    </form>
    <form onSubmit={note} className="space-y-2">
      <label className="block">Internal note<textarea name="note" className={field} maxLength={2000} required /></label>
      <button disabled={busy} className={button}>Add note</button>
    </form>
    {detail.notes.length > 0 && <ul className="space-y-2">{detail.notes.map((item: { id: string; body: string; created_at: string }) => <li key={item.id}><p className="whitespace-pre-wrap">{item.body}</p><p className="text-sm">{formatDate(item.created_at)}</p></li>)}</ul>}
    <section><h3 className="font-semibold">Review history</h3><ul className="space-y-1">{detail.events.map((item: { id: string; action: string; created_at: string; to_status?: string }) => <li className="text-sm" key={item.id}>{formatDate(item.created_at)} · {label(item.action)}{item.to_status ? ` · ${label(item.to_status)}` : ""}</li>)}</ul></section>
    {manager && <form onSubmit={(event) => {
      event.preventDefault();
      const value = String(new FormData(event.currentTarget).get("confirmReference") ?? "");
      if (value === app.reference) void run(async () => { await deleteApplication({ data: { id: app.id, confirmReference: value } }); close(); }, "Application deleted.");
    }} className="space-y-2">
      <label className="block">Type {app.reference} to confirm permanent deletion<input className={field} name="confirmReference" required pattern={app.reference} /></label>
      <button className={button} disabled={busy}>Delete application</button>
    </form>}
  </>;
}
