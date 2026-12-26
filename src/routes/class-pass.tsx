import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Checkin, type Assignment, Checkout, Practice, Welcome } from "@/lib/class-pass/view";
import { invoiceLink, type Report } from "@/lib/class-pass/rules";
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
  useEffect(() => {
    if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) {
      set("error");
      return;
    }
    let controller: AbortController | undefined;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, s) => {
      controller?.abort();
      if (!s) {
        setRoster([]);
        set("login");
        return;
      }
      set("loading");
      controller = new AbortController();
      const signal = controller.signal;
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
  const auth = "/auth?next=%2Fclass-pass";
  return (
    <main className="yj-pass">
      <div>
        <a className="yj-id" href="/">
          Yog Jivan · My practice
        </a>
        {import.meta.env.VITE_YJ_PASS_SANDBOX === "yes" && (
          <details>
            <summary>Have a booking code? Pay without signing in</summary>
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
        {data === "loading" ? (
          <p role="status">Checking your account…</p>
        ) : data === "login" ? (
          <Welcome
            onLogin={() => location.assign(auth)}
            onSignup={() => location.assign(auth + "&mode=join")}
          />
        ) : data === "error" ? (
          <p role="alert">
            We can’t open your report right now. Please try again later. You don’t need to pay
            again.
          </p>
        ) : (
          <>
            {roster.length > 0 && (
              <Checkin
                roster={roster}
                save={async (entry) => {
                  const { data } = await supabase.auth.getSession();
                  if (!data.session) throw Error();
                  const result = await fetch("/api/public/class-pass?mode=checkin", {
                    method: "POST",
                    headers: {
                      "Content-Type": "application/json",
                      Authorization: "Bearer " + data.session.access_token,
                    },
                    body: JSON.stringify(entry),
                    cache: "no-store",
                  });
                  if (result.status !== 201) throw Error();
                }}
              />
            )}
            {(!roster.length || data.length > 0) && <Practice reports={data} />}
          </>
        )}
        {Array.isArray(data) && (
          <button
            className="yj-alt"
            onClick={() => {
              setRoster([]);
              set("login");
              void supabase.auth.signOut({ scope: "local" });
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
