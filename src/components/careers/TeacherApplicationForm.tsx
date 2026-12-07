import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  DAYS, ENGLISH, EXPERIENCE, FORMATS, QUALIFICATIONS, ROLE_SLUG, TIME_WINDOWS, type CareersUtm,
} from "@/lib/careers/content";
import { contactStepSchema, eligibilityFlags, teachingStepSchema, step3Schema, step4Schema } from "@/lib/careers/schema";
import { careersEvent } from "@/lib/careers/analytics";

type Opt = readonly { value: string; label: string }[];
type FormState = {
  fullName: string; email: string; whatsappCountry: string; whatsappLocal: string; basedInIndia: string;
  qualificationLevel: string; experience: string; english: string; formats: string[];
  days: string[]; timeWindows: string[]; setupReady: string; acknowledged: boolean; hp: string;
};
const EMPTY: FormState = {
  fullName: "", email: "", whatsappCountry: "+91", whatsappLocal: "", basedInIndia: "",
  qualificationLevel: "", experience: "", english: "", formats: [],
  days: [], timeWindows: [], setupReady: "", acknowledged: false, hp: "",
};
const COUNTRY_CODES = [
  { v: "+91", l: "India +91" }, { v: "+977", l: "Nepal +977" }, { v: "+84", l: "Vietnam +84" }, { v: "+971", l: "UAE +971" },
  { v: "+44", l: "United Kingdom +44" }, { v: "+1", l: "USA / Canada +1" }, { v: "+61", l: "Australia +61" },
];
const STEP_TITLES = ["Contact details", "Teaching experience", "Availability and consent"];
const STEP_FIELDS: (keyof FormState)[][] = [
  ["fullName", "email", "whatsappCountry", "whatsappLocal", "basedInIndia"],
  ["qualificationLevel", "experience", "english", "formats"],
  ["days", "timeWindows", "setupReady"],
];
const SCHEMAS = [contactStepSchema, teachingStepSchema, step3Schema];
const LAST_STEP = STEP_TITLES.length - 1;
const ALL_DAYS = DAYS.map((day) => day.value);
const SETUP_OPTIONS = [
  { value: "ready", label: "Ready for online classes" },
  { value: "discuss", label: "I need to discuss my setup" },
] as const;

function pick(s: FormState, keys: (keyof FormState)[]) { return Object.fromEntries(keys.map((k) => [k, s[k]])); }
function newKey() { return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `k-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`; }

const INPUT = "mt-1 block w-full min-h-[48px] rounded-xl border border-[color:var(--careers-control-border)] bg-surface-2 px-3 py-2 text-base text-foreground focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-1 focus-visible:outline-[color:var(--careers-accent)] aria-[invalid=true]:border-[color:var(--careers-error)]";
const LABEL = "block text-[0.95rem] font-semibold";

