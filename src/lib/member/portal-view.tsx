import { useEffect, useState } from "react";
import { ArrowDown, ArrowUpRight, CalendarDays, CheckCircle2, Clock3, Download, GraduationCap, Layers3, LifeBuoy, LockKeyhole, Mail, Video } from "lucide-react";
import { BookingRequests } from "./booking-view";
import { cancelOwnBooking, getTeacherTraining } from "./portal.functions";
import { trainingSteps, packageState, safeMeetUrl, sessionDate, sortSessions, type PortalPackage, type PortalSession, type PortalSnapshot, type TrainingStep } from "./portal-model";

import { panel, primary, secondary } from "./portal-controls";
export { field, panel, primary, secondary } from "./portal-controls";

const stateStyle = {
  active: ["Sessions available", "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"],
  "running-low": ["Sessions running low", "border-amber-400/30 bg-amber-400/10 text-amber-200"],
  low: ["3 or fewer available", "border-rose-400/30 bg-rose-400/10 text-rose-200"],
  empty: ["No available sessions", "border-rose-400/30 bg-rose-400/10 text-rose-200"],
  expired: ["Expired", "border-gold/25 text-muted-foreground"],
  inactive: ["On hold", "border-gold/25 text-muted-foreground"],
} as const;

function PackageCard({ pack, now, timezone }: { pack: PortalPackage; now: number; timezone: string }) {
  const state = packageState(pack, now);
  const [label, tint] = stateStyle[state];
  const usable = state !== "expired" && state !== "inactive";
  return (
    <article className="rounded-xl border border-gold/15 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h3 className="font-medium">{pack.title}</h3>
        <span className={`rounded-full border px-2.5 py-1 text-xs font-medium ${tint}`}>{label}</span>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 text-xs text-muted-foreground">
        <div><strong className="block text-xl text-foreground">{usable ? pack.available : 0}</strong>Available</div>
        <div><strong className="block text-xl text-foreground">{pack.reserved}</strong>Scheduled</div>
        <div><strong className="block text-xl text-foreground">{pack.completed}</strong>Completed</div>
      </div>
      <progress className="mt-4 h-2 w-full accent-gold" aria-label={`${pack.title} completed sessions`} max={pack.total} value={Math.min(pack.completed, pack.total)} />
      <p className="mt-2 text-xs text-muted-foreground">
        {pack.total} sessions in package{pack.expiresAt ? ` · Valid until ${sessionDate(pack.expiresAt, timezone)}` : ""}
      </p>
    </article>
  );
}

const contact = (subject: string, code: string) =>
  `mailto:hello@yogjivan.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`Yog Jivan ID: ${code}\n\n`)}`;

function sessionLabel(session: PortalSession) {
  return session.kind === "demo" ? "Private yoga demo" : "Yoga session";
}

function sessionStatus(session: PortalSession) {
  if (session.status.startsWith("cancelled") || session.status === "teacher_cancelled") return "Cancelled";
  if (session.status === "booked") return "Confirmed";
  return session.status === "completed" ? "Completed" : "No-show";
}

