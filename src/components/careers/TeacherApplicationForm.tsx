import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  CAPACITY, DAYS, ENGLISH, EXPERIENCE, FOCUS_AREAS, FORMATS, INTERNATIONAL, ONLINE_EXPERIENCE,
  QUALIFICATIONS, ROLE_SLUG, SETUP, START, STYLES, TIME_WINDOWS, type CareersUtm,
} from "@/lib/careers/content";
import { DEGREE_LEVELS, eligibilityFlags, step1Schema, step2Schema, step3Schema, step4Schema } from "@/lib/careers/schema";
import { careersEvent } from "@/lib/careers/analytics";

type Opt = readonly { value: string; label: string; hint?: string }[];
type FormState = {
  fullName: string; email: string; whatsappCountry: string; whatsappLocal: string; city: string; state: string;
  basedInIndia: string; qualificationLevel: string; qualificationTitle: string; institution: string; completionYear: string;
  experience: string; english: string;
  styles: string[]; styleOther: string; formats: string[]; formatOther: string; onlineExperience: string; international: string;
  answerBeginner: string; answerPain: string; focusAreas: string[]; specialistTraining: string; profileLink: string; videoLink: string;
  days: string[]; timeWindows: string[]; capacity: string; start: string; setup: string[]; willingInterview: string; restrictions: string; referral: string;
  accuracy: boolean; privacyAck: boolean; futureConsent: boolean; hp: string;
};
const EMPTY: FormState = {
  fullName: "", email: "", whatsappCountry: "+91", whatsappLocal: "", city: "", state: "", basedInIndia: "", qualificationLevel: "",
  qualificationTitle: "", institution: "", completionYear: "", experience: "", english: "",
  styles: [], styleOther: "", formats: [], formatOther: "", onlineExperience: "", international: "", answerBeginner: "", answerPain: "",
  focusAreas: [], specialistTraining: "", profileLink: "", videoLink: "",
  days: [], timeWindows: [], capacity: "", start: "", setup: [], willingInterview: "", restrictions: "", referral: "",
  accuracy: false, privacyAck: false, futureConsent: false, hp: "",
};
const COUNTRY_CODES = [
  { v: "+91", l: "India +91" }, { v: "+977", l: "Nepal +977" }, { v: "+84", l: "Vietnam +84" }, { v: "+971", l: "UAE +971" },
  { v: "+44", l: "United Kingdom +44" }, { v: "+1", l: "USA / Canada +1" }, { v: "+61", l: "Australia +61" },
];
const STEP_TITLES = ["Contact and qualifications", "Teaching profile", "Availability and teaching setup", "Review and declaration"];
const STEP_FIELDS: (keyof FormState)[][] = [
  ["fullName", "email", "whatsappCountry", "whatsappLocal", "city", "state", "basedInIndia", "qualificationLevel", "qualificationTitle", "institution", "completionYear", "experience", "english"],
  ["styles", "styleOther", "formats", "formatOther", "onlineExperience", "international", "answerBeginner", "answerPain", "focusAreas", "specialistTraining", "profileLink", "videoLink"],
  ["days", "timeWindows", "capacity", "start", "setup", "willingInterview", "restrictions", "referral"],
  ["accuracy", "privacyAck", "futureConsent"],
];
const SCHEMAS = [step1Schema, step2Schema, step3Schema, step4Schema] as const;

