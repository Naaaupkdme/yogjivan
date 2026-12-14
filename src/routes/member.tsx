import { createFileRoute, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { LogOut, Mail, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getMemberPortal, getPortalAuthOptions } from "@/lib/member/portal.functions";
import { workspaceByRole, workspaceLabels, type PortalSnapshot } from "@/lib/member/portal-model";
import { MemberDashboard, TeacherDashboard, field, panel, primary, secondary } from "@/lib/member/portal-view";
import { OwnerWorkspace } from "@/lib/member/owner-view";
import { StaffWorkspace } from "@/lib/member/staff-view";

export const Route = createFileRoute("/member")({
  ssr: "data-only",
  headers: () => ({ "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer" }),
  head: () => ({ meta: [{ title: "Member portal | Yog Jivan" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: MemberPortal,
});

function MemberPortal() {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: state => state.location.pathname.replace(/\/+$/, "") });
  const [userId, setUserId] = useState<string | null | undefined>();
  const [result, setResult] = useState<{ user: string; value: PortalSnapshot | null }>();
  const [error, setError] = useState<string | null>(null);
  const [retry, retryLoad] = useState(0);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") setResult(undefined);
      if (event === "MFA_CHALLENGE_VERIFIED") retryLoad(v => v + 1);
      setUserId(session?.user.id ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!userId) return;
    let current = true;
    setError(null);
    getMemberPortal().then(value => { if (current) setResult({ user: userId, value }); })
      .catch(() => { if (current) setError(userId); });
    return () => { current = false; };
  }, [userId, retry]);

  const identity = userId && result?.user === userId ? result.value : null;
  const workspace = identity ? workspaceByRole[identity.role] : null;
  const assignedPath = workspace ? `/member/${workspace}` : null;
  useEffect(() => {
    if (workspace && pathname === "/member") {
      void navigate({ to: "/member/$workspace", params: { workspace }, replace: true });
    }
  }, [navigate, pathname, workspace]);

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="border-b border-gold/15 px-4 sm:px-8">
        <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-3">
          <a href="/" className="flex min-h-11 items-center gap-3 font-display text-lg text-gold" aria-label="Yog Jivan home">YOG JIVAN <span className="border-l border-gold/30 pl-3 font-sans text-xs text-foreground">{workspace && pathname === assignedPath ? workspaceLabels[workspace] : "Yog Jivan account"}</span></a>
          {userId && <button type="button" className={secondary} onClick={async () => {
            const { error: signOutError } = await supabase.auth.signOut({ scope: "local" });
            if (signOutError) setError(userId);
            else { setResult(undefined); setUserId(null); void navigate({ to: "/member", replace: true }); }
          }}><LogOut size={15} /> Sign out</button>}
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-7 sm:px-8 sm:py-10">
        {userId === undefined ? <p role="status">Checking your sign-in…</p>
          : !userId ? pathname === "/member" ? <PortalSignIn /> : <div className={panel}><h1 className="font-display text-3xl">Sign in to continue</h1><a className={primary + " mt-4"} href="/member">Go to sign-in</a></div>
          : error === userId ? <div className={panel}><p role="alert">Could not open the portal. Check your connection and try again.</p><button className={secondary + " mt-4"} onClick={() => retryLoad(v => v + 1)}>Retry</button></div>
          : result?.user !== userId ? <p role="status">Loading your member portal…</p>
          : !result.value ? <div className={panel + " max-w-xl"}><h1 className="font-display text-3xl">Your account is signed in</h1><p className="mt-2 text-muted-foreground">Ask Yog Jivan to link your membership to this email.</p><a className={primary + " mt-4"} href="mailto:hello@yogjivan.com">Contact Yog Jivan</a></div>
          : pathname === "/member" ? <p role="status">Opening your dashboard…</p>
          : pathname !== assignedPath ? <section className={panel + " max-w-xl"}><h1 className="font-display text-3xl">This workspace belongs to another role</h1>
            <p className="mt-2 text-muted-foreground">Open the dashboard assigned to your account.</p>
            <a className={primary + " mt-4"} href={assignedPath ?? "/member"}>Open my dashboard</a></section>
          : result.value.role !== "member" ? <StaffVerification key={userId} identity={result.value} onChange={() => retryLoad(v => v + 1)} />
          : <MemberDashboard value={result.value} onChange={() => retryLoad(v => v + 1)} />}
      </main>
    </div>
  );
}

