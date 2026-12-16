import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { ArrowRight, Eye, EyeOff, Loader2, Sunrise } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { sanitizeAuthRedirect } from "@/lib/auth-redirect";
import { Dawn } from "@/components/site/Dawn";

export const Route = createFileRoute("/auth")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>): { next: string; mode?: "signup" } => {
    const next = sanitizeAuthRedirect(s.next);
    return { next, mode: next === "/member" && s.mode === "signup" ? "signup" : undefined };
  },
  headers: () => ({
    "Cache-Control": "private, no-store",
    "X-Robots-Tag": "noindex, nofollow",
    "Referrer-Policy": "no-referrer",
  }),
  head: () => ({
    meta: [
      { title: "Sign in | Yog Jivan" },
      {
        name: "description",
        content: "Sign in to Yog Jivan or create an account using your email address.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { next, mode } = Route.useSearch();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signup, setSignup] = useState(mode === "signup");
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState(false);
  const pending = useRef(false);
  const emailField = useRef<HTMLInputElement>(null);

  function changeMode() {
    if (pending.current) return;
    setSignup(!signup);
    setPassword("");
    setShown(false);
    setError("");
    setConfirm(false);
    emailField.current?.focus();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pending.current || confirm) return;
    pending.current = true;
    setBusy(true);
    setShown(false);
    setError("");
    try {
      const origin = window.location.origin;
      const path = sanitizeAuthRedirect(next, origin);
      const credentials = { email: email.trim(), password };
      const result = signup
        ? await supabase.auth.signUp({
            ...credentials,
            options: { emailRedirectTo: new URL(path, origin).toString() },
          })
        : await supabase.auth.signInWithPassword(credentials);
      if (result.error) {
        setError(
          result.error.status === 429
            ? "Too many attempts. Please wait a few minutes before trying again."
            : signup
              ? "We couldn’t complete sign-up. Check your details or try signing in."
              : "We couldn’t sign you in. Check your email and password, and make sure you’ve confirmed your email.",
        );
        return;
      }
      if (signup && !result.data?.session) {
        setPassword("");
        setConfirm(true);
        return;
      }
      window.location.assign(path);
    } catch {
      setError("We couldn’t connect. Check your connection and try again.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  const intro = signup
    ? "Use an email address you can access. We may send a confirmation link."
    : next.startsWith("/.lovable/oauth/")
      ? "Sign in to review the access requested by your connected app."
      : next.startsWith("/admin/")
        ? "Use the email linked to your staff account. Access depends on your assigned role."
        : "Enter the email and password you use for Yog Jivan.";

  return (
    <section className="yj-auth pt-28" aria-labelledby="auth-title">
      <div className="yj-auth-panel">
        <div className="yj-auth-art" aria-hidden="true">
          <Dawn />
        </div>
        <div className="yj-auth-body">
          <div className="yj-auth-mark">
            <Sunrise size={20} aria-hidden="true" /> Yog Jivan
          </div>
          <h1 id="auth-title">
            {confirm ? "Check your inbox" : signup ? "Create your account" : "Welcome back"}
          </h1>
          {confirm ? (
            <p role="status">
              If you receive a confirmation email, open the link to finish signing up. Check your
              spam folder too.
            </p>
          ) : (
            <>
              <p>{intro}</p>
              <form
                aria-label={signup ? "Create an account" : "Sign in"}
                aria-busy={busy}
                onSubmit={submit}
              >
                <label htmlFor="yj-email">Email address</label>
                <input
                  ref={emailField}
                  type="email"
                  required
                  id="yj-email"
                  name="email"
                  disabled={busy}
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError("");
                  }}
                  placeholder="you@example.com"
                />
                <label htmlFor="yj-password">Password</label>
                <div className="yj-auth-pass">
                  <input
                    id="yj-password"
                    name="password"
                    type={shown ? "text" : "password"}
                    required
                    minLength={signup ? 15 : undefined}
                    value={password}
                    disabled={busy}
                    autoComplete={signup ? "new-password" : "current-password"}
                    aria-describedby={signup ? "yj-pass-note" : undefined}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError("");
                    }}
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setShown(!shown)}
                    aria-label={shown ? "Hide password" : "Show password"}
                  >
                    {shown ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
                {signup && <p id="yj-pass-note">Use at least 15 characters.</p>}
                {error && <p role="alert">{error}</p>}
                <button className="btn-gold" disabled={busy} type="submit">
                  {busy ? "Please wait…" : signup ? "Create account" : "Sign in"}
                  {busy ? <Loader2 className="animate-spin" size={18} /> : <ArrowRight size={18} />}
                </button>
              </form>
            </>
          )}
          <button type="button" disabled={busy} className="yj-auth-switch" onClick={changeMode}>
            {signup ? (
              <>
                Already have an account? <strong>Sign in</strong>
              </>
            ) : (
              <>
                Need an account? <strong>Sign up</strong>
              </>
            )}
          </button>
          <a href="/contact" className="yj-auth-help">
            Get help signing in
          </a>
        </div>
      </div>
    </section>
  );
}
