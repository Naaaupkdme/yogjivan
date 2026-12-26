import { date } from "./Trends";
export { Trends } from "./Trends";
import { useState } from "react";
import type { Report } from "./rules";

export function Access({
  onLogin,
  onSignup,
  google,
  magic,
}: {
  onLogin: () => void;
  onSignup: () => void;
  google?: () => Promise<void>;
  magic?: (email: string) => Promise<void>;
}) {
  const [status, set] = useState<"idle" | "busy" | "sent" | "error">("idle");
  async function run(action: () => Promise<void>, mail = false) {
    if (status === "busy") return;
    set("busy");
    try {
      await action();
      set(mail ? "sent" : "idle");
    } catch {
      set("error");
    }
  }
  return (
    <section className="yj-card">
      <small>Member portal</small>
      <h2>Your practice, in one place</h2>
      <p>Open your booking, check progress and see what to practise next.</p>
      {google && (
        <button disabled={status === "busy"} onClick={() => run(google)}>
          Continue with Google
        </button>
      )}
      {magic && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const email = String(new FormData(e.currentTarget).get("email")).trim();
            void run(() => magic(email), true);
          }}
        >
          <label>
            Your booking email
            <input
              required
              type="email"
              name="email"
              autoComplete="email"
              maxLength={254}
              placeholder="you@example.com"
              disabled={status === "busy"}
              onChange={() => set("idle")}
            />
          </label>
          <button disabled={status === "busy" || status === "sent"} className="yj-alt">
            Email me a sign-in link
          </button>
        </form>
      )}
      {status === "sent" && (
        <p role="status" className="yj-next">
          Check your inbox, including spam. Open the link on this device.
        </p>
      )}
      {status === "error" && (
        <p role="alert">We couldn’t start sign-in. Please try the password option below.</p>
      )}
      {(magic || google) && (
        <p className="yj-sub">
          First visit? Continuing creates your account. We use your email for access and booking
          updates. Each adult needs their own email.
        </p>
      )}
      <div className="yj-row">
        <button className="yj-alt" onClick={onLogin}>
          Sign in
        </button>
        <button className="yj-alt" onClick={onSignup}>
          Create an account
        </button>
      </div>
    </section>
  );
}
export type Booking = {
  label: string;
  state: "paid" | "pending" | "review";
  sessions: number;
  people: number;
  total: string;
  link: string | null;
};
export function Invoices({ bookings, simulate }: { bookings: Booking[]; simulate?: () => void }) {
  return (
    <>
      {bookings.map((item, i) => (
        <section key={i} className="yj-card">
          <small>
            My bookings ·{" "}
            {item.state === "paid" ? "Paid" : item.link ? "Payment due" : "Checking payment"}
          </small>
          <h2>{item.label}</h2>
          <p>
            {item.sessions} session{item.sessions > 1 ? "s" : ""} · {item.people}{" "}
            {item.people === 1 ? "person" : "people"} · <strong>{item.total}</strong> total
          </p>
          {item.state === "paid" ? (
            <p>Payment confirmed. Your teacher will confirm your class time separately.</p>
          ) : item.link && item.state === "pending" ? (
            simulate ? (
              <button onClick={simulate}>View test invoice</button>
            ) : (
              <a className="yj-btn" rel="noreferrer" href={item.link}>
                Review on PayPal sandbox
              </a>
            )
          ) : (
            <p>Don’t pay again while we check your booking.</p>
          )}
        </section>
      ))}
    </>
  );
}
export function Discover({ preview }: { preview?: (key: string) => void }) {
  const items = [
    ["Group", "Try a free live class in a group of up to eight.", "/online-yoga-classes"],
    ["Private", "Book a free 60-minute one-to-one demo.", "/private-online-yoga"],
    ["Couples", "Two people, one shared booking.", "/online-couples-yoga"],
    ["Family", "A shared class for three or four people.", "/online-family-yoga"],
  ];
  return (
    <section className="yj-card">
      <small>New to Yog Jivan?</small>
      <h2>Find a class</h2>
      {items.map(([name, desc, path]) => (
        <a
          className="yj-offer"
          key={name}
          href={path}
          onClick={(e) => {
            if (preview) {
              e.preventDefault();
              preview(name.toLowerCase());
            }
          }}
        >
          <strong>
            {name} yoga <span aria-hidden="true">↗</span>
          </strong>
          <span>{desc}</span>
        </a>
      ))}
    </section>
  );
}
export function Replays({
  clips,
  open,
}: {
  clips: Report["clips"];
  open?: (id: string) => Promise<string>;
}) {
  const [url, setUrl] = useState("");
  const [message, msg] = useState("");
  const [loading, set] = useState(false);
  return (
    <section className="yj-card yj-replay">
      <small>Private library</small>
      <h3>Practice clips</h3>
      {clips?.length ? (
        clips.map((c) => (
          <div key={c.id}>
            <button
              className="yj-alt"
              disabled={loading}
              onClick={async () => {
                setUrl("");
                msg("");
                if (!open) {
                  msg("Demo only. No personal video is attached.");
                  return;
                }
                set(true);
                try {
                  setUrl(await open(c.id));
                } catch {
                  msg("Clip unavailable. Ask your teacher to check access.");
                } finally {
                  set(false);
                }
              }}
            >
              {c.title} · Play
            </button>
            <span className="yj-sub">Available until {date(c.expires)} UTC</span>
          </div>
        ))
      ) : (
        <p>
          When you agree to a personal clip, your teacher can share it here. Recording is optional.
        </p>
      )}
      {message && <p role="status">{message}</p>}
      {url && (
        <>
          <video
            src={url}
            controls
            playsInline
            preload="metadata"
            controlsList="nodownload"
            onError={() => msg("Link expired or unavailable. Open the clip again.")}
          />
          <button className="yj-alt" onClick={() => setUrl("")}>
            Close player
          </button>
        </>
      )}
    </section>
  );
}