function PortalSignIn() {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [authOptions, setAuthOptions] = useState<{ google: boolean; email: boolean }>();
  useEffect(() => {
    let current = true;
    getPortalAuthOptions().then(flags => { if (current) setAuthOptions(flags); })
      .catch(() => { if (current) setAuthOptions({ google: false, email: true }); });
    return () => { current = false; };
  }, []);


  async function emailLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    setBusy(true);
    try {
      await supabase.auth.signInWithOtp({
        email, options: { shouldCreateUser: false, emailRedirectTo: new URL("/member", window.location.origin).href },
      });
      setMessage("If this email has an account, a sign-in link will arrive shortly.");
    } catch {
      setMessage("Could not request a link. Try again or use your existing password.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={panel + " mx-auto max-w-md"}>
      <ShieldCheck className="text-gold" size={28} />
      <h1 className="mt-3 font-display text-3xl sm:text-4xl">Your Yog Jivan account</h1>
      <p className="mt-2 text-sm text-muted-foreground">Already a member? Sign in with the email linked to your classes.</p>
      {authOptions?.email && <a className={secondary + " mt-4 w-full"} href="/auth?next=%2Fmember&mode=signup">New here? Sign up with email</a>}
      {authOptions?.email !== false && <form className="mt-5 space-y-4" onSubmit={emailLink}>
        <label className="block text-sm">Email<input className={field} name="email" type="email" required autoComplete="email" maxLength={254} /></label>
        <button className={primary + " w-full"} type="submit" disabled={busy}><Mail aria-hidden="true" size={17} /> {busy ? "Please wait…" : "Email me a sign-in link"}</button>
      </form>}
      {authOptions?.google ? <button className="mt-3 flex min-h-11 w-full items-center justify-center gap-3 rounded-lg border border-[#747775] bg-white px-3 text-sm font-medium text-[#1f1f1f] hover:bg-[#f8faff] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold disabled:opacity-60" type="button" disabled={busy} onClick={async () => {
        setBusy(true);
        try {
          const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: new URL("/member", window.location.origin).href } });
          if (error) setMessage("Google sign-in is unavailable. Use your email link or password.");
        } catch {
          setMessage("Google sign-in is unavailable. Use your email link or password.");
        } finally {
          setBusy(false);
        }
      }}><img src="/google-signin-g.png" width={18} height={18} alt="" /> Continue with Google</button>
        : authOptions && <p className="mt-4 text-sm text-muted-foreground">Google sign-in is unavailable. Use email or contact us.</p>}
      {message && <p className="mt-4 text-sm text-muted-foreground" role="status">{message}</p>}
      {authOptions?.email !== false && <a className="mt-4 inline-flex min-h-11 items-center text-sm text-gold underline underline-offset-4" href="/auth?next=%2Fmember">Sign in with password</a>}
      <div className="mt-4 border-t border-gold/15 pt-4 text-sm text-muted-foreground">
        <p>No account needed for a trial. <a className="text-gold underline underline-offset-4" href="/online-yoga-classes">Explore online classes</a></p>
        <a className="mt-1 inline-flex min-h-9 items-center text-gold underline underline-offset-4" href="mailto:hello@yogjivan.com?subject=Yog%20Jivan%20account%20access">Get help linking an existing plan</a>
      </div>
    </section>
  );
}

function StaffVerification({ identity, onChange }: { identity: PortalSnapshot; onChange: () => void }) {
  const [ready, setReady] = useState<boolean>();
  const [factor, setFactor] = useState<string | null>(null);
  const [setup, setSetup] = useState<{ qr: string; secret: string } | null>(null);
  const [message, setMessage] = useState("");
  const [working, setWorking] = useState(false);
  const busy = useRef(false);

  useEffect(() => {
    let current = true;
    Promise.all([supabase.auth.mfa.getAuthenticatorAssuranceLevel(), supabase.auth.mfa.listFactors()])
      .then(([level, factors]) => {
        if (!current) return;
        if (level.error || factors.error) throw new Error("MFA lookup failed");
        setReady(level.data.currentLevel === "aal2");
        setFactor(factors.data.totp.find(f => f.status === "verified")?.id ?? null);
      }).catch(() => {
        if (current) { setReady(false); setMessage("Could not check two-step verification. Reload and try again."); }
      });
    return () => { current = false; };
  }, []);

  async function mfa(action: () => Promise<void>) {
    if (busy.current) return;
    busy.current = true;
    setWorking(true);
    setMessage("");
    try { await action(); }
    catch { setMessage("Two-step verification failed. Check your code or reload and try again."); }
    finally { busy.current = false; setWorking(false); }
  }

  if (ready) return identity.role === "admin" ? <OwnerWorkspace name={identity.name} timezone={identity.timezone} />
    : identity.role === "teacher" ? <TeacherDashboard value={identity} onChange={onChange} /> : <StaffWorkspace />;
  return (
    <section className={panel + " max-w-md"}>
      <h1 className="font-display text-3xl">Verify team access</h1>
      <p className="mt-2 text-sm text-muted-foreground">Team workspaces require a code from your authenticator app.</p>
      {ready === undefined ? <p className="mt-4" role="status">Checking verification…</p>
        : factor ? <form className="mt-4 space-y-4" onSubmit={event => {
          event.preventDefault();
          const code = String(new FormData(event.currentTarget).get("code") ?? "").trim();
          void mfa(async () => {
            const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor, code });
            if (error) throw error;
            setSetup(null);
            setReady(true);
          });
        }}>
          {setup && <div>
            <p className="text-sm">Scan the QR in your authenticator app, or enter the setup key there.</p>
            {setup.qr.startsWith("data:image/svg+xml;") && <img src={setup.qr} alt="Authenticator setup QR" width={144} height={144} className="mt-2 rounded bg-white p-2" />}
            <p className="mt-2 break-all rounded border border-gold/20 p-2 font-mono text-sm">{setup.secret}</p>
          </div>}
          <label className="block text-sm">Six-digit code<input name="code" required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code" className={field} /></label>
          <button type="submit" className={primary} disabled={working}>Verify</button>
        </form> : <button type="button" className={primary + " mt-4"} disabled={working} onClick={() => void mfa(async () => {
          const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp" });
          if (error || data.type !== "totp") throw error ?? new Error("TOTP required");
          setFactor(data.id);
          setSetup({ qr: data.totp.qr_code, secret: data.totp.secret });
        })}>Set up authenticator</button>}
      {message && <p className="mt-3 text-sm" role="alert">{message}</p>}
    </section>
  );
}
