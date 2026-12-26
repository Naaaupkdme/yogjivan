import { useState } from "react";
import { latestPair, delta, labels, type Report } from "./rules";
import "./pass.css";

export function Practice({ reports }: { reports: Report[] }) {
  const [index, set] = useState(0);
  const member = reports[index] ?? reports[0];
  if (!member)
    return (
      <section className="yj-card">
        <h2>Waiting for your class to be linked</h2>
        <p>
          Use the email you confirmed with Yog Jivan. If you’ve already paid, please contact the
          team before paying again.
        </p>
      </section>
    );
  const { current, previous } = latestPair(member.reviews);
  const date = (day: string) =>
    new Intl.DateTimeFormat("en-GB", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(day));
  return (
    <>
      {reports.length > 1 && (
        <label>
          My class{" "}
          <select value={index} onChange={(e) => set(Number(e.target.value))}>
            {reports.map((r, i) => (
              <option key={i} value={i}>
                {labels[r.format]} · {r.sessions} sessions · {i + 1}
              </option>
            ))}
          </select>
        </label>
      )}
      <section className="yj-card">
        <small>{labels[member.format]} · Personal report</small>
        <h2>{member.name}’s practice</h2>
        <p>
          <b>
            {member.attended} of {member.sessions}
          </b>{" "}
          sessions attended
        </p>
        <progress aria-label="My attendance" value={member.attended} max={member.sessions} />
        {!current ? (
          <p>Your teacher will add a starting check-in after your first session.</p>
        ) : (
          <>
            <h3>{previous ? "Your progress" : "Your starting point"}</h3>
            <p>
              {previous ? date(previous.day) + " → " : ""}
              {date(current.day)}
            </p>
            {(
              [
                ["balance", "Balance hold", " sec"],
                ["focus", "Focus", " / 5"],
                ["mobility", "Movement comfort", " / 5"],
              ] as const
            ).map(([key, label, unit]) => (
              <div className="yj-value" key={key}>
                <strong>{label}</strong>
                <span>
                  {previous ? previous[key] + " → " : ""}
                  {current[key]}
                  {unit}
                </span>
                {previous && <b>{delta(previous[key], current[key])}</b>}
              </div>
            ))}
            <p className="yj-sub">
              Balance uses the same pose and support each time. You rate focus and movement comfort
              from 1 to 5. Skip a comparison if the conditions changed.
            </p>
            {!previous && <p>Changes appear once two check-ins are at least 14 days apart.</p>}
            <h3>From your teacher</h3>
            <p>{current.note}</p>
            <div className="yj-next">
              <strong>Next practice</strong>
              <p>{current.next}</p>
            </div>
            {member.reviews.length > 1 && (
              <details>
                <summary>All check-ins</summary>
                {member.reviews.map((r) => (
                  <p key={r.day}>
                    <b>{date(r.day)}</b> · {r.balance}s balance · {r.focus}/5 focus · {r.mobility}/5
                    comfort
                    <br />
                    {r.note}
                  </p>
                ))}
              </details>
            )}
            <button className="yj-alt" onClick={() => window.print()}>
              Print or save my report
            </button>
          </>
        )}
      </section>
      <p className="yj-sub">
        Only your own check-ins appear here. Other adults in a shared booking sign in separately.
      </p>
    </>
  );
}
export function Welcome({ onLogin, onSignup }: { onLogin: () => void; onSignup: () => void }) {
  return (
    <section className="yj-card">
      <small>Member access</small>
      <h2>Keep track of your practice</h2>
      <p>See your attendance, compare check-ins and read your teacher’s suggestions.</p>
      <p>
        Use your individual member email. You can pay for a class without creating a Yog Jivan
        account.
      </p>
      <button onClick={onLogin}>Sign in</button>
      <button className="yj-alt" onClick={onSignup}>
        Create an account
      </button>
    </section>
  );
}

