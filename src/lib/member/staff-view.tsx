import { useEffect, useRef, useState, type FormEvent } from "react";
import { CalendarCheck, ClipboardCheck, UserRoundPlus } from "lucide-react";
import { useSessionRequests } from "./booking-view";
import { getRecentCancellations, manageSessionRequest, runMemberStaffCommand, type Command } from "./portal.functions";
import { sessionDate, type SessionRequest, type StaffMember, type StaffRoster } from "./portal-model";
import { field, panel, primary, secondary } from "./portal-view";

const staffTimezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Ho_Chi_Minh";
const asIso = (value: string) => new Date(value).toISOString();
const read = (data: FormData, name: string) => String(data.get(name) ?? "").trim();

export function StaffWorkspace({ initialMember }: { initialMember?: { id: string; name: string } }) {
  const [roster, setRoster] = useState<StaffRoster>();
  const [selected, select] = useState(initialMember?.id ?? "");
  const [detail, setDetail] = useState<StaffMember>();
  const [revision, revise] = useState(0);
  const { rows: requests, error: requestsError } = useSessionRequests(revision);
  const [cancellations, setCancellations] = useState<Awaited<ReturnType<typeof getRecentCancellations>>>();
  const [pending, setPending] = useState<SessionRequest>();
  const [message, setMessage] = useState("");
  const [locked, setLocked] = useState(false);
  const bookingRequest = useRef<{ key: string; id: string } | null>(null);
  const busy = useRef(false);
  const timezone = staffTimezone();

  useEffect(() => {
    let current = true;
    getRecentCancellations().then(rows => { if (current) setCancellations(rows); })
      .catch(() => { if (current) setCancellations(undefined); });
    return () => { current = false; };
  }, [revision]);

  useEffect(() => {
    let current = true;
    runMemberStaffCommand({ data: { action: "roster" } }).then(result => {
      if (current && result.kind === "roster") setRoster(result.data);
    }).catch(() => { if (current) setMessage("Could not load the member roster. Check your access and retry."); });
    return () => { current = false; };
  }, [revision]);

  useEffect(() => {
    if (!selected) return;
    let current = true;
    runMemberStaffCommand({ data: { action: "member", member: selected } }).then(result => {
      if (current && result.kind === "member") setDetail(result.data);
    }).catch(() => { if (current) setMessage("Could not open this member. Try reloading."); });
    return () => { current = false; };
  }, [selected, revision]);

  async function apply(command: Command, form?: HTMLFormElement) {
    if (busy.current) return;
    busy.current = true;
    setLocked(true);
    setMessage("");
    try {
      await runMemberStaffCommand({ data: command });
      form?.reset();
      if (command.action === "schedule") bookingRequest.current = null;
      setMessage("Saved.");
      revise(n => n + 1);
    } catch {
      setMessage("The change did not save. Check your access, receipt, available credits and Calendar slot.");
    } finally {
      busy.current = false;
      setLocked(false);
    }
  }

  async function applyRequest(row: SessionRequest, command: "confirm" | "decline", form?: HTMLFormElement) {
    if (busy.current) return;
    const values = form ? new FormData(form) : null;
    busy.current = true; setLocked(true); setMessage("");
    try {
      if (command === "confirm" && values) {
        await manageSessionRequest({ data: { action: "confirm", request: row.id, order: read(values,"order") || null, meet: read(values,"meet") } });
      } else {
        await manageSessionRequest({ data: { action: "decline", request: row.id } });
      }
      form?.reset();
      setPending(undefined); revise(n => n + 1);
      setMessage(command === "confirm" ? "Request confirmed in the portal." : "Request declined.");
    } catch { setMessage("The request did not update. Check the assigned teacher, Calendar slot, available credit and meeting link."); }
    finally { busy.current = false; setLocked(false); }
  }

  function submit(event: FormEvent<HTMLFormElement>, kind: "link" | "package" | "schedule") {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    try {
      if (kind === "link") return void apply({ action: "link", name: read(data, "name"), email: read(data, "email"), timezone: read(data, "timezone"), teacher: read(data, "teacher") }, form);
      if (kind === "package") {
        const expires = read(data, "expires");
        const currency = read(data, "currency") as "USD" | "GBP" | "EUR" | "INR" | "VND";
        const amount = read(data, "amount");
        if (!(currency === "VND" ? /^\d+$/ : /^\d+(?:\.\d{1,2})?$/).test(amount)) {
          setMessage("Enter a valid amount for the selected currency.");
          return;
        }
        return void apply({
          action: "package", member: selected, title: read(data, "title"), count: Number(read(data, "count")),
          minutes: Number(read(data, "minutes")), currency,
          amount: Math.round(Number(amount) * (currency === "VND" ? 1 : 100)),
          receipt: read(data, "receipt"), expires: expires ? asIso(expires) : null,
        }, form);
      }
      if (pending) return void applyRequest(pending, "confirm", form);
      const order = read(data, "order") || null;
      const start = asIso(read(data, "start"));
      const meet = read(data, "meet");
      const key = JSON.stringify([selected, order, start, meet]);
      if (bookingRequest.current?.key !== key) bookingRequest.current = { key, id: crypto.randomUUID() };
      void apply({ action: "schedule", member: selected, order, start, meet, request: bookingRequest.current.id }, form);
    } catch {
      setMessage("Enter a valid date and time.");
    }
  }

  return (
    <div className="space-y-5">
      <h1 className="font-display text-3xl sm:text-5xl">Member administration</h1>
      {message && <p role="status" className="rounded-xl border border-gold/25 bg-surface-2 p-3 text-sm">{message}</p>}
      <section className={panel}>
        <h2 className="font-display text-2xl">Pending session requests</h2>
        {requestsError ? <button className={secondary + " mt-3"} onClick={() => revise(n => n + 1)}>Reload requests</button>
          : !requests ? <p className="mt-3 text-sm" role="status">Loading requests…</p>
          : requests.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">No requests need confirmation.</p>
          : <ul className="mt-3 divide-y divide-gold/15">{requests.map(row => <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div><p className="text-sm font-medium">{row.member} · {row.teacher}</p><p className="text-sm text-muted-foreground">{sessionDate(row.startsAt, timezone)}</p></div>
            <div className="flex flex-wrap gap-2"><button className={secondary} disabled={locked} onClick={() => {
              if (!row.memberId) return;
              if (selected !== row.memberId) setDetail(undefined);
              select(row.memberId); setPending(row);
            }}>Review request</button>
            <button className={secondary} disabled={locked} onClick={() => { if (window.confirm("Decline this session request?")) void applyRequest(row,"decline"); }}>Decline</button></div>
          </li>)}</ul>}
      </section>
      <section className={panel}>
        <h2 className="font-display text-2xl">Recent cancellations</h2>
        <p className="mt-2 text-sm text-muted-foreground">Update the corresponding Google Calendar invitation when needed.</p>
        {!cancellations ? <button className={secondary + " mt-3"} onClick={() => revise(n => n + 1)}>Refresh cancellations</button>
          : !cancellations.length ? <p className="mt-3 text-sm text-muted-foreground">No account cancellations in the last seven days.</p>
          : <ul className="mt-2 divide-y divide-gold/15">{cancellations.map(row => <li className="py-3 text-sm" key={row.id}>
            <p>{row.member} · {row.teacher ?? "Teacher unassigned"} · {sessionDate(row.startsAt, timezone)}</p>
            <p className="text-muted-foreground">{row.status === "teacher_cancelled" ? "Teacher cancelled" : row.status === "cancelled_late" ? "Late cancellation" : "Member cancelled"}</p>
          </li>)}</ul>}
      </section>
      {!roster ? <button className={secondary} onClick={() => revise(n => n + 1)}>Reload roster</button> : <>
        <section className={panel}>
          <h2 className="flex items-center gap-2 font-display text-2xl"><UserRoundPlus size={20} className="text-gold" /> Link a member</h2>
          <p className="mt-2 text-sm text-muted-foreground">Use the member’s verified Yog Jivan login email and assign their teacher.</p>
          <form className="mt-4 grid gap-4 sm:grid-cols-2" onSubmit={e => submit(e, "link")}>
            <label className="text-sm">Full name<input name="name" required maxLength={120} className={field} /></label>
            <label className="text-sm">Verified account email<input type="email" name="email" required maxLength={254} className={field} /></label>
            <label className="text-sm">Member time zone<input name="timezone" required defaultValue="Europe/London" maxLength={64} className={field} /></label>
            <label className="text-sm">Teacher<select name="teacher" required className={field}><option value="">Choose teacher</option>{roster.teachers.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
            <button type="submit" className={primary + " sm:justify-self-start"} disabled={locked || !roster.teachers.length}>Save member</button>
          </form>
          {!roster.teachers.length && <p className="mt-3 text-sm text-muted-foreground">Add verified teacher accounts before linking members.</p>}
        </section>
        <section className={panel}>
          <label className="block text-sm font-medium">Choose member<select className={field} value={selected} onChange={e => { setDetail(undefined); setPending(undefined); select(e.target.value); }}><option value="">Select a member</option>{pending?.memberId && !roster.members.some(m => m.id === pending.memberId) && initialMember?.id !== pending.memberId && <option value={pending.memberId}>{pending.member}</option>}{initialMember && !roster.members.some(m => m.id === initialMember.id) && <option value={initialMember.id}>{initialMember.name}</option>}{roster.members.map(m => <option key={m.id} value={m.id}>{m.name} · {m.code}</option>)}</select></label>
          {selected && !detail && <p className="mt-3 text-sm text-muted-foreground" role="status">Loading member…</p>}
        </section>
        {selected && detail && <div key={selected} className="grid gap-5 xl:grid-cols-2">
          <section className={panel}>
            <h2 className="flex items-center gap-2 font-display text-2xl"><ClipboardCheck size={20} className="text-gold" /> Record verified payment</h2>
            <p className="mt-2 text-sm text-muted-foreground">Record a payment only after it has cleared. Use a receipt reference without card or bank details.</p>
            <form onSubmit={e => submit(e, "package")} className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="text-sm sm:col-span-2">Package name<input name="title" required maxLength={120} className={field} /></label>
              <label className="text-sm">Sessions<input type="number" name="count" min={1} max={100} required className={field} /></label>
              <label className="text-sm">Minutes per session<input type="number" name="minutes" min={15} max={180} defaultValue={60} required className={field} /></label>
              <label className="text-sm">Amount received<input inputMode="decimal" name="amount" required className={field} /></label>
              <label className="text-sm">Currency<select name="currency" className={field}>{["USD","GBP","EUR","VND","INR"].map(c => <option key={c}>{c}</option>)}</select></label>
              <label className="text-sm">Receipt reference<input name="receipt" required minLength={4} maxLength={80} className={field} /></label>
              <label className="text-sm">Expiry, if agreed<input type="datetime-local" name="expires" className={field} /></label>
              <button type="submit" className={primary + " sm:justify-self-start"} disabled={locked}>Record payment</button>
            </form>
          </section>
          <section className={panel}>
            <h2 className="flex items-center gap-2 font-display text-2xl"><CalendarCheck size={20} className="text-gold" /> Confirm a session</h2>
            <p className="mt-2 text-sm text-muted-foreground">Check the teacher’s Google Calendar and confirm the time with the member first. Dates here use {timezone.replaceAll("_", " ")}.</p>
            <form onSubmit={e => submit(e, "schedule")} className="mt-4 space-y-3">
              <label className="block text-sm">Session type<select name="order" className={field}><option value="">Free 60-minute demo</option>{detail.packages.filter(p => p.available > 0).map(p => <option key={p.id} value={p.id}>{p.title} · {p.available} available</option>)}</select></label>
              {pending ? <p className="text-sm">Requested time: {sessionDate(pending.startsAt, timezone)} <button type="button" className={secondary + " ml-2"} onClick={() => setPending(undefined)}>Clear request</button></p>
                : <label className="block text-sm">Confirmed date and time<input type="datetime-local" name="start" required className={field} /></label>}
              <label className="block text-sm">Google Meet link<input type="url" name="meet" placeholder="https://meet.google.com/abc-defg-hij" required maxLength={80} className={field} /></label>
              <button type="submit" className={primary} disabled={locked}>{pending ? "Confirm requested session" : "Save confirmed session"}</button>
            </form>
          </section>
          <section className={panel + " xl:col-span-2"}>
            <h2 className="font-display text-2xl">Sessions</h2>
            {!detail.sessions.length && <p className="mt-3 text-sm text-muted-foreground">No sessions for this member.</p>}
            <ul className="mt-2 divide-y divide-gold/15">
              {detail.sessions.map(s => <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="text-sm"><p>{s.kind === "demo" ? "Demo" : "Package session"} · {s.status === "cancelled_late" ? "Late cancellation" : s.status === "teacher_cancelled" ? "Teacher cancelled" : s.status === "cancelled_eligible" ? "Cancelled" : s.status}</p><p className="text-muted-foreground">{sessionDate(s.startsAt, timezone)} · {s.teacher ?? "Teacher unassigned"}</p></div>
                {s.status === "booked" && <div className="flex flex-wrap gap-2">
                  {Date.parse(s.startsAt) + s.duration * 60_000 <= Date.now() && <button disabled={locked} className={secondary} onClick={() => void apply({ action: "settle", booking: s.id, outcome: "completed" })}>Mark completed</button>}
                  <button disabled={locked} className={secondary} onClick={() => { if (window.confirm("Cancel this portal session and release its reserved credit?")) void apply({ action: "settle", booking: s.id, outcome: "cancelled" }); }}>Cancel session</button>
                </div>}
              </li>)}
            </ul>
          </section>
        </div>}
      </>}
    </div>
  );
}
