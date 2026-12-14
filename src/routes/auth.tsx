import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";

import { sanitizeAuthRedirect } from "@/lib/auth-redirect";

function safeNext(value: unknown): string {
  return sanitizeAuthRedirect(value);
}

export const Route = createFileRoute("/auth")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>): { next: string; mode?: "signup" } => {
    const next = safeNext(s.next);
    return { next, mode: next === "/member" && s.mode === "signup" ? "signup" : undefined };
  },
  headers: () => ({ "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer" }),
  head: () => ({
    meta: [
      { title: "Sign in | Yog Jivan Sanctuary" },
      { name: "description", content: "Sign in to your Yog Jivan Sanctuary account to authorize connected apps and integrations." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Sign in — Yog Jivan Sanctuary" },
      { property: "og:description", content: "Sign in to authorize connected apps for Yog Jivan Sanctuary." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { next, mode: initialMode } = Route.useSearch();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"signin" | "signup">(next === "/member" && initialMode === "signup" ? "signup" : "signin");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const origin = window.location.origin;
      const safePath = sanitizeAuthRedirect(next, origin);
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: new URL(safePath, origin).toString() } });
        if (error) {
          setMessage("Could not complete sign-up. Try signing in or contact Yog Jivan for help.");
          return;
        }
        if (data.session && safePath === "/member") {
          window.location.assign(safePath);
          return;
        }
        setMessage("If this address can register, you’ll receive an email to continue.");
        return;
      }
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setMessage("Could not sign in. Check your email and password, or wait before trying again.");
        return;
      }
      window.location.assign(safePath);
    } catch {
      setMessage("Could not finish this request. Please try again shortly.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="container-luxe section-pad pt-28 md:pt-32 max-w-md">
      <h1 className="text-2xl font-semibold">
        {mode === "signin" ? "Sign in" : "Create your account"}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {next === "/member"
          ? mode === "signup"
            ? "Use the email you gave Yog Jivan. Verify it to get started. Your classes appear once your membership is linked."
            : "Use the email and password linked to your membership."
          : "Your account is used to authorize connected apps and integrations."}
      </p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          aria-label="Email"
          autoComplete="email"
          className="w-full rounded-xl border border-[color:var(--gold)]/25 bg-transparent px-4 py-3 text-sm"
        />
        <input
          type="password"
          required
          minLength={mode === "signup" ? 15 : undefined}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          aria-label="Password"
          autoComplete={mode === "signin" ? "current-password" : "new-password"}
          className="w-full rounded-xl border border-[color:var(--gold)]/25 bg-transparent px-4 py-3 text-sm"
        />
        {mode === "signup" && <p className="text-sm text-muted-foreground">Use a unique password with at least 15 characters.</p>}
        {message && <p role="alert" className="text-sm text-muted-foreground">{message}</p>}
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-full bg-[color:var(--gold)] px-6 py-3 text-sm font-medium text-black disabled:opacity-60"
        >
          {busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Sign up"}
        </button>
      </form>
      <button
        type="button"
        disabled={busy}
        onClick={() => { setPassword(""); setMessage(null); setMode(mode === "signin" ? "signup" : "signin"); }}
        className="mt-4 text-sm text-[color:var(--gold)] hover:underline"
      >
        {mode === "signin" ? "Need an account? Sign up" : "Already have an account? Sign in"}
      </button>
    </section>
  );
}