export type Quote = {
  label: string;
  people: number;
  sessions: number;
  total: string;
  link: string;
};
export function Checkout({
  lookup,
  onPay,
}: {
  lookup: (code: string) => Promise<Quote>;
  onPay?: (q: Quote) => void;
}) {
  const [quote, setQuote] = useState<Quote>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  return (
    <section className="yj-card">
      <small>Guest checkout · Sandbox</small>
      <h2>Pay for a confirmed class</h2>
      {!quote ? (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const code = String(new FormData(e.currentTarget).get("booking") || "").trim();
            if (!code || busy) return;
            setBusy(true);
            setError(false);
            try {
              setQuote(await lookup(code));
            } catch {
              setError(true);
            } finally {
              setBusy(false);
            }
          }}
        >
          <label>
            Private booking code
            <input
              name="booking"
              required
              maxLength={36}
              spellCheck={false}
              autoComplete="off"
              autoCapitalize="none"
              placeholder="Paste your code"
            />
          </label>
          <p className="yj-sub">
            No Yog Jivan account needed. If we sent you a PayPal invoice on WhatsApp, you can use
            that link directly.
          </p>
          <button disabled={busy}>{busy ? "Checking…" : "Check booking"}</button>
          {error && (
            <p role="alert">
              We couldn’t confirm an unpaid booking. If you’ve already paid, please check with us
              before trying again.
            </p>
          )}
        </form>
      ) : (
        <>
          <h3>{quote.label}</h3>
          <p>
            {quote.sessions} session{quote.sessions !== 1 ? "s" : ""} · {quote.people} participant
            {quote.people !== 1 ? "s" : ""}
          </p>
          <div className="yj-value">
            <strong>Total for this booking</strong>
            <b>{quote.total}</b>
          </div>
          <p className="yj-sub">
            Check the total on PayPal. Available methods are shown at checkout. Never share card
            details or codes in chat.
          </p>
          {onPay ? (
            <button onClick={() => onPay(quote)}>Preview PayPal checkout</button>
          ) : (
            <a className="yj-btn" rel="noreferrer" href={quote.link}>
              Continue to PayPal sandbox
            </a>
          )}
          <button className="yj-alt" onClick={() => setQuote(undefined)}>
            Check another code
          </button>
        </>
      )}
    </section>
  );
}
export type Assignment = Pick<Report, "name" | "format" | "sessions" | "attended"> & {
  seat: string;
  start: string;
};
export function Checkin({
  roster,
  save,
}: {
  roster: Assignment[];
  save: (entry: Record<string, unknown>) => Promise<void>;
}) {
  const [index, pick] = useState(0);
  const [status, mark] = useState<"idle" | "busy" | "saved" | "error">("idle");
  const current = roster[index];
  if (!current) return null;
  return (
    <section className="yj-card">
      <small>Teacher · Assigned members</small>
      <h2>Record a check-in</h2>
      <p>
        Confirm the member and use the same balance setup each time. Ask the member for both
        ratings. Leave out diagnoses and personal contact details.
      </p>
      <label>
        Member
        <select
          value={index}
          disabled={status === "busy"}
          onChange={(e) => {
            pick(Number(e.target.value));
            mark("idle");
          }}
        >
          {roster.map((a, k) => (
            <option key={a.seat} value={k}>
              {a.name} · {labels[a.format]} · {a.seat.slice(0, 6)}
            </option>
          ))}
        </select>
      </label>
      {status === "saved" ? (
        <p role="status">Check-in saved for {current.name}. It is now in their personal report.</p>
      ) : (
        <form
          key={current.seat}
          onSubmit={async (e) => {
            e.preventDefault();
            if (status === "busy") return;
            const row = new FormData(e.currentTarget);
            mark("busy");
            try {
              await save({
                seat: current.seat,
                day: row.get("day"),
                attended: Number(row.get("attended")),
                balance: Number(row.get("balance")),
                focus: Number(row.get("focus")),
                mobility: Number(row.get("mobility")),
                note: row.get("note"),
                next: row.get("next"),
              });
              mark("saved");
            } catch {
              mark("error");
            }
          }}
        >
          <label>
            Session date (UTC)
            <input
              required
              type="date"
              name="day"
              min={current.start}
              max={new Date().toISOString().slice(0, 10)}
            />
          </label>
          <label>
            Total attended out of {current.sessions}
            <input
              required
              type="number"
              name="attended"
              min={Math.max(1, current.attended)}
              max={current.sessions}
            />
          </label>
          <label>
            Balance in seconds
            <input type="number" name="balance" required min="0" max="600" />
          </label>
          <label>
            Focus (1–5)
            <input required type="number" min={1} max={5} name="focus" />
          </label>
          <label>
            Movement comfort (1–5)
            <input required type="number" min={1} max={5} name="mobility" />
          </label>
          <label>
            What you observed
            <input required maxLength={500} name="note" />
          </label>
          <label>
            Next practice
            <input required maxLength={220} name="next" />
          </label>
          {status === "error" && (
            <p role="alert">
              Couldn’t confirm this entry. Check the date, access and existing entries before
              retrying.
            </p>
          )}
          <button disabled={status === "busy"}>
            {status === "busy" ? "Saving…" : "Save check-in for " + current.name}
          </button>
        </form>
      )}
    </section>
  );
}
