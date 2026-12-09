import { useEffect, useState, type FormEvent } from "react";
import { getSessionRequests, manageSessionRequest, requestMemberSession } from "./portal.functions";
import { sessionDate, type SessionRequest } from "./portal-model";
import { field, panel, primary, secondary } from "./portal-controls";

export function useSessionRequests(revision: number) {
  const [rows, setRows] = useState<SessionRequest[]>();
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    getSessionRequests().then(data => {
      if (active) { setRows(data); setError(false); }
    }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [revision]);
  return { rows, error };
}

export function BookingRequests({ teacher, timezone }: { teacher?: boolean; timezone: string }) {
  const [revision, reload] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const { rows, error } = useSessionRequests(revision);
  const timeInputZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  async function act(task: () => Promise<unknown>, success: string) {
    setBusy(true); setMessage("");
    try { await task(); reload(n => n + 1); setMessage(success); }
    catch { setMessage("Could not save the request. Refresh the dashboard and try again."); }
    finally { setBusy(false); }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const start = new Date(String(new FormData(form).get("starts") ?? ""));
    if (!Number.isFinite(start.getTime()) || start.getTime() - Date.now() < 86_400_000) {
      setMessage("Choose a time at least 24 hours from now.");
      return;
    }
    void act(async () => {
      await requestMemberSession({ data: { starts: start.toISOString() } });
      form.reset();
    }, "Request sent to the studio. Wait for confirmation before joining.");
  }

  return <section id="session-requests" className={panel + " scroll-mt-24"}>
    <h2 className="font-display text-2xl">{teacher ? "Requests for your classes" : "Session requests"}</h2>
    {!teacher && <form className="mt-3 space-y-3" onSubmit={submit}>
      <label className="block max-w-sm text-sm">Preferred date and time ({timeInputZone})<input type="datetime-local" name="starts" required className={field} /></label>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className={primary} disabled={busy}>Request session</button>
        <a href="/booking-terms" target="_blank" rel="noopener noreferrer" className="text-sm text-gold underline underline-offset-4">Booking terms</a>
      </div>
    </form>}
    {!teacher && message && <p role="status" className="mt-3 text-sm">{message}</p>}
    <button type="button" className={secondary + " mt-3"} onClick={() => reload(n => n + 1)}>Refresh requests</button>
    {error ? <p role="alert" className="mt-3 text-sm">Requests are temporarily unavailable.</p>
      : !rows ? <p role="status" className="mt-3 text-sm">Loading requests…</p>
      : rows.length ? <ul className="mt-3 divide-y divide-gold/20">
        {rows.map(row => <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div><p className="text-sm font-medium">{sessionDate(row.startsAt, timezone)}</p>
            <p className="text-sm text-muted-foreground">{teacher ? row.member : row.teacher} · {row.status === "pending" ? "Awaiting studio confirmation" : row.status}</p></div>
          {!teacher && row.status === "pending" && <button type="button" disabled={busy} className={secondary}
            onClick={() => void act(() => manageSessionRequest({ data: { request: row.id, action: "withdraw" } }), "Request withdrawn.")}>Withdraw request</button>}
        </li>)}
      </ul> : <p className="mt-3 text-sm text-muted-foreground">No current requests.</p>}
  </section>;
}