function pick(s: FormState, keys: (keyof FormState)[]) { return Object.fromEntries(keys.map((k) => [k, s[k]])); }
function newKey() { return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `k-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`; }
const label = (o: Opt, v: string) => o.find((x) => x.value === v)?.label ?? v;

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
  function toggle(k: "styles" | "formats" | "focusAreas" | "days" | "timeWindows" | "setup", v: string) {
    set(k, s[k].includes(v) ? s[k].filter((x) => x !== v) : [...s[k], v]);
  }

  function validate(i: number): boolean {
    const r = SCHEMAS[i]!.safeParse(pick(s, STEP_FIELDS[i]!));
    if (r.success) { setErrors({}); return true; }
    const e: Record<string, string> = {};
    for (const iss of r.error.issues) { const k = String(iss.path[0] ?? "form"); if (!e[k]) e[k] = friendly(k, iss.message); }
    setErrors(e);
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
  function goTo(i: number) { setErrors({}); setStep(i); }

  async function submit() {
    if (preview) return;
    for (let i = 0; i < 4; i++) {
      if (!SCHEMAS[i]!.safeParse(pick(s, STEP_FIELDS[i]!)).success) { setStep(i); setTimeout(() => validate(i), 0); return; }
    }
    setBusy(true); setServerError(null);
    attemptedRef.current = true;
    const body = {
      role: ROLE_SLUG, idempotencyKey: keyRef.current, hp: s.hp, utm,
      step1: pick(s, STEP_FIELDS[0]!), step2: pick(s, STEP_FIELDS[1]!), step3: pick(s, STEP_FIELDS[2]!), step4: pick(s, STEP_FIELDS[3]!),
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
        const first = Object.keys(j.fields)[0]!;
        const idx = STEP_FIELDS.findIndex((f) => f.includes(first as keyof FormState));
        if (idx >= 0) setStep(idx);
        setErrors(Object.fromEntries(Object.entries(j.fields).map(([k, m]) => [k, friendly(k, m)])));
      }
      setServerError(j?.error ?? "We could not save your application. Your answers are still here — please try again.");
    } catch {
      setServerError("Connection problem: your application was not confirmed. Your answers are still here — please try again.");
    } finally {
      setBusy(false);
      requestAnimationFrame(() => summaryRef.current?.focus());
    }
  }

  const flags = useMemo(() => {
    const ok1 = s.basedInIndia && s.qualificationLevel && s.experience && s.english;
    if (!ok1) return [] as string[];
    return eligibilityFlags({ step1: { basedInIndia: s.basedInIndia, qualificationLevel: s.qualificationLevel, experience: s.experience, english: s.english } as never, step3: { willingInterview: s.willingInterview || "yes", setup: s.setup.length ? s.setup : ["device", "internet", "room", "camera", "microphone", "space"] } as never });
  }, [s]);

  const errList = Object.entries(errors);
  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); if (step < 3) next(); else void submit(); }} data-recruitment className="careers-controls ph-no-capture" aria-describedby="form-required-note">
      {preview && (
        <p role="status" className="mb-6 rounded-xl border border-gold/40 bg-surface-2 p-4">
          Form preview. You can review all four steps. Online submission will be available once the application system is ready.
        </p>
      )}
      <div className="mb-6">
        <p className="text-sm font-semibold text-[color:var(--careers-accent)]">Step {step + 1} of 4</p>
        <div className="mt-2 h-2 rounded-full bg-surface-3" role="progressbar" aria-label="Application progress" aria-valuemin={1} aria-valuemax={4} aria-valuenow={step + 1}>
          <div className="h-2 rounded-full bg-[color:var(--careers-accent)] motion-safe:transition-[width]" style={{ width: `${((step + 1) / 4) * 100}%` }} />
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
          <div className="grid gap-5 sm:grid-cols-2">
            <Text id="city" label="Current city" req value={s.city} onChange={(v) => set("city", v)} err={errors.city} max={80} autoComplete="address-level2" />
            <Text id="state" label="State" req value={s.state} onChange={(v) => set("state", v)} err={errors.state} max={80} autoComplete="address-level1" />
          </div>
          <Radio id="basedInIndia" legend="Are you currently based in India?" req value={s.basedInIndia} onChange={(v) => set("basedInIndia", v)} err={errors.basedInIndia} options={[{ value: "yes", label: "Yes" }, { value: "no", label: "No" }]} />
          <Radio id="qualificationLevel" legend="Highest completed Yoga qualification" req value={s.qualificationLevel} onChange={(v) => set("qualificationLevel", v)} err={errors.qualificationLevel} options={QUALIFICATIONS} />
          {(DEGREE_LEVELS as readonly string[]).includes(s.qualificationLevel) && (
            <div className="grid gap-5 sm:grid-cols-3">
              <Text id="qualificationTitle" label="Exact qualification title" req value={s.qualificationTitle} onChange={(v) => set("qualificationTitle", v)} err={errors.qualificationTitle} max={150} />
              <Text id="institution" label="Institution / university" req value={s.institution} onChange={(v) => set("institution", v)} err={errors.institution} max={150} />
              <Text id="completionYear" label="Completion year" req value={s.completionYear} onChange={(v) => set("completionYear", v.replace(/\D/g, "").slice(0, 4))} err={errors.completionYear} max={4} inputMode="numeric" placeholder="YYYY" />
            </div>
          )}
          <Radio id="experience" legend="Professional yoga teaching experience" req value={s.experience} onChange={(v) => set("experience", v)} err={errors.experience} options={EXPERIENCE} />
          <Radio id="english" legend="Spoken English" req value={s.english} onChange={(v) => set("english", v)} err={errors.english} options={ENGLISH} />
          <EligibilityNote flags={flags.filter((f) => f !== "setup_incomplete" && f !== "declined_interview_or_demo")} />
          <p className="text-sm">Qualifications are self-reported here and are only marked verified after our team checks them.</p>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-5">
          <Checks id="styles" legend="Styles you teach confidently" req values={s.styles} onToggle={(v) => toggle("styles", v)} err={errors.styles} options={STYLES} />
          {s.styles.includes("other") && <Text id="styleOther" label="Other style" req value={s.styleOther} onChange={(v) => set("styleOther", v)} err={errors.styleOther} max={100} />}
          <Checks id="formats" legend="Teaching formats you have taught" req values={s.formats} onToggle={(v) => toggle("formats", v)} err={errors.formats} options={FORMATS} />
          {s.formats.includes("other") && <Text id="formatOther" label="Other format" req value={s.formatOther} onChange={(v) => set("formatOther", v)} err={errors.formatOther} max={100} />}
          <Radio id="onlineExperience" legend="Online teaching experience" req value={s.onlineExperience} onChange={(v) => set("onlineExperience", v)} err={errors.onlineExperience} options={ONLINE_EXPERIENCE} />
          <Radio id="international" legend="International students taught in English" req value={s.international} onChange={(v) => set("international", v)} err={errors.international} options={INTERNATIONAL} />
          <Area id="answerBeginner" label="In 3–5 sentences, describe how you would adapt an online yoga session for a complete beginner." req value={s.answerBeginner} onChange={(v) => set("answerBeginner", v)} err={errors.answerBeginner} max={800} />
          <Area id="answerPain" label="What would you do if a student reports pain during a movement in your online class?" req value={s.answerPain} onChange={(v) => set("answerPain", v)} err={errors.answerPain} max={600} />
          <Checks id="focusAreas" legend="Relevant focus areas (optional)" values={s.focusAreas} onToggle={(v) => toggle("focusAreas", v)} err={errors.focusAreas} options={FOCUS_AREAS} hint="Specialist assignments require verified training." />
          <Text id="specialistTraining" label="Specialist training (optional)" value={s.specialistTraining} onChange={(v) => set("specialistTraining", v)} err={errors.specialistTraining} max={300} />
          <Text id="profileLink" label="Professional profile or CV link (optional)" type="url" value={s.profileLink} onChange={(v) => set("profileLink", v)} err={errors.profileLink} max={300} hint="A full https:// link, for example LinkedIn or a shared CV. Not required — documents are collected privately after shortlisting." />
          <Text id="videoLink" label="Existing 60–90 second English introduction video link (optional)" type="url" value={s.videoLink} onChange={(v) => set("videoLink", v)} err={errors.videoLink} max={300} hint="Only if you already have one. Please don’t create a new video to apply." />
          <p className="text-sm">Please don’t include student footage without permission, medical records, ID numbers or bank details.</p>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-5">
          <Checks id="days" legend="Available days" req values={s.days} onToggle={(v) => toggle("days", v)} err={errors.days} options={DAYS} />
          <Checks id="timeWindows" legend="Preferred time windows (India Standard Time, IST / Asia/Kolkata)" req values={s.timeWindows} onToggle={(v) => toggle("timeWindows", v)} err={errors.timeWindows} options={TIME_WINDOWS} hint="These are availability windows, not assigned shifts or a promise of paid classes." />
          <Radio id="capacity" legend="Reliable daily capacity" req value={s.capacity} onChange={(v) => set("capacity", v)} err={errors.capacity} options={CAPACITY} />
          <Radio id="start" legend="Earliest start" req value={s.start} onChange={(v) => set("start", v)} err={errors.start} options={START} />
          <Checks id="setup" legend="Your current teaching setup" req values={s.setup} onToggle={(v) => toggle("setup", v)} err={errors.setup} options={SETUP} hint="Backup internet or power is a useful contingency, not a requirement. Tick “Setup improvements needed” if anything is missing." />
          <Radio id="willingInterview" legend="Are you willing to attend an English interview and a live teaching demonstration?" req value={s.willingInterview} onChange={(v) => set("willingInterview", v)} err={errors.willingInterview} options={[{ value: "yes", label: "Yes" }, { value: "no", label: "No" }]} />
          <Area id="restrictions" label="Availability restrictions or existing commitments (optional)" value={s.restrictions} onChange={(v) => set("restrictions", v)} err={errors.restrictions} max={400} />
          <Text id="referral" label="How did you hear about this role? (optional)" value={s.referral} onChange={(v) => set("referral", v)} err={errors.referral} max={120} />
        </div>
      )}

      {step === 3 && (
        <div className="space-y-6">
          <Review title="Contact and qualifications" onEdit={() => goTo(0)} rows={[
            ["Name", s.fullName], ["Email", s.email], ["WhatsApp", `${s.whatsappCountry} ${s.whatsappLocal}`], ["Location", `${s.city}, ${s.state}`],
            ["Based in India", s.basedInIndia === "yes" ? "Yes" : "No"], ["Qualification", [label(QUALIFICATIONS, s.qualificationLevel), s.qualificationTitle, s.institution, s.completionYear].filter(Boolean).join(" · ")],
            ["Experience", label(EXPERIENCE, s.experience)], ["Spoken English", label(ENGLISH, s.english)],
          ]} />
          <Review title="Teaching profile" onEdit={() => goTo(1)} rows={[
            ["Styles", s.styles.map((v) => label(STYLES, v)).join(", ") + (s.styleOther ? ` (${s.styleOther})` : "")],
            ["Formats taught", s.formats.map((v) => label(FORMATS, v)).join(", ") + (s.formatOther ? ` (${s.formatOther})` : "")],
            ["Online experience", label(ONLINE_EXPERIENCE, s.onlineExperience)], ["International students", label(INTERNATIONAL, s.international)],
            ["Beginner adaptation", s.answerBeginner], ["Student reports pain", s.answerPain],
            ["Focus areas", s.focusAreas.map((v) => label(FOCUS_AREAS, v)).join(", ") || "—"], ["Specialist training", s.specialistTraining || "—"],
            ["Profile link", s.profileLink || "—"], ["Intro video link", s.videoLink || "—"],
          ]} />
          <Review title="Availability and setup" onEdit={() => goTo(2)} rows={[
            ["Days", s.days.map((v) => label(DAYS, v)).join(", ")], ["Time windows (IST)", s.timeWindows.map((v) => label(TIME_WINDOWS, v)).join(", ")],
            ["Daily capacity", label(CAPACITY, s.capacity)], ["Earliest start", label(START, s.start)], ["Setup", s.setup.map((v) => label(SETUP, v)).join("; ")],
            ["Interview and demo", s.willingInterview === "yes" ? "Yes" : "No"], ["Restrictions", s.restrictions || "—"], ["Heard via", s.referral || "—"],
          ]} />
          <fieldset className="space-y-4 rounded-2xl border border-gold/25 bg-surface-2 p-5">
            <legend className="px-1 font-semibold">Declaration</legend>
            <CheckLine id="accuracy" checked={s.accuracy} onChange={(v) => set("accuracy", v)} err={errors.accuracy} req>
              I confirm that the information in this application is accurate and complete to the best of my knowledge.
            </CheckLine>
            <CheckLine id="privacyAck" checked={s.privacyAck} onChange={(v) => set("privacyAck", v)} err={errors.privacyAck} req>
              I have read the <Link to="/careers/applicant-privacy" target="_blank" className="font-semibold underline">applicant privacy notice</Link> and understand that Yog Jivan will process my details and contact me about this application.
            </CheckLine>
            <CheckLine id="futureConsent" checked={s.futureConsent} onChange={(v) => set("futureConsent", v)}>
              Optional: you may keep my application to contact me about other future teaching vacancies.
            </CheckLine>
          </fieldset>
          <p className="text-sm">Submitting an application does not guarantee selection.</p>
        </div>
      )}

      <div className="mt-8 flex flex-wrap items-center gap-3">
        {step > 0 && <button type="button" onClick={back} disabled={busy} className="min-h-[48px] rounded-full border border-[color:var(--careers-accent)] px-6 font-semibold text-[color:var(--careers-accent)] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[color:var(--careers-accent)]">Back</button>}
        <button type="submit" disabled={busy || (preview && step === 3)} aria-busy={busy} className="min-h-[48px] rounded-full bg-gold px-7 font-semibold text-onyx transition-colors hover:bg-gold-soft disabled:opacity-70 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-gold">
          {step < 3 ? "Continue" : preview ? "Submission unavailable in preview" : busy ? "Submitting…" : "Submit Application"}
        </button>
        <span aria-live="polite" className="sr-only">{busy ? "Submitting your application" : ""}</span>
      </div>
    </form>
  );
}

