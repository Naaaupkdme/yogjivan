import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  addNote, deleteApplication, exportApplicationsCsv, getApplication, getMyRecruitmentAccess,
  listApplications, purgeExpiredApplications, updateApplication, updateRecruitmentSettings,
} from "@/lib/careers/admin.functions";
import { careersMeta } from "@/lib/careers/head";
import { DAYS, ENGLISH, EXPERIENCE, QUALIFICATIONS } from "@/lib/careers/content";
import { INTERVIEW_EVIDENCE, SCORE_FIELDS, STATUSES, VERIFICATION_CHECKS, scoreTotal, type ScoreKey } from "@/lib/careers/scorecard";

export const Route = createFileRoute("/admin/recruitment")({
  headers: () => ({ "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer" }),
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
const stageLabel = (value: string) => STATUSES.find((stage) => stage.value === value)?.label ?? label(value);
const reviewQueues = ["new", "under_review", "shortlisted", "interview", "demo", "selected"] as const;
const timeZone = (zone: string) => new Intl.DateTimeFormat("en-GB", {
  timeZone: zone, dateStyle: "medium", timeStyle: "short",
});
const indiaTime = timeZone("Asia/Kolkata");
const vietnamTime = timeZone("Asia/Ho_Chi_Minh");
const optionLabel = (options: readonly { value: string; label: string }[], value: unknown) =>
  options.find((option) => option.value === value)?.label ?? describe(value);
const hasAnswer = (value: unknown) => Array.isArray(value) ? value.length > 0 : value !== "" && value != null;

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
  const detailPanel = useRef<HTMLElement>(null);
  const listPanel = useRef<HTMLElement>(null);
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

  useEffect(() => {
    if (selected && detail?.app.id === selected) detailPanel.current?.focus();
  }, [selected, detail?.app.id]);

  function closeApplication() {
    setSelected(null);
    listPanel.current?.focus();
  }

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
    <section ref={listPanel} tabIndex={-1} className={panel} aria-labelledby="application-list">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h2 id="application-list" className="text-xl font-semibold">Applications</h2>
          {overview?.jobRole && <p className="mt-1 text-sm">{overview.jobRole.openings} openings · {label(overview.jobRole.status)}</p>}
        </div>
        <button type="button" className={button} onClick={refresh} disabled={loading}>Refresh</button>
      </div>
      <nav aria-label="Hiring stage" className="flex flex-wrap gap-2">
        {["", ...reviewQueues].map((status) => (
          <button type="button" key={status} aria-pressed={query.status === status}
            className={button + (query.status === status ? " bg-gold text-onyx" : "")}
            onClick={() => setQuery((value) => ({ ...value, status, page: 1 }))}>
            {status ? stageLabel(status) : "All applications"}
          </button>
        ))}
      </nav>
      <form key={`${query.q}:${query.status}:${query.flagged}`} onSubmit={search} className="grid gap-3 sm:grid-cols-[2fr_1fr_auto_auto] sm:items-end">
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
              <p className="text-sm">{item.reference} · {stageLabel(item.status)} · {formatDate(item.created_at)}</p>
              {item.interview_at && <p className="text-sm">Interview · {indiaTime.format(new Date(item.interview_at))} IST · {vietnamTime.format(new Date(item.interview_at))} ICT</p>}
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
    {selected && <section ref={detailPanel} tabIndex={-1} className={panel} aria-label="Selected application">
      <button type="button" className={button} onClick={closeApplication}>Back to applications</button>
      {detail?.app.id === selected ? <ApplicationDetail key={detail.app.id + ":" + revision} detail={detail} manager={manager} busy={busy} run={run} close={closeApplication} /> : <p role="status">Loading application…</p>}
    </section>}
    {manager && overview && (
      <details className={panel}>
        <summary className="cursor-pointer font-semibold">Manager settings and exports</summary>
        <Management key={revision} overview={overview} busy={busy} run={run} exportCsv={exportCsv} />
      </details>
    )}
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
  const [draftScores, setDraftScores] = useState<Partial<Record<ScoreKey, number | null>>>(() =>
    Object.fromEntries(SCORE_FIELDS.map(({ key }) => [key, app[key] ?? null])),
  );
  const scoredCount = SCORE_FIELDS.filter(({ key }) => typeof draftScores[key] === "number").length;
  const draftTotal = scoreTotal(draftScores);
  const applicationAnswers = (app.answers ?? {}) as Record<string, Record<string, unknown>>;
  const background = applicationAnswers.step1 ?? {};
  const availability = applicationAnswers.step3 ?? {};
  const days = Array.isArray(availability.days) ? availability.days.map((day) => optionLabel(DAYS, day)).join(", ") : "—";
  const candidateDetails = [
    ["Qualification", optionLabel(QUALIFICATIONS, background.qualificationLevel)],
    ["Teaching experience", optionLabel(EXPERIENCE, background.experience)],
    ["Spoken English", optionLabel(ENGLISH, background.english)],
    ["Available days", days],
    ["Home setup", availability.setupReady === "ready" ? "Ready to teach online" : availability.setupReady === "discuss" ? "Discuss at interview" : describe(availability.setup)],
    ["Campaign source", describe(app.attribution?.utm_source)],
  ];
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
    <div>
      <h2 className="text-2xl font-semibold">{app.full_name}</h2>
      <p className="mt-1 text-sm">{app.reference} · {stageLabel(app.status)}</p>
    </div>
    <div className="flex flex-wrap gap-3">
      <a className={button} href={`mailto:${app.email}`}>Email applicant</a>
      {/^\+[0-9]{8,15}$/.test(app.whatsapp) && <a className={button} href={`https://wa.me/${app.whatsapp.slice(1)}`} target="_blank" rel="noopener noreferrer">Open WhatsApp</a>}
    </div>
    <p className="break-words text-sm">{app.email} · {app.whatsapp}</p>
    <section className="rounded-lg border border-gold/20 p-4" aria-labelledby="applicant-summary">
      <h3 id="applicant-summary" className="font-semibold">Applicant summary</h3>
      <p className="mt-1 text-sm">Teaching and availability details are from the applicant’s form.</p>
      <dl className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {candidateDetails.map(([name, value]) => <div key={name} className="min-w-0"><dt className="text-sm font-semibold">{name}</dt><dd className="break-words">{value}</dd></div>)}
      </dl>
    </section>
    <p>Submitted {formatDate(app.created_at)} · Notice {app.notice_version} acknowledged {formatDate(app.notice_acknowledged_at)}</p>
    <p>Future vacancy consent {app.future_vacancies_consent ? "given" : "not given"} · Receipt email {label(app.receipt_status)}</p>
    <p>Eligibility flags {describe(app.eligibility_flags)} · Score {app.score_total ?? "Incomplete"} / 100</p>
    <details>
      <summary className="cursor-pointer font-semibold">All submitted answers and campaign</summary>
      {Object.entries(applicationAnswers).map(([section, rows]) => {
        const answers = Object.entries(rows ?? {}).filter(([, value]) => hasAnswer(value));
        if (!answers.length) return null;
        const titles: Record<string, string> = { step1: "Background and teaching", step2: "Teaching responses", step3: "Availability and setup" };
        return <div key={section} className="mt-4">
          <h3 className="font-semibold">{titles[section] ?? label(section)}</h3>
          <dl className="mt-2 grid gap-2 sm:grid-cols-2">{answers.map(([key, value]) => <div key={key}><dt className="capitalize">{label(key)}</dt><dd className="whitespace-pre-wrap break-words">{describe(value)}</dd></div>)}</dl>
        </div>;
      })}
      <dl className="mt-3">{Object.entries(app.attribution ?? {}).map(([key, value]) => <div key={key}><dt className="font-semibold">{label(key)}</dt><dd>{describe(value)}</dd></div>)}</dl>
    </details>
    <form onSubmit={review} className="grid gap-3 sm:grid-cols-2">
      <label>Status<select name="status" className={field} defaultValue={app.status}>{STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></label>
      <label>Interview date and time ({Intl.DateTimeFormat().resolvedOptions().timeZone})<input name="interview" type="datetime-local" className={field} defaultValue={localInterview} />
        {app.interview_at && <span className="mt-1 block text-sm">{indiaTime.format(new Date(app.interview_at))} IST · {vietnamTime.format(new Date(app.interview_at))} ICT</span>}
      </label>
      {manager ? <label>Assigned reviewer<select name="assigned" className={field} defaultValue={app.assigned_reviewer ?? ""}><option value="">Unassigned</option>{Array.from(new Map(detail.staff.map((staff: { user_id: string; role: string }) => [staff.user_id, staff.role]))).map(([id, role]) => <option key={id} value={id}>{role} · {id}</option>)}</select></label> : <p>Assigned reviewer {app.assigned_reviewer ?? "unassigned"}</p>}
      <fieldset className="space-y-2 sm:col-span-2">
        <legend className="font-semibold">Verification checks</legend>
        {VERIFICATION_CHECKS.map((check) => <label className="flex items-center gap-2" key={check.key}><input type="checkbox" name={check.key} defaultChecked={app.verification?.[check.key] === true} /> {check.label}</label>)}
      </fieldset>
      <fieldset className="grid gap-3 sm:col-span-2 sm:grid-cols-2">
        <legend className="font-semibold">Manual interview scorecard</legend>
        <p className="sm:col-span-2">Use the same prompts for every candidate. Score what you observe and record examples in an internal note. Leave anything you have not assessed blank.</p>
        <p aria-live="polite" className="font-semibold sm:col-span-2">{scoredCount} of {SCORE_FIELDS.length} areas scored · {draftTotal === null ? "Total incomplete" : `${draftTotal} / 100`}</p>
        {SCORE_FIELDS.map(({ key, label: criterion, max }) => {
          const guide = INTERVIEW_EVIDENCE[key];
          const anchors = [`0 / ${max} · Needs improvement`, `${Math.round(max * 0.6)} / ${max} · Meets expectations`, `${max} / ${max} · Strong evidence`];
          return <div key={key} className="min-w-0 rounded-lg border border-gold/20 p-3">
            <label htmlFor={key} className="font-semibold">{criterion} / {max}</label>
            <input id={key} className={field} type="number" min={0} max={max} name={key} defaultValue={app[key] ?? ""}
              onChange={(event) => {
                const { valueAsNumber: value } = event.currentTarget;
                setDraftScores((previous) => ({ ...previous, [key]: Number.isInteger(value) && value >= 0 && value <= max ? value : null }));
              }} />
            <details className="mt-2 text-sm">
              <summary className="cursor-pointer">Interview prompt and scoring examples</summary>
              <p className="my-2">{guide.prompt}</p>
              <ul className="space-y-2">
                {guide.anchors.map((example, index) => <li key={example}><strong>{anchors[index]}</strong> {example}</li>)}
              </ul>
            </details>
          </div>;
        })}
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