export function TeacherApplicationForm({ utm, preview }: { utm: CareersUtm; preview: boolean }) {
  const [s, setS] = useState<FormState>(EMPTY);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const keyRef = useRef<string>(newKey());
  const attemptedRef = useRef(false);
  const startedRef = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => { headingRef.current?.focus(); }, [step]);

  function set<K extends keyof FormState>(k: K, v: FormState[K]) {
    if (!preview && !startedRef.current) { startedRef.current = true; careersEvent("teacher_apply_start"); }
    // A changed payload after an attempt must use a new idempotency key (never overwrite).
    if (attemptedRef.current) { keyRef.current = newKey(); attemptedRef.current = false; }
    setS((p) => ({ ...p, [k]: v }));
    if (errors[k as string]) setErrors((e) => { const n = { ...e }; delete n[k as string]; return n; });
  }
  function toggle(k: "formats" | "days" | "timeWindows", v: string) {
    set(k, s[k].includes(v) ? s[k].filter((x) => x !== v) : [...s[k], v]);
  }

  function validate(i: number): boolean {
    const r = SCHEMAS[i]!.safeParse(pick(s, STEP_FIELDS[i]!));
    const e: Record<string, string> = {};
    if (!r.success) {
      for (const iss of r.error.issues) {
        const key = String(iss.path[0] ?? "form");
        if (!e[key]) e[key] = friendly(key, iss.message);
      }
    }
    if (i === LAST_STEP && !s.acknowledged) e.acknowledged = "Confirm your answers and acknowledge the privacy notice.";
    setErrors(e);
    if (Object.keys(e).length === 0) return true;
    requestAnimationFrame(() => summaryRef.current?.focus());
    return false;
  }
  function next() {
    if (!validate(step)) return;
    if (!preview) careersEvent("teacher_apply_step_complete", { step: step + 1 });
    setStep(step + 1);
    window.scrollTo({ top: 0, behavior: "auto" });
  }
  function back() { setErrors({}); setStep(Math.max(0, step - 1)); }

  async function submit() {
    if (preview) return;
    for (let i = 0; i < STEP_TITLES.length; i++) {
      if (!validate(i)) { setStep(i); return; }
    }
    setBusy(true); setServerError(null);
    attemptedRef.current = true;
    const body = {
      role: ROLE_SLUG, idempotencyKey: keyRef.current, hp: s.hp, utm,
      step1: { ...pick(s, STEP_FIELDS[0]!), qualificationLevel: s.qualificationLevel, experience: s.experience, english: s.english },
      step2: { formats: s.formats }, step3: pick(s, STEP_FIELDS[2]!), step4: step4Schema.parse({ accuracy: s.acknowledged, privacyAck: s.acknowledged }),
    };
    try {
      const res = await fetch("/api/public/careers/apply", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), credentials: "omit" });
      const j = (await res.json().catch(() => null)) as { ok?: boolean; reference?: string; error?: string; fields?: Record<string, string> } | null;
      if (res.ok && j?.ok && j.reference) {
        careersEvent("teacher_application_submitted");
        navigate({ to: "/careers/application-received", state: (prev) => ({ ...prev, careersRef: j.reference }) });
        return;
      }
      if (j?.fields && Object.keys(j.fields).length) {
        const errors = Object.fromEntries(Object.entries(j.fields).map(([field, message]) => [
          field === "accuracy" || field === "privacyAck" ? "acknowledged" : field, friendly(field, message),
        ]));
        const first = Object.keys(errors)[0]!;
        const idx = first === "acknowledged" ? LAST_STEP : STEP_FIELDS.findIndex((fields) => fields.includes(first as keyof FormState));
        if (idx >= 0) setStep(idx);
        setErrors(errors);
      }
      setServerError(j?.error ?? "We could not save your application. Your answers are still here — please try again.");
    } catch {
      setServerError("Connection problem: your application was not confirmed. Your answers are still here — please try again.");
    } finally {
      setBusy(false);
      requestAnimationFrame(() => summaryRef.current?.focus());
    }
  }

  const flags = s.qualificationLevel && s.experience && s.english ? eligibilityFlags({ step1: s }) : [];
  const allDays = s.days.length === ALL_DAYS.length;

  const errList = Object.entries(errors);
  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); if (step < LAST_STEP) next(); else void submit(); }} data-recruitment className="careers-controls ph-no-capture" aria-describedby="form-required-note">
      {preview && (
        <p role="status" className="mb-6 rounded-xl border border-gold/40 bg-surface-2 p-4">
          Form preview. Submissions are currently unavailable. Use sample details to review the three steps.
        </p>
      )}
      <div className="mb-6">
        <p className="text-sm font-semibold text-[color:var(--careers-accent)]">Step {step + 1} of {STEP_TITLES.length}</p>
        <div className="mt-2 h-2 rounded-full bg-surface-3" role="progressbar" aria-label="Application progress" aria-valuemin={1} aria-valuemax={STEP_TITLES.length} aria-valuenow={step + 1}>
          <div className="h-2 rounded-full bg-[color:var(--careers-accent)] motion-safe:transition-[width]" style={{ width: `${((step + 1) / STEP_TITLES.length) * 100}%` }} />
        </div>
        <h2 ref={headingRef} tabIndex={-1} className="mt-4 font-display text-3xl focus:outline-none">{STEP_TITLES[step]}</h2>
        <p id="form-required-note" className="mt-1 text-sm">Fields marked <span aria-hidden="true">*</span><span className="sr-only">with an asterisk</span> are required.</p>
      </div>

      <div ref={summaryRef} tabIndex={-1} aria-live="assertive" className="focus:outline-none">
        {(errList.length > 0 || serverError) && (
          <div role="alert" className="mb-6 rounded-xl border-2 border-[color:var(--careers-error)] bg-surface-2 p-4 text-foreground">
            {serverError && <p className="font-semibold">{serverError}</p>}
            {errList.length > 0 && (
              <>
                <p className="font-semibold">Please fix {errList.length === 1 ? "this field" : `these ${errList.length} fields`}:</p>
                <ul className="mt-2 list-disc pl-5">{errList.map(([k, m]) => <li key={k}><a className="underline" href={`#f-${k}`}>{m}</a></li>)}</ul>
              </>
            )}
          </div>
        )}
      </div>

      {/* Honeypot: hidden from people and assistive tech. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>Website<input tabIndex={-1} autoComplete="off" value={s.hp} onChange={(e) => setS((p) => ({ ...p, hp: e.target.value }))} /></label>
      </div>

      {step === 0 && (
        <div className="space-y-5">
          <Text id="fullName" label="Full name" req value={s.fullName} onChange={(v) => set("fullName", v)} err={errors.fullName} max={120} autoComplete="name" />
          <Text id="email" label="Email" type="email" req value={s.email} onChange={(v) => set("email", v)} err={errors.email} max={200} autoComplete="email" />
          <div>
            <span className={LABEL} id="wa-label">WhatsApp number <Req /></span>
            <div className="mt-1 grid grid-cols-[minmax(0,9rem)_1fr] gap-2">
              <select aria-label="Country code" className={INPUT + " mt-0"} value={s.whatsappCountry} onChange={(e) => set("whatsappCountry", e.target.value)}>
                {COUNTRY_CODES.map((c) => <option key={c.v} value={c.v}>{c.l}</option>)}
              </select>
              <input id="f-whatsappLocal" type="tel" inputMode="tel" autoComplete="tel-national" aria-labelledby="wa-label" aria-required="true" aria-invalid={!!errors.whatsappLocal} aria-describedby={errors.whatsappLocal ? "e-whatsappLocal" : "h-wa"} maxLength={20} className={INPUT + " mt-0"} value={s.whatsappLocal} onChange={(e) => set("whatsappLocal", e.target.value)} placeholder="98765 43210" />
            </div>
            <p id="h-wa" className="mt-1 text-sm">Spaces are fine. We use this only to contact you about your application.</p>
            <Err id="whatsappLocal" msg={errors.whatsappLocal} />
          </div>
          <Choice id="basedInIndia" label="Are you currently based in India?" value={s.basedInIndia} onChange={(v) => set("basedInIndia", v)} err={errors.basedInIndia} options={[{ value: "yes", label: "Yes" }, { value: "no", label: "No" }]} />
        </div>
      )}

      {step === 1 && (
        <div className="space-y-5">
          <Choice id="qualificationLevel" label="Highest yoga qualification" value={s.qualificationLevel} onChange={(v) => set("qualificationLevel", v)} err={errors.qualificationLevel} options={QUALIFICATIONS} />
          <Choice id="experience" label="Years of professional teaching experience" value={s.experience} onChange={(v) => set("experience", v)} err={errors.experience} options={EXPERIENCE} />
          <Choice id="english" label="Spoken English for teaching" value={s.english} onChange={(v) => set("english", v)} err={errors.english} options={ENGLISH} />
          <Checks id="formats" legend="Teaching formats you can lead" req values={s.formats} onToggle={(v) => toggle("formats", v)} err={errors.formats} options={FORMATS} />
          <EligibilityNote flags={flags} />
        </div>
      )}

      {step === LAST_STEP && (
        <div className="space-y-5">
          <Checks id="days" legend="Available days" req values={s.days} onToggle={(v) => toggle("days", v)} err={errors.days} options={DAYS}
            all={{ checked: allDays, onChange: (checked) => set("days", checked ? [...ALL_DAYS] : []) }} />
          <Checks id="timeWindows" legend="Preferred time windows (IST)" req values={s.timeWindows} onToggle={(v) => toggle("timeWindows", v)} err={errors.timeWindows} options={TIME_WINDOWS} />
          <Choice id="setupReady" label="Online teaching setup" value={s.setupReady} onChange={(v) => set("setupReady", v)} err={errors.setupReady} options={SETUP_OPTIONS}
            hint="A laptop or desktop, stable internet, clear audio and enough space for a full-body camera view." />
          <CheckLine id="acknowledged" checked={s.acknowledged} onChange={(v) => set("acknowledged", v)} err={errors.acknowledged} req>
            I confirm my answers are accurate and have read the <Link to="/careers/applicant-privacy" target="_blank" className="font-semibold underline">applicant privacy notice</Link>. Yog Jivan may contact me about this application.
          </CheckLine>
        </div>
      )}

      <div className="mt-8 flex flex-wrap items-center gap-3">
        {step > 0 && <button type="button" onClick={back} disabled={busy} className="min-h-[48px] rounded-full border border-[color:var(--careers-accent)] px-6 font-semibold text-[color:var(--careers-accent)] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[color:var(--careers-accent)]">Back</button>}
        <button type="submit" disabled={busy || (preview && step === LAST_STEP)} aria-busy={busy} className="min-h-[48px] rounded-full bg-gold px-7 font-semibold text-onyx transition-colors hover:bg-gold-soft disabled:opacity-70 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-gold">
          {step < LAST_STEP ? "Continue" : preview ? "Submission unavailable in preview" : busy ? "Submitting…" : "Submit Application"}
        </button>
        <span aria-live="polite" className="sr-only">{busy ? "Submitting your application" : ""}</span>
      </div>
    </form>
  );
}

function friendly(k: string, m: string) {
  const map: Record<string, string> = {
    fullName: "Enter your full name", email: "Enter a valid email address",
    basedInIndia: "Tell us whether you are based in India", qualificationLevel: "Choose your highest yoga qualification",
    experience: "Choose your teaching experience", english: "Choose your spoken English level",
    formats: "Choose at least one format", days: "Choose at least one day", timeWindows: "Choose at least one time window",
  };
  if (/Required|Invalid enum|Expected|least 1|at least/i.test(m) && map[k]) return map[k]!;
  return map[k] && /String must contain/.test(m) ? map[k]! : m;
}

function Req() { return <span aria-hidden="true" className="text-[color:var(--careers-error)]">*</span>; }
function Err({ id, msg }: { id: string; msg?: string }) {
  return msg ? <p id={`e-${id}`} className="mt-1 text-sm font-semibold text-[color:var(--careers-error)]">{msg}</p> : null;
}
function Text(p: { id: string; label: string; value: string; onChange: (v: string) => void; err?: string; req?: boolean; max: number; type?: string; autoComplete?: string; hint?: string; inputMode?: "numeric"; placeholder?: string }) {
  const desc = [p.hint ? `h-${p.id}` : "", p.err ? `e-${p.id}` : ""].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={`f-${p.id}`} className={LABEL}>{p.label} {p.req && <Req />}</label>
      <input id={`f-${p.id}`} type={p.type ?? "text"} value={p.value} onChange={(e) => p.onChange(e.target.value)} maxLength={p.max} autoComplete={p.autoComplete ?? "off"} inputMode={p.inputMode} placeholder={p.placeholder}
        aria-required={p.req || undefined} aria-invalid={!!p.err} aria-describedby={desc} className={INPUT} />
      {p.hint && <p id={`h-${p.id}`} className="mt-1 text-sm">{p.hint}</p>}
      <Err id={p.id} msg={p.err} />
    </div>
  );
}
function Choice(p: { id: string; label: string; value: string; onChange: (v: string) => void; err?: string; options: Opt; hint?: string }) {
  const description = [p.hint ? `h-${p.id}` : "", p.err ? `e-${p.id}` : ""].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={`f-${p.id}`} className={LABEL}>{p.label} <Req /></label>
      <select id={`f-${p.id}`} value={p.value} onChange={(e) => p.onChange(e.target.value)} className={INPUT} aria-required="true" aria-invalid={!!p.err} aria-describedby={description}>
        <option value="">Select an option</option>
        {p.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      {p.hint && <p id={`h-${p.id}`} className="mt-1 text-sm">{p.hint}</p>}
      <Err id={p.id} msg={p.err} />
    </div>
  );
}
function Checks(p: { id: string; legend: string; values: string[]; onToggle: (v: string) => void; err?: string; req?: boolean; options: Opt; hint?: string; all?: { checked: boolean; onChange: (checked: boolean) => void } }) {
  return (
    <fieldset id={`f-${p.id}`} tabIndex={-1} aria-invalid={!!p.err} aria-describedby={[p.hint ? `h-${p.id}` : "", p.err ? `e-${p.id}` : ""].filter(Boolean).join(" ") || undefined}>
      <legend className={LABEL}>{p.legend} {p.req && <Req />}</legend>
      {p.hint && <p id={`h-${p.id}`} className="mt-1 text-sm">{p.hint}</p>}
      {p.all && (
        <div className="mt-2">
          <CheckLine id={`${p.id}-all`} checked={p.all.checked} onChange={p.all.onChange}>All 7 days</CheckLine>
        </div>
      )}
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {p.options.map((o) => (
          <label key={o.value} className="flex min-h-[48px] cursor-pointer items-center gap-3 rounded-xl border border-[color:var(--careers-control-border)] bg-surface-2 px-3 py-2 has-[:checked]:border-[color:var(--careers-accent)] has-[:checked]:bg-surface-3 has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-[color:var(--careers-accent)]">
            <input type="checkbox" value={o.value} checked={p.values.includes(o.value)} onChange={() => p.onToggle(o.value)} className="h-4 w-4 accent-[color:var(--careers-accent)]" />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
      <Err id={p.id} msg={p.err} />
    </fieldset>
  );
}
function CheckLine(p: { id: string; checked: boolean; onChange: (v: boolean) => void; err?: string; req?: boolean; children: ReactNode }) {
  return (
    <div>
      <label className="flex cursor-pointer items-start gap-3">
        <input id={`f-${p.id}`} type="checkbox" checked={p.checked} onChange={(e) => p.onChange(e.target.checked)} aria-required={p.req || undefined} aria-invalid={!!p.err} aria-describedby={p.err ? `e-${p.id}` : undefined} className="mt-1 h-5 w-5 shrink-0 accent-[color:var(--careers-accent)]" />
        <span>{p.children} {p.req && <Req />}</span>
      </label>
      <Err id={p.id} msg={p.err} />
    </div>
  );
}
function EligibilityNote({ flags }: { flags: string[] }) {
  if (!flags.length) return null;
  const text: Record<string, string> = {
    not_based_in_india: "This role requires applicants currently based in India.",
    no_yoga_degree_or_diploma: "This role requires a completed Degree or Diploma in Yoga; a certificate-only course does not replace it.",
    under_3_years_experience: "This role requires at least three years of professional teaching experience.",
    english_below_advanced: "This role requires excellent spoken English for independent teaching.",
  };
  return (
    <div role="note" className="rounded-xl border border-gold/40 bg-surface-2 p-4 text-[0.95rem] text-foreground">
      <p className="font-semibold">Please note the stated requirements:</p>
      <ul className="mt-1 list-disc pl-5">{flags.map((f) => text[f] && <li key={f}>{text[f]}</li>)}</ul>
      <p className="mt-2">You can still submit honest answers. A person reviews every application; nothing is rejected automatically.</p>
    </div>
  );
}
