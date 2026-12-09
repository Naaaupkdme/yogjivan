import { CalendarDays, Clock3, ExternalLink, Layers3, LifeBuoy, Video } from "lucide-react";
import { packageState, safeMeetUrl, sessionDate, sortSessions, type PortalPackage, type PortalSession, type PortalSnapshot } from "./portal-model";

export const panel = "rounded-2xl border border-gold/20 bg-surface-2/65 p-5 sm:p-6";
export const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gold px-4 py-2 text-sm font-semibold text-onyx hover:brightness-110 disabled:opacity-50";
export const secondary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-gold/30 px-4 py-2 text-sm hover:border-gold";
export const field = "mt-1 min-h-11 w-full rounded-xl border border-gold/25 bg-background px-3 py-2 text-sm text-foreground";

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

function SessionLine({ item, timezone }: { item: PortalSession; timezone: string }) {
  const meeting = item.status === "booked" ? safeMeetUrl(item.meetUrl) : null;
  const status = item.status.startsWith("cancelled") || item.status === "teacher_cancelled" ? "Cancelled"
    : item.status === "completed" ? "Completed" : item.status === "booked" ? "Confirmed" : "No-show";
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 border-t border-gold/15 py-3 first:border-0">
      <div className="min-w-0">
        <p className="font-medium">{item.kind === "demo" ? "Private yoga demo" : "Yoga session"}</p>
        <p className="mt-1 text-sm text-muted-foreground">{sessionDate(item.startsAt, timezone)} · {item.duration} min</p>
        {(item.participant || item.teacher) && <p className="mt-1 break-words text-sm text-muted-foreground">{item.participant ?? item.teacher}</p>}
      </div>
      {meeting ? <a href={meeting} target="_blank" rel="noopener noreferrer" className={primary}><Video size={16} /> Join session</a>
        : <span className="rounded-full border border-gold/25 px-3 py-1 text-xs">{status}</span>}
    </li>
  );
}

export function MemberDashboard({ value, now = Date.now() }: { value: PortalSnapshot; now?: number }) {
  const list = sortSessions(value.sessions, now);
  const member = value.role === "member";
  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <p className="text-sm text-gold">{value.code}</p>
        <h1 className="break-words font-display text-3xl leading-tight sm:text-5xl">{member ? "Your practice" : "Your teaching schedule"}</h1>
        <p className="text-sm text-muted-foreground">{value.name}{value.teacher ? ` · Matched teacher: ${value.teacher}` : ""}</p>
      </header>
      <div className={`grid gap-5 ${member ? "lg:grid-cols-[1.1fr_0.9fr]" : ""}`}>
        <section className={panel} aria-labelledby="member-upcoming">
          <h2 id="member-upcoming" className="flex items-center gap-2 font-display text-2xl"><CalendarDays className="text-gold" size={20} /> Upcoming</h2>
          <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground"><Clock3 size={14} /> {value.timezone.replaceAll("_", " ")}</p>
          {list.next.length ? <ul className="mt-3">{list.next.map(item => <SessionLine key={item.id} item={item} timezone={value.timezone} />)}</ul>
            : <p className="mt-4 text-sm text-muted-foreground">No confirmed sessions yet. Contact Yog Jivan to arrange a time.</p>}
          {list.next.length > 0 && <p className="mt-3 text-xs text-muted-foreground">The join link opens up to 24 hours before your session.</p>}
        </section>
        {member && <section className={panel} aria-labelledby="member-packages">
          <h2 id="member-packages" className="flex items-center gap-2 font-display text-2xl"><Layers3 className="text-gold" size={20} /> Your packages</h2>
          {value.packages.length > 0 ? <div className="mt-4 space-y-3">{value.packages.map(pack => <PackageCard key={pack.id} pack={pack} now={now} timezone={value.timezone} />)}</div>
            : <p className="mt-4 text-sm text-muted-foreground">No package is linked to your account yet.</p>}
        </section>}
      </div>
      <section className={panel} aria-labelledby="member-history">
        <h2 id="member-history" className="font-display text-2xl">Session history</h2>
        {list.history.length ? <ul className="mt-2">{list.history.map(item => <SessionLine key={item.id} item={item} timezone={value.timezone} />)}</ul>
          : <p className="mt-3 text-sm text-muted-foreground">Past sessions will appear here.</p>}
      </section>
      <section className="flex flex-wrap items-center justify-between gap-3 border-t border-gold/20 pt-4">
        <p className="flex items-center gap-2 text-sm text-muted-foreground"><LifeBuoy size={16} /> For booking changes, contact our team.</p>
        <a className={secondary} href="mailto:hello@yogjivan.com">Contact Yog Jivan <ExternalLink size={14} /></a>
      </section>
    </div>
  );
}
