import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Checkin, type Assignment, Checkout, Practice } from "@/lib/class-pass/view";
import { invoiceLink, type Report } from "@/lib/class-pass/rules";
import { Access, Discover, Invoices, type Booking } from "@/lib/class-pass/portal";
import { waHref } from "@/lib/wa";

export const Route = createFileRoute("/class-pass")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "My practice | Yog Jivan" },
      { name: "robots", content: "noindex,nofollow" },
      { name: "referrer", content: "no-referrer" },
    ],
  }),
  headers: () => ({
    "Cache-Control": "private, no-store",
    "X-Robots-Tag": "noindex, nofollow",
    "Referrer-Policy": "no-referrer",
  }),
  component: MyPractice,
});
function MyPractice() {
  const [data, set] = useState<"loading" | "login" | "error" | Report[]>("loading");
  const [roster, setRoster] = useState<Assignment[]>([]);
  const [bills, setBills] = useState<Booking[] | null>([]);
  const [logoutError, failLogout] = useState(false);
  useEffect(() => {
    if (import.meta.env.VITE_YJ_PASS_SANDBOX !== "yes") return;
    if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) {
      set("error");
      return;
    }
    let controller: AbortController | undefined;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, s) => {
      controller?.abort();
      setBills([]);
      if (!s) {
        setRoster([]);
        set("login");
        return;
      }
      set("loading");
      controller = new AbortController();
      const signal = controller.signal;
      fetch("/api/public/class-pass?mode=bookings", {
        method: "POST",
        headers: { Authorization: "Bearer " + s.access_token },
        signal,
        cache: "no-store",
      })
        .then(async (r) => {
          if (!r.ok) throw Error();
          const b = await r.json();
          if (!signal.aborted) setBills(b.bookings);
        })
        .catch(() => {
          if (!signal.aborted) setBills(null);
        });
      fetch("/api/public/class-pass?mode=reports", {
        method: "POST",
        headers: { Authorization: "Bearer " + s.access_token },
        signal,
        cache: "no-store",
      })
        .then(async (r) => {
          if (!r.ok) throw Error();
          const v = await r.json();
          if (!Array.isArray(v.reports)) throw Error();
          if (!signal.aborted) {
            setRoster(v.roster || []);
            set(v.reports);
          }
        })
        .catch(() => {
          if (!signal.aborted) set("error");
        });
    });
    return () => {
      controller?.abort();
      subscription.unsubscribe();
    };
  }, []);
  const loggedIn = Array.isArray(data);
  useEffect(() => {
    if (!loggedIn) return;
    const until = Date.now() + 30 * 60 * 1000;
    const lock = () => {
      if (Date.now() < until) return;
      setRoster([]);
      setBills([]);
      set("error");
      void supabase.auth
        .signOut({ scope: "local" })
        .then(({ error }) => {
          if (error) failLogout(true);
        })
        .catch(() => failLogout(true));
    };
    const timer = window.setTimeout(lock, 30 * 60 * 1000);
    window.addEventListener("pageshow", lock);
    document.addEventListener("visibilitychange", lock);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pageshow", lock);
      document.removeEventListener("visibilitychange", lock);
    };
  }, [loggedIn]);
  const sandbox = import.meta.env.VITE_YJ_PASS_SANDBOX === "yes";
  if (!sandbox)
    return (
      <main className="yj-pass">
        <div>
          <a href="/">Return to Yog Jivan</a>
          <p>Member preview is unavailable here.</p>
        </div>
      </main>
    );
  const redirectTo = window.location.origin + "/class-pass";
  const auth = "/auth?next=%2Fclass-pass";
  return (
    <main className="yj-pass">
      <div>
        <a className="yj-id" href="/">
          Yog Jivan · My practice
        </a>
        {(!Array.isArray(data) || !data.length) && <h1>My classes</h1>}
        <small>Test environment · no real payments</small>
        {data === "login" && (
          <details className="yj-guest">
            <summary>Pay with a booking code · No login needed</summary>
            <Checkout
              lookup={async (code) => {
                const response = await fetch("/api/public/class-pass?mode=quote", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ code }),
                  cache: "no-store",
                });
                if (!response.ok) throw Error();
                const q = await response.json();
                if (!invoiceLink(q.link)) throw Error();
                return q;
              }}
            />
          </details>
        )}
        {data === "login" && (
          <>
            <Access
              google={
                import.meta.env.VITE_YJ_GOOGLE === "yes"
                  ? async () => {
                      const r = await supabase.auth.signInWithOAuth({
                        provider: "google",
                        options: { redirectTo },
                      });
                      if (r.error) throw r.error;
                    }
                  : undefined
              }
              magic={
                import.meta.env.VITE_YJ_MAGIC === "yes"
                  ? async (email) => {
                      const r = await supabase.auth.signInWithOtp({
                        email,
                        options: { emailRedirectTo: redirectTo },
                      });
                      if (r.error) throw r.error;
                    }
                  : undefined
              }
              onLogin={() => location.assign(auth)}
              onSignup={() => location.assign(auth + "&mode=join")}
            />
          </>
        )}
        {Array.isArray(data) &&
          (bills ? (
            data.length && bills.length && bills.every((b) => b.state === "paid") ? (
              <details>
                <summary>View paid bookings ({bills.length})</summary>
                <Invoices bookings={bills} />
              </details>
            ) : (
              <Invoices bookings={bills} />
            )
          ) : (
            <p role="alert">
              We couldn’t check your payments. Please contact us before paying again.
            </p>
          ))}
        {data === "loading" ? (
          <p role="status">Checking your account…</p>
        ) : data === "login" ? (
          <Discover />
        ) : data === "error" ? (
          <p role="alert">
            We can’t open your report. Your session may have expired. Sign out and sign in again.
            You don’t need to pay again.
          </p>
        ) : (
          <>
            {roster.length > 0 && (
              <Checkin
                roster={roster}
                save={async (entry) => {
                  const { data } = await supabase.auth.getSession();
                  if (!data.session) throw Error();
                  const { kind, ...body } = entry;
                  const result = await fetch(
                    "/api/public/class-pass?mode=" + (kind === "lesson" ? "lesson" : "checkin"),
                    {
                      method: "POST",
                      headers: {
                        "Content-Type": "application/json",
                        Authorization: "Bearer " + data.session.access_token,
                      },
                      body: JSON.stringify(body),
                      cache: "no-store",
                    },
                  );
                  if (result.status !== 201) throw Error();
                  setRoster((previous) =>
                    previous.map((person) =>
                      person.seat === entry.seat
                        ? { ...person, attended: Number(entry.attended) }
                        : person,
                    ),
                  );
                }}
              />
            )}
            {(data.length > 0 || (!roster.length && !bills?.length)) && (
              <Practice
                reports={data}
                open={async (id) => {
                  const { data } = await supabase.auth.getSession();
                  if (!data.session) throw Error();
                  const res = await fetch("/api/public/class-pass?mode=clip", {
                    method: "POST",
                    headers: {
                      "Content-Type": "application/json",
                      Authorization: "Bearer " + data.session.access_token,
                    },
                    body: JSON.stringify({ id }),
                    cache: "no-store",
                  });
                  if (!res.ok) throw Error();
                  const { url } = await res.json();
                  if (
                    new URL(url).protocol !== "https:" ||
                    new URL(url).origin !== new URL(import.meta.env.VITE_SUPABASE_URL).origin
                  )
                    throw Error();
                  return url;
                }}
              />
            )}
          </>
        )}
        {logoutError && (
          <p role="alert">
            Sign-out could not be confirmed. Please retry before leaving this device.
          </p>
        )}
        {(Array.isArray(data) || data === "error" || logoutError) && (
          <button
            className="yj-alt"
            onClick={async () => {
              setRoster([]);
              setBills([]);
              set("loading");
              try {
                const r = await supabase.auth.signOut({ scope: "local" });
                failLogout(!!r.error);
                set(r.error ? "error" : "login");
              } catch {
                failLogout(true);
                set("error");
              }
            }}
          >
            Sign out
          </button>
        )}
        <a className="yj-btn" href={waHref()}>
          Ask the team on WhatsApp
        </a>
      </div>
    </main>
  );
}
