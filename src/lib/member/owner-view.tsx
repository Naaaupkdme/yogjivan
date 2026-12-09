import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, CalendarDays, GraduationCap, Search, Users } from "lucide-react";
import { getOwnerDirectory, provisionTeacher, updateTeacherTraining } from "./portal.functions";
import { sessionDate, trainingSteps, type DirectoryQuery, type OwnerDirectory, type TrainingStep } from "./portal-model";
import { field, panel, primary, secondary } from "./portal-view";
import { StaffWorkspace } from "./staff-view";

const initialQuery: DirectoryQuery = { search: "", offset: 0, teacher: null };
const sections = ["Overview", "Members", "Teachers", "Manage"] as const;
type Section = (typeof sections)[number];
type MemberSelection = { id: string; name: string };

export function OwnerWorkspace({ name, timezone, preview }: { name: string; timezone: string; preview?: OwnerDirectory }) {
  const [section, setSection] = useState<Section>("Overview");
  const [query, setQuery] = useState(initialQuery);
  const [draftSearch, setDraftSearch] = useState("");
  const [directory, setDirectory] = useState(preview);
  const [loading, setLoading] = useState(false);
  const [provisioning, setProvisioning] = useState(false);
  const [trainingBusy, setTrainingBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [revision, refresh] = useState(0);
  const [selection, setSelection] = useState<MemberSelection>();

  useEffect(() => {
    if (preview) return;
    let current = true;
    setLoading(true);
    getOwnerDirectory({ data: query }).then(result => {
      if (current) setDirectory(result);
    }).catch(() => {
      if (current) setMessage("Could not refresh the owner workspace. Try again.");
    }).finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [preview, query, revision]);

  function openMember(id: string, displayName: string) {
    setSelection({ id, name: displayName });
    setSection("Manage");
  }

  function find(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setQuery(q => ({ ...q, search: draftSearch.trim(), offset: 0 }));
  }

  async function addTeacher(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const read = (name: string) => String(values.get(name) ?? "").trim();
    setProvisioning(true);
    setMessage("");
    try {
      const code = await provisionTeacher({ data: { email: read("email"), name: read("name"), timezone: read("timezone") } });
      form.reset();
      setQuery({ ...query });
      setMessage(`Teacher account enabled. Teacher ID: ${code}`);
    } catch {
      setMessage("Could not enable this teacher. Verify their login email and check whether they already have another portal role.");
    } finally { setProvisioning(false); }
  }

  async function saveTraining(teacher: string, step: TrainingStep, done: boolean) {
    setTrainingBusy(true);
    setMessage("");
    try {
      if (!preview) await updateTeacherTraining({ data: { teacher, step, done } });
      setDirectory(current => current && ({
        ...current, teachers: current.teachers.map(t => t.id === teacher ? { ...t, training: { ...t.training, [step]: done } } : t),
      }));
      setMessage(preview ? "Updated in this preview." : "Training checklist saved.");
    } catch {
      setMessage("Training was not saved. Check your connection and try again.");
    } finally {
      setTrainingBusy(false);
    }
  }

  const members = preview ? directory?.members.filter(m =>
    (!query.teacher || directory.teachers.find(t => t.id === query.teacher)?.name === m.teacher)
      && [m.name, m.code, m.email ?? ""].some(value => value.toLowerCase().includes(query.search.toLowerCase()))) : directory?.members;
  const matching = preview ? members?.length ?? 0 : directory?.matching ?? 0;
  const showRange = `${matching ? query.offset + 1 : 0}–${Math.min(query.offset + 25, matching)} of ${matching}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl sm:text-5xl">Studio workspace</h1>
        <p className="mt-2 text-sm text-muted-foreground">{name} · Owner</p>
      </div>
      <nav aria-label="Owner workspace" className="flex flex-wrap gap-2 border-b border-gold/20 pb-3">
        {sections.map(item => <button key={item} type="button" aria-pressed={section === item}
          className={secondary + (section === item ? " bg-gold/15 text-gold" : "")} onClick={() => {
            if (section === "Manage" && item !== "Manage") refresh(r => r + 1);
            setSection(item);
          }}>{item}</button>)}
      </nav>
      {message && <p role="status" className="rounded-xl border border-gold/25 bg-surface-2 p-3 text-sm">{message}</p>}
      {!directory && <div className={panel}>{loading ? <p role="status">Loading studio workspace…</p>
        : <button className={secondary} onClick={() => refresh(r => r + 1)}>Reload workspace</button>}</div>}
      {directory && section === "Overview" && <>
        <div className="grid gap-3 sm:grid-cols-3">
          {([
            ["Members", directory.memberCount, Users],
            ["Teachers", directory.teachers.length, GraduationCap],
            ["Sessions in next 7 days", directory.upcomingCount, CalendarDays],
          ] as const).map(([label, value, Icon]) => <div key={label} className={panel}>
            <p className="flex items-center gap-2 text-sm text-muted-foreground"><Icon size={17} className="text-gold" aria-hidden="true" />{label}</p>
            <p className="mt-2 text-3xl font-semibold tabular-nums">{value}</p>
          </div>)}
        </div>
        <section className={panel}>
          <h2 className="font-display text-2xl">Upcoming sessions</h2>
          <p className="mt-1 text-sm text-muted-foreground">{timezone.replaceAll("_", " ")} · Next 7 days{directory.upcomingCount > 25 ? " · Next 25 shown" : ""}</p>
          {!directory.upcoming.length && <p className="mt-4 text-sm">No confirmed sessions in the next seven days.</p>}
          <ul className="mt-2 divide-y divide-gold/15">
            {directory.upcoming.map(session => <li key={session.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div><p className="font-medium">{session.participant} · {session.kind === "demo" ? "Demo" : "Package session"}</p>
                <p className="text-sm text-muted-foreground">{sessionDate(session.startsAt, timezone)} · {session.teacher ?? "Teacher unassigned"}</p></div>
              <button className={secondary} onClick={() => openMember(session.memberId, session.participant ?? "Member")}>Manage session</button>
            </li>)}
          </ul>
        </section>
      </>}
      {directory && section === "Members" && <section className={panel} aria-busy={loading}>
        <h2 className="font-display text-2xl">Member directory</h2>
        <form onSubmit={find} className="mt-3 flex flex-wrap items-end gap-3">
          <label className="min-w-0 flex-1 basis-48 text-sm">Name, email or member ID
            <input type="search" placeholder="Search members" className={field} maxLength={100} value={draftSearch} onChange={e => setDraftSearch(e.target.value)} />
          </label>
          <label className="min-w-0 flex-1 basis-40 text-sm">Assigned teacher
            <select value={query.teacher ?? ""} className={field} onChange={e => setQuery(q => ({ ...q, teacher: e.target.value || null, offset: 0 }))}>
              <option value="">All teachers</option>{directory.teachers.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </label>
          <button className={secondary} disabled={loading}><Search size={16} aria-hidden="true" /> Search</button>
        </form>
        {!members?.length && !loading && <p className="mt-5 text-sm">No members match these filters.</p>}
        <ul className="mt-3 divide-y divide-gold/15">
          {members?.map(m => <li key={m.id} className="grid gap-2 py-3 sm:grid-cols-[1fr_1fr_auto] sm:items-center">
            <div className="min-w-0 break-words"><p className="font-medium">{m.name}</p><p className="text-sm text-muted-foreground">{m.code}</p>{m.email && <a className="text-sm text-gold underline underline-offset-2" href={`mailto:${m.email}`}>{m.email}</a>}</div>
            <div className="min-w-0 break-words text-sm"><p>{m.teacher ?? "Teacher unassigned"}</p><p className="text-muted-foreground">{m.timezone.replaceAll("_", " ")}</p></div>
            <button className={secondary + " justify-self-start"} onClick={() => openMember(m.id, m.name)} aria-label={`Manage ${m.name}`}>Open member <ArrowRight size={15} aria-hidden="true" /></button>
          </li>)}
        </ul>
        <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-gold/15 pt-3">
          <span className="mr-auto text-sm text-muted-foreground" role="status">{loading ? "Loading…" : showRange}</span>
          <button className={secondary} disabled={loading || query.offset === 0} onClick={() => setQuery(q => ({ ...q, offset: Math.max(0, q.offset - 25) }))}>Previous</button>
          <button className={secondary} disabled={loading || query.offset + 25 >= matching} onClick={() => setQuery(q => ({ ...q, offset: q.offset + 25 }))}>Next</button>
        </div>
      </section>}
      {directory && section === "Teachers" && <section>
        <h2 className="mb-3 font-display text-2xl">Teachers &amp; training</h2>
        {!preview && <form className={panel + " mb-4 grid gap-4 sm:grid-cols-3"} onSubmit={addTeacher}>
          <div className="sm:col-span-3"><h3 className="font-display text-xl">Enable a teacher login</h3>
            <p className="mt-1 text-sm text-muted-foreground">Use the verified email the teacher signs in with. Their Teacher ID is generated automatically.</p></div>
          <label className="text-sm">Teacher name<input name="name" className={field} required maxLength={120} /></label>
          <label className="text-sm">Verified email<input name="email" type="email" className={field} required maxLength={254} /></label>
          <label className="text-sm">Time zone<input name="timezone" className={field} required defaultValue="Asia/Kolkata" maxLength={64} /></label>
          <button type="submit" className={primary + " sm:justify-self-start"} disabled={provisioning}>Enable teacher access</button>
        </form>}
        {!directory.teachers.length && <p className={panel}>No verified teachers have been added.</p>}
        <div className="grid gap-3 lg:grid-cols-2">
          {directory.teachers.map(t => {
            const done = trainingSteps.filter(([key]) => t.training[key]).length;
            return <article className={panel} key={t.id}>
              <h3 className="break-words font-display text-xl">{t.name}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{t.members} assigned · {t.timezone.replaceAll("_", " ")}</p>
              <fieldset className="mt-4 border-t border-gold/15 pt-3" disabled={trainingBusy}>
                <legend className="text-sm font-medium">{done === 3 ? "Training complete" : `Training · ${done} of 3 complete`}</legend>
                {trainingSteps.map(([key, label]) => <label key={key} className="flex min-h-11 items-center gap-2 text-sm">
                  <input type="checkbox" className="size-4 accent-gold" checked={t.training[key]} onChange={e => void saveTraining(t.id, key, e.target.checked)} />{label}
                </label>)}
              </fieldset>
            </article>;
          })}
        </div>
      </section>}
      {section === "Manage" && <>
        <button className={secondary} onClick={() => { refresh(r => r + 1); setSection("Members"); }}><ArrowLeft size={16} aria-hidden="true" /> Member directory</button>
        {preview ? <section className={panel}>
          <h2 className="font-display text-2xl">{selection?.name ?? "Member operations"}</h2>
          <p className="mt-2 text-sm text-muted-foreground">Staff uses this workspace to link an account, record cleared payment, and manage confirmed bookings.</p>
          <ul className="mt-4 flex flex-wrap gap-2 text-sm text-gold">
            {["Link member", "Record payment", "Confirm session", "Complete or cancel session"].map(label => <li key={label} className="rounded-lg border border-gold/20 px-3 py-2">{label}</li>)}
          </ul>
        </section> : <StaffWorkspace key={selection?.id ?? "all"} initialMember={selection} />}
      </>}
    </div>
  );
}
