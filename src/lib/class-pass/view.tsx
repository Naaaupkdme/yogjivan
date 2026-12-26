import { standardSetup } from "./movement";
import { useState } from "react";
import { labels, type Report } from "./rules";
import "./pass.css";
import { Trends, Replays } from "./portal";

export function Practice({
  reports,
  open,
}: {
  reports: Report[];
  open?: (id: string) => Promise<string>;
}) {
  const [index, set] = useState(0);
  const member = reports[index] ?? reports[0];
  const notes = [...(member?.lessons ?? [])].sort((a, b) => b.lesson - a.lesson);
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
      <section className="yj-card yj-dashboard">
        <div className="yj-intro">
          <div>
            <small>{labels[member.format]} · Personal report</small>
            <h2>{member.name}’s practice</h2>
          </div>
          <div>
            <b>
              {member.attended} of {member.sessions}
            </b>{" "}
            sessions attended · {member.sessions - member.attended} left
            <progress aria-label="My attendance" value={member.attended} max={member.sessions} />
          </div>
        </div>
        {notes.length > 0 && (
          <div className="yj-journal">
            <article className="yj-next">
              <small>
                Latest session note · {notes[0].lesson} of {member.sessions}
              </small>
              <div>{notes[0].day}</div>
              <p>{notes[0].note}</p>
              <strong>Next practice</strong>
              <p>{notes[0].next}</p>
            </article>
            {notes.length > 1 && (
              <details key={index}>
                <summary>Earlier session notes ({notes.length - 1})</summary>
                {notes.slice(1).map((l) => (
                  <article className="yj-next" key={l.lesson}>
                    <strong>
                      Session {l.lesson} · {l.day}
                    </strong>
                    <p>{l.note}</p>
                    <strong>Next practice</strong>
                    <p>{l.next}</p>
                  </article>
                ))}
              </details>
            )}
          </div>
        )}
        <Trends key={index} reviews={member.reviews} />
        {(member.reviews.length > 0 || !!member.lessons?.length) && (
          <button className="yj-alt" onClick={() => window.print()}>
            Print or save my report
          </button>
        )}
      </section>
      <Replays key={index} clips={member.clips} open={open} />
      <p className="yj-sub">
        Only your own check-ins appear here. Other adults in a shared booking sign in separately.
      </p>
    </>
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
  const [short, toggle] = useState(false);
  const current = roster[index];
  const canLog =
    current &&
    ["private", "couples"].includes(current.format) &&
    current.attended < current.sessions;
  const quick = canLog && short;
  if (!current) return null;
  return (
    <section className="yj-card yj-teacher">
      <div className="yj-intro">
        <div>
          <small>Teacher · Assigned members</small>
          <h2>{quick ? "Add a session note" : "Record a check-in"}</h2>
        </div>
        <div>
          <b>
            {current.attended} of {current.sessions}
          </b>{" "}
          attended · {current.sessions - current.attended} left
          <progress
            aria-label="Member attendance"
            value={current.attended}
            max={current.sessions}
          />
        </div>
      </div>
      <label>
        Member
        <select
          value={index}
          disabled={status === "busy"}
          onChange={(e) => {
            pick(Number(e.target.value));
            toggle(false);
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
      {canLog && status !== "saved" && (
        <div className="yj-range">
          <button
            type="button"
            disabled={status === "busy"}
            aria-pressed={!quick}
            onClick={() => {
              toggle(false);
              mark("idle");
            }}
          >
            Full check-in
          </button>
          <button
            type="button"
            disabled={status === "busy"}
            aria-pressed={quick}
            onClick={() => {
              toggle(true);
              mark("idle");
            }}
          >
            Session note
          </button>
        </div>
      )}
      {status === "saved" ? (
        <p role="status">Check-in saved for {current.name}. It is now in their personal report.</p>
      ) : (
        <form
          key={current.seat}
          onSubmit={async (e) => {
            e.preventDefault();
            if (status === "busy") return;
            const row = new FormData(e.currentTarget);
            if (
              (row.get("backbend_cm") || row.get("reach_cm")) &&
              !String(row.get("protocol") || "").trim()
            ) {
              mark("error");
              return;
            }
            mark("busy");
            try {
              if (quick)
                await save({
                  kind: "lesson",
                  seat: current.seat,
                  day: row.get("day"),
                  attended: current.attended + 1,
                  note: row.get("note"),
                  next: row.get("next"),
                });
              else
                await save({
                  seat: current.seat,
                  day: row.get("day"),
                  attended: Number(row.get("attended")),
                  balance: Number(row.get("balance")),
                  focus: Number(row.get("focus")),
                  mobility: Number(row.get("mobility")),
                  backbend_cm: row.get("backbend_cm") ? Number(row.get("backbend_cm")) : null,
                  reach_cm: row.get("reach_cm") ? Number(row.get("reach_cm")) : null,
                  meditation_min: row.get("meditation_min")
                    ? Number(row.get("meditation_min"))
                    : null,
                  protocol: String(row.get("protocol") || "").trim() || null,
                  note: row.get("note"),
                  next: row.get("next"),
                });
              mark("saved");
            } catch {
              mark("error");
            }
          }}
        >
          <p className="yj-sub">
            {quick
              ? "Write one observation and the next step."
              : "Use the same balance setup. Ask the member to rate focus and movement comfort from 1 (low) to 5 (high)."}{" "}
            Leave out diagnoses and contact details.
          </p>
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
          {quick && (
            <p>
              Session {current.attended + 1} of {current.sessions}. Saving counts one class. Use one
              entry per session.
            </p>
          )}
          <fieldset className="yj-fields" disabled={quick} hidden={quick}>
            <legend>Attendance &amp; measurements</legend>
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
            <details>
              <summary>Range and meditation · optional</summary>
              <p className="yj-sub">
                Measure the same comfortable position with the same support. Skip any measurement
                that cannot be repeated consistently.
              </p>
              <label>
                Setup name, required for gaps
                <span className="yj-sub">
                  Use “{standardSetup}” only for the illustrated checks. Kneeling backbend measures
                  vertical fingertip distance to the same block. Standing forward reach measures
                  fingertip distance to the floor. Give any changed support or position a new name.
                </span>
                <input
                  list="yj-setups"
                  name="protocol"
                  maxLength={64}
                  placeholder="Use the same name each time"
                />
                <datalist id="yj-setups">
                  <option value={standardSetup} />
                </datalist>
              </label>
              <label>
                Backbend reference gap (cm)
                <input type="number" name="backbend_cm" min="0" max="300" step="0.1" />
              </label>
              <label>
                Forward reach gap (cm)
                <input type="number" name="reach_cm" min="0" max="300" step="0.1" />
              </label>
              <label>
                Meditation (minutes)
                <input type="number" name="meditation_min" min="0" max="180" />
              </label>
            </details>
          </fieldset>
          <h3>For {current.name}’s personal report</h3>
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
              Couldn’t confirm this entry. Check the setup name, date, access and existing entries
              before retrying.
            </p>
          )}
          <button disabled={status === "busy"}>
            {status === "busy"
              ? "Saving…"
              : (quick ? "Save note for " : "Save check-in for ") + current.name}
          </button>
        </form>
      )}
    </section>
  );
}