// Create a calendar file locally. Links and participant details stay in the portal.
function calendarFile(session: PortalSession) {
  const stamp = (time: number) => new Date(time).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const start = Date.parse(session.startsAt);
  if (!Number.isFinite(start)) return null;
  const identifier = session.id.replace(/[^a-zA-Z0-9-]/g, "");
  const content = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Yog Jivan//Member Portal//EN", "BEGIN:VEVENT",
    `UID:${identifier}@yogjivan.com`, `DTSTAMP:${stamp(Date.now())}`, `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(start + session.duration * 60_000)}`, `SUMMARY:Yog Jivan - ${sessionLabel(session)}`,
    "DESCRIPTION:Open your Yog Jivan dashboard for session details.", "END:VEVENT", "END:VCALENDAR", "",
  ].join("\r\n");
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(content)}`;
}

function SessionLine({ item, timezone, upcoming, onChange }: {
  item: PortalSession; timezone: string; upcoming?: boolean; onChange?: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function cancel(acceptLate = false) {
    setBusy(true);
    try {
      const outcome = await cancelOwnBooking({ data: { booking: item.id, acceptLate } });
      if (outcome === "late_confirmation_required") { setMessage("late"); return; }
      setMessage("Cancelled.");
      onChange?.();
    } catch { setMessage("Could not cancel this class. Refresh and try again."); }
    finally { setBusy(false); }
  }
  const meeting = upcoming ? safeMeetUrl(item.meetUrl) : null;
  return (
    <li className="border-t border-gold/15 first:border-0">
      <details className="group">
        <summary className="flex min-h-14 cursor-pointer list-none flex-wrap items-center justify-between gap-2 rounded-md py-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold">
          <span className="min-w-0">
            <span className="block break-words font-medium">{sessionLabel(item)}{item.participant ? ` · ${item.participant}` : ""}</span>
            <span className="mt-1 block text-sm text-muted-foreground">{sessionDate(item.startsAt, timezone)}</span>
          </span>
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            {sessionStatus(item)} <ArrowDown aria-hidden="true" size={14} className="text-gold group-open:rotate-180" />
          </span>
        </summary>
        <div className="pb-3">
          <p className="text-sm text-muted-foreground">{item.duration} minutes{item.teacher ? ` · ${item.teacher}` : ""}</p>
          {upcoming && <div className="mt-3 flex flex-wrap gap-2">
            {meeting && <a href={meeting} target="_blank" rel="noopener noreferrer" className={primary}><Video size={16} aria-hidden="true" /> Join session</a>}
            <CalendarAction session={item} />
            {onChange && item.canCancel && message !== "late" && <button type="button" className={secondary} disabled={busy}
              onClick={() => { if (window.confirm("Cancel this confirmed class?")) void cancel(); }}>Cancel class</button>}
          </div>}
          {item.freeCancelUntil && item.canCancel && item.kind === "pack_session" && !item.participant &&
            <p className="mt-2 text-xs text-muted-foreground">Credit return cutoff: {sessionDate(item.freeCancelUntil, timezone)}</p>}
          {message === "late" ? <div className="mt-3 space-y-2">
            <p role="alert" className="text-sm">The free cancellation window has passed. Cancelling now uses one package session.</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={busy} className={primary} onClick={() => void cancel(true)}>Cancel and use one session</button>
              <button type="button" disabled={busy} className={secondary} onClick={() => setMessage("")}>Keep booking</button>
            </div>
          </div> : message && <p role="status" className="mt-2 text-sm">{message}</p>}
        </div>
      </details>
    </li>
  );
}

function CalendarAction({ session }: { session: PortalSession }) {
  const calendar = calendarFile(session);
  return calendar && <a href={calendar} download="yog-jivan-session.ics" className={secondary}><Download size={15} aria-hidden="true" /> Add to calendar</a>;
}

function PortalLinks({ links }: { links: [string, string][] }) {
  return <nav aria-label="Dashboard sections" className="flex flex-wrap gap-2">
    {links.map(([label, href]) => <a key={href} className={secondary} href={href}>{label}</a>)}
  </nav>;
}

function NextSession({ session, timezone, code, teacher = false }: {
  session?: PortalSession; timezone: string; code: string; teacher?: boolean;
}) {
  const meeting = safeMeetUrl(session?.meetUrl);
  return <section aria-labelledby="next-class" className={panel + " relative isolate overflow-hidden bg-[#201b19]"}>
    {!teacher && <img src="/assets/hero/private-online-yoga-live-1to1-768.webp" alt="" width={768} height={512}
      className="absolute inset-y-0 right-0 -z-20 h-full w-full object-cover object-center opacity-45 md:w-2/3" />}
    {!teacher && <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#201b19] from-35% to-[#201b19]/15" />}
    <div className="relative max-w-lg space-y-3">
      <p className="flex items-center gap-2 text-sm font-medium text-gold"><CalendarDays size={17} aria-hidden="true" /> {teacher ? "Next assigned session" : "Next confirmed class"}</p>
      <h2 id="next-class" className="break-words font-display text-2xl sm:text-3xl">{session ? sessionLabel(session) : "No class scheduled"}</h2>
      {session && <>
        <p className="text-sm text-foreground">{sessionDate(session.startsAt, timezone)} · {session.duration} min</p>
        {(session.participant || session.teacher) && <p className="text-sm text-muted-foreground">{session.participant ?? session.teacher}</p>}
      </>}
      <div className="flex flex-wrap gap-2">
        {meeting && <a href={meeting} target="_blank" rel="noopener noreferrer" className={primary}><Video size={16} aria-hidden="true" /> Join on Google Meet</a>}
        {session && <CalendarAction session={session} />}
        {!session && <a className={primary} href={teacher ? contact("Teaching schedule", code) : contact("Request a yoga session", code)}><Mail size={16} aria-hidden="true" /> {teacher ? "Contact scheduling" : "Request a session"}</a>}
      </div>
      {session && !meeting && <p className="flex items-center gap-2 text-xs text-muted-foreground"><LockKeyhole size={14} aria-hidden="true" /> The Meet link opens 24 hours before class.</p>}
    </div>
  </section>;
}

function SessionPanel({ id, title, sessions, timezone, upcoming = false, onChange }: { id: string; title: string; sessions: PortalSession[]; timezone: string; upcoming?: boolean; onChange?: () => void }) {
  return <section id={id} className={panel + " scroll-mt-24"} aria-labelledby={id + "-heading"}>
    <h2 id={id + "-heading"} className="font-display text-2xl">{title}</h2>
    {sessions.length ? <ul className="mt-2">{sessions.map(item => <SessionLine key={item.id} item={item} timezone={timezone} upcoming={upcoming} onChange={onChange} />)}</ul>
      : <p className="mt-3 text-sm text-muted-foreground">{upcoming ? "There are no upcoming confirmed classes." : "Past classes will appear here."}</p>}
  </section>;
}

export function MemberDashboard({ value, now = Date.now(), onChange }: { value: PortalSnapshot; now?: number; onChange?: () => void }) {
  const { next, history } = sortSessions(value.sessions, now);
  const usable = value.packages.filter(p => !["inactive", "expired"].includes(packageState(p, now)));
  const available = usable.reduce((total, p) => total + p.available, 0);
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="break-words font-display text-3xl sm:text-5xl">Welcome, {value.name}</h1>
        <p className="break-words text-sm text-muted-foreground">{value.code} · {value.timezone.replaceAll("_", " ")}</p>
      </header>
      <PortalLinks links={[["My classes", "#my-classes"], ["Packages", "#packages"], ...(onChange ? [["Requests", "#session-requests"] as [string, string]] : []), ["History", "#history"], ["Help", "#portal-help"]]} />
      <div className="grid gap-4 lg:grid-cols-[1.65fr_1fr]">
        <NextSession session={next[0]} timezone={value.timezone} code={value.code} />
        <section className={panel}>
          <p className="flex items-center gap-2 text-sm text-muted-foreground"><Layers3 size={17} aria-hidden="true" className="text-gold" /> Available sessions</p>
          <p className="mt-2 text-4xl font-semibold tabular-nums">{available}</p>
          <p className="mt-2 text-sm text-muted-foreground">{next.length} upcoming · {value.packages.reduce((n, p) => n + p.completed, 0)} completed from packages</p>
          <a className={secondary + " mt-4"} href="#packages">View packages <ArrowDown size={15} aria-hidden="true" /></a>
        </section>
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        <SessionPanel id="my-classes" title="My classes" sessions={next} timezone={value.timezone} upcoming onChange={onChange} />
        <section id="packages" className={panel + " scroll-mt-24"}>
          <h2 className="font-display text-2xl">Packages</h2>
          {value.packages.length ? <div className="mt-4 space-y-3">{value.packages.map(pack => <PackageCard key={pack.id} pack={pack} now={now} timezone={value.timezone} />)}</div>
            : <p className="mt-3 text-sm text-muted-foreground">No package has been linked to your account yet.</p>}
          <a className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm text-gold underline underline-offset-4" href={contact("Yog Jivan yoga packages", value.code)}>Ask about a package <ArrowUpRight aria-hidden="true" size={14} /></a>
        </section>
      </div>
      {onChange && <BookingRequests timezone={value.timezone} />}
      <SessionPanel id="history" title="Class history" sessions={history} timezone={value.timezone} />
      <section id="portal-help" className={panel + " scroll-mt-24"}>
        <h2 className="flex items-center gap-2 font-display text-2xl"><LifeBuoy size={19} aria-hidden="true" className="text-gold" /> Teacher and support</h2>
        <p className="mt-2 text-sm text-muted-foreground">{value.teacher ? `Your assigned teacher is ${value.teacher}.` : "The studio will confirm your teacher when you book."} The team confirms any new time or booking change.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <a className={secondary} href={contact("Request or change a yoga session", value.code)}>Request or change a class</a>
          <a className={secondary} href="/contact">Visit contact page <ArrowUpRight size={15} aria-hidden="true" /></a>
        </div>
      </section>
    </div>
  );
}

export function TeacherDashboard({ value, now = Date.now(), previewTraining, onChange }: {
  value: PortalSnapshot; now?: number; onChange?: () => void; previewTraining?: Record<TrainingStep, boolean>;
}) {
  const [training, setTraining] = useState(previewTraining);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(previewTraining ? "ready" : "loading");
  const [revision, refresh] = useState(0);
  useEffect(() => {
    if (previewTraining) return;
    let current = true;
    getTeacherTraining().then(result => {
      if (!current) return;
      if (!result) { setStatus("error"); return; }
      setTraining(result);
      setStatus("ready");
    }).catch(() => { if (current) setStatus("error"); });
    return () => { current = false; };
  }, [previewTraining, revision]);

  const { next, history } = sortSessions(value.sessions, now);
  return <div className="space-y-6">
    <header className="space-y-2">
      <h1 className="font-display text-3xl sm:text-5xl">Teaching workspace</h1>
      <p className="break-words text-sm text-muted-foreground">{value.name} · {value.code} · {value.timezone.replaceAll("_", " ")}</p>
    </header>
    <PortalLinks links={[["Schedule", "#teaching-schedule"], ["Training", "#teacher-training"], ...(onChange ? [["Requests", "#session-requests"] as [string, string]] : []), ["Past classes", "#teaching-history"], ["Studio support", "#teacher-support"]]} />
    <NextSession teacher session={next[0]} timezone={value.timezone} code={value.code} />
    <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
      <SessionPanel id="teaching-schedule" title="Assigned schedule" sessions={next} timezone={value.timezone} upcoming onChange={onChange} />
      <section id="teacher-training" className={panel + " scroll-mt-24"}>
        <h2 className="flex items-center gap-2 font-display text-2xl"><GraduationCap size={20} aria-hidden="true" className="text-gold" /> My training</h2>
        {status === "loading" && <p role="status" className="mt-3 text-sm">Loading training checklist…</p>}
        {status === "error" && <div className="mt-3 space-y-2"><p role="alert" className="text-sm">Training checklist is unavailable.</p>
          <button type="button" className={secondary} onClick={() => { setStatus("loading"); refresh(n => n + 1); }}>Retry training</button></div>}
        {status === "ready" && training && <ul className="mt-3 divide-y divide-gold/15">{trainingSteps.map(([key, label]) =>
          <li key={key} className="flex items-start justify-between gap-3 py-3 text-sm">
            <span>{label}</span>
            <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">{training[key] && <CheckCircle2 size={14} className="text-emerald-300" aria-hidden="true" />}{training[key] ? "Complete" : "Pending review"}</span>
          </li>)}</ul>}
        <a className={secondary + " mt-3"} href={contact("Yoga teacher training", value.code)}>Ask about training</a>
      </section>
    </div>
    {onChange && <BookingRequests teacher timezone={value.timezone} />}
    <SessionPanel id="teaching-history" title="Past classes" sessions={history} timezone={value.timezone} />
    <section id="teacher-support" className={panel + " scroll-mt-24"}>
      <h2 className="flex items-center gap-2 font-display text-2xl"><Clock3 size={19} aria-hidden="true" className="text-gold" /> Studio support</h2>
      <p className="mt-2 text-sm text-muted-foreground">Let the team know if you need to change your availability or report a class issue.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <a className={secondary} href={contact("Teacher availability update", value.code)}>Send availability update</a>
        <a className={secondary} href={contact("Teaching session issue", value.code)}>Report a class issue</a>
      </div>
    </section>
  </div>;
}