function friendly(k: string, m: string) {
  const map: Record<string, string> = {
    fullName: "Enter your full name", email: "Enter a valid email address", city: "Enter your current city", state: "Enter your state",
    basedInIndia: "Tell us whether you are based in India", qualificationLevel: "Choose your highest completed Yoga qualification",
    experience: "Choose your teaching experience", english: "Choose your spoken English level", styles: "Choose at least one style",
    formats: "Choose at least one format", onlineExperience: "Choose your online teaching experience", international: "Tell us about international students",
    answerBeginner: "Write 3–5 sentences (at least 40 characters, up to 800)", answerPain: "Write your answer (at least 30 characters, up to 600)",
    days: "Choose at least one day", timeWindows: "Choose at least one time window", capacity: "Choose your daily capacity", start: "Choose your earliest start",
    setup: "Tick your setup items (or “Setup improvements needed”)", willingInterview: "Answer the interview and demo question",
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
function Area(p: { id: string; label: string; value: string; onChange: (v: string) => void; err?: string; req?: boolean; max: number }) {
  return (
    <div>
      <label htmlFor={`f-${p.id}`} className={LABEL}>{p.label} {p.req && <Req />}</label>
      <textarea id={`f-${p.id}`} rows={5} value={p.value} onChange={(e) => p.onChange(e.target.value)} maxLength={p.max} aria-required={p.req || undefined} aria-invalid={!!p.err}
        aria-describedby={`c-${p.id}${p.err ? ` e-${p.id}` : ""}`} className={INPUT} />
      <p id={`c-${p.id}`} className="mt-1 text-sm">{p.value.length} / {p.max} characters</p>
      <Err id={p.id} msg={p.err} />
    </div>
  );
}
function Radio(p: { id: string; legend: string; value: string; onChange: (v: string) => void; err?: string; req?: boolean; options: Opt }) {
  return (
    <fieldset id={`f-${p.id}`} tabIndex={-1} aria-invalid={!!p.err} aria-describedby={p.err ? `e-${p.id}` : undefined}>
      <legend className={LABEL}>{p.legend} {p.req && <Req />}</legend>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {p.options.map((o) => (
          <label key={o.value} className="flex min-h-[48px] cursor-pointer items-start gap-3 rounded-xl border border-[color:var(--careers-control-border)] bg-surface-2 px-3 py-3 has-[:checked]:border-[color:var(--careers-accent)] has-[:checked]:bg-surface-3 has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-[color:var(--careers-accent)]">
            <input type="radio" name={p.id} value={o.value} checked={p.value === o.value} onChange={() => p.onChange(o.value)} className="mt-1 h-4 w-4 accent-[color:var(--careers-accent)]" />
            <span><span className="font-medium">{o.label}</span>{o.hint && <span className="block text-sm">{o.hint}</span>}</span>
          </label>
        ))}
      </div>
      <Err id={p.id} msg={p.err} />
    </fieldset>
  );
}
function Checks(p: { id: string; legend: string; values: string[]; onToggle: (v: string) => void; err?: string; req?: boolean; options: Opt; hint?: string }) {
  return (
    <fieldset id={`f-${p.id}`} tabIndex={-1} aria-invalid={!!p.err} aria-describedby={[p.hint ? `h-${p.id}` : "", p.err ? `e-${p.id}` : ""].filter(Boolean).join(" ") || undefined}>
      <legend className={LABEL}>{p.legend} {p.req && <Req />}</legend>
      {p.hint && <p id={`h-${p.id}`} className="mt-1 text-sm">{p.hint}</p>}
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
function Review({ title, rows, onEdit }: { title: string; rows: [string, string][]; onEdit: () => void }) {
  return (
    <section className="rounded-2xl border border-gold/25 bg-surface-2 p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display text-xl">{title}</h3>
        <button type="button" onClick={onEdit} className="min-h-[44px] rounded-full px-3 font-semibold text-[color:var(--careers-accent)] underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--careers-accent)]">Edit<span className="sr-only"> {title}</span></button>
      </div>
      <dl className="mt-3 grid gap-x-6 gap-y-2 text-[0.95rem] sm:grid-cols-[12rem_1fr]">
        {rows.map(([k, v]) => <div key={k} className="contents"><dt className="font-semibold">{k}</dt><dd className="whitespace-pre-wrap break-words">{v}</dd></div>)}
      </dl>
    </section>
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
