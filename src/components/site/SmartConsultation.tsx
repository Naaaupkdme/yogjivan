import { RepeatEnquiry } from "./RepeatEnquiry";
import { waHref } from "@/lib/wa";
import { detectMarket } from "@/lib/attribution";
import { defaultCountries, parseCountry, type CountryIso2 } from "react-international-phone";
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Check, ShieldCheck, Sparkles, Clock, Heart, MessageCircle } from "lucide-react";
import { z } from "zod";
import { toast } from "sonner";
import { SearchablePhoneInput } from "@/components/site/SearchablePhoneInput";
import { leadErrorMessage } from "@/lib/leads";
import { LeadGuardFields } from "@/components/site/LeadGuardFields";
import { SOCIAL } from "@/lib/social";
import { trackFormStart } from "@/lib/analytics";
import { PUBLIC_TRUST } from "@/lib/facts/trust";
import { useLeadSubmission } from "@/lib/leads/form-submission";

const SERVICES = [
  "Private Session",
  "Studio Classes",
  "Online Classes",
  "Personalized Wellness Yoga",
  "Corporate Wellness",
  "Not sure yet",
];

const schema = z.object({
  name: z.string().trim().min(2, "Please share your full name").max(120),
  whatsapp: z.string().trim().min(6, "Please share a valid WhatsApp number").max(40),
  email: z.string().trim().email("Please share a valid email").max(200).optional().or(z.literal("")),
  service: z.string().min(1, "Please choose one option"),
  message: z.string().max(1000).optional(),
});

const TRUST = [
  { Icon: Sparkles, t: "12+ Years" },
  { Icon: Heart, t: `${PUBLIC_TRUST.studentsTaught} Students Guided` },
  { Icon: ShieldCheck, t: "Small batches, max 8" },
  { Icon: Clock, t: "WhatsApp follow-up" },
];

type FormState = {
  name: string;
  whatsapp: string;
  email: string;
  service: string;
  message: string;
};

const empty: FormState = { name: "", whatsapp: "", email: "", service: "", message: "" };

export function SmartConsultation() {
  const [form, setForm] = useState<FormState>(empty);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const submission = useLeadSubmission();
  const focusingError = useRef(false);
  const [country, setCountry] = useState<CountryIso2>("vn");
  useEffect(() => {
    const hint = detectMarket();
    const match = defaultCountries.find((entry) => parseCountry(entry).iso2 === hint);
    if (match) setCountry(parseCountry(match).iso2);
  }, []);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((s) => ({ ...s, [key]: value }));
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;

    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      const next: typeof errors = {};
      parsed.error.issues.forEach((i) => { next[i.path[0] as keyof FormState] = i.message; });
      setErrors(next);
      const target = e.currentTarget.elements.namedItem(Object.keys(next)[0]);
      if (target instanceof HTMLElement) {
        focusingError.current = true;
        try { target.focus(); } finally { focusingError.current = false; }
      }
      return;
    }
    setErrors({});

    try {
      await submission.submit({
        data: parsed.data,
        formId: "smart_consultation",
        category: parsed.data.service,
        setBusy,
        buildPayload: (data, leadEventId) => ({
          name: data.name,
          whatsapp: data.whatsapp,
          email: data.email || undefined,
          preferred_experience: data.service,
          health_notes: data.message || undefined,
          status: "submitted",
          meta: {
            lead_event_id: leadEventId,
            funnel: "smart_consultation",
          },
        }),
        onSuccess: ({ outcome }) => {
          if (outcome === "duplicate") {
            setRepeat(true);
            return;
          }
          setDone(true);
          setForm(empty);
        },
        onError: (err) => {

          toast.error(leadErrorMessage(err));
        },
      });
    } catch {
      /* handled in onError */
    }
  }

  if (repeat) return <RepeatEnquiry intent="general" />;

  return (
    <div className="glass-luxe relative mx-auto max-w-3xl overflow-hidden rounded-[1.75rem] p-4 sm:p-10">
      <AnimatePresence mode="wait" initial={false}>
        {done ? (
          <motion.div
            key="done"
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="text-center py-6"
          >
            <motion.div
              initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 200, damping: 14 }}
              className="mx-auto grid h-16 w-16 place-items-center rounded-full border-2 border-emerald-400/60 bg-emerald-400/10 shadow-[0_0_40px_color-mix(in_oklab,oklch(0.8_0.2_150)_60%,transparent)]"
            >
              <Check className="h-8 w-8 text-emerald-300" />
            </motion.div>
            <h3 className="mt-6 font-display text-2xl sm:text-3xl leading-tight">Thanks — we've received your request.</h3>
            <p className="mt-3 mx-auto max-w-md text-sm text-muted-foreground leading-relaxed">
              We’ll follow up on WhatsApp.
            </p>
            <div className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:flex-row">
              <a href={waHref("general")} target="_blank" rel="noopener noreferrer" className="btn-gold justify-center">
                <MessageCircle className="h-4 w-4" /> Open WhatsApp Now
              </a>
              <button type="button" onClick={() => setDone(false)} className="btn-ghost-gold justify-center">
                Send another message
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.form
            key="form"
            noValidate
            onSubmit={onSubmit}
            onFocusCapture={(event) => {
              if (!focusingError.current && event.target.matches("input:not([type=hidden]), select, textarea")) {
                trackFormStart("smart_consultation");
              }
            }}
            initial={false} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.4 }}
          >
            <LeadGuardFields />
            <h3 className="font-display text-3xl sm:text-4xl leading-tight">Request a free consultation</h3>
            <p className="mt-3 max-w-xl text-sm text-muted-foreground leading-relaxed">
              Tell us which class interests you. We’ll reply on WhatsApp to agree on a time.
            </p>

            <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                label="Full Name *"
                name="name"
                autoComplete="name"
                placeholder="Your full name"
                value={form.name}
                onChange={(v) => update("name", v)}
                error={errors.name}
              />
              <div>
                <label htmlFor="whatsapp" className="block text-sm font-semibold text-foreground mb-2">
                  WhatsApp Number *
                </label>
                <SearchablePhoneInput
                  value={form.whatsapp}
                  onChange={(v) => update("whatsapp", v)}
                  defaultCountry={country}
                  placeholder="912 345 678"
                  errorId={errors.whatsapp ? "consultation-phone-error" : undefined}
                  required
                  name="whatsapp"
                  ariaLabel="WhatsApp number (search country or dial code)"
                />
                {errors.whatsapp && (
                  <p id="consultation-phone-error" role="alert" className="mt-1.5 text-sm font-medium text-red-800">{errors.whatsapp}</p>
                )}
              </div>
              <Field
                label="Email (optional)"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={(v) => update("email", v)}
                error={errors.email}
              />

              <div>
                <label htmlFor="consultation-service" className="block text-sm font-semibold text-foreground mb-2">
                  What are you interested in? *
                </label>
                <select
                  id="consultation-service"
                  name="service"
                  aria-label="What are you interested in?"
                  aria-required="true"
                  aria-invalid={!!errors.service}
                  aria-describedby={errors.service ? "consultation-service-error" : undefined}
                  value={form.service}
                  onChange={(e) => update("service", e.target.value)}
                  className="w-full rounded-[1rem] border border-foreground/60 bg-background px-4 py-3 text-base outline-none transition-colors focus:ring-2 focus:ring-primary"
                >
                  <option value="" className="bg-[color:var(--onyx)]">Select an option…</option>
                  {SERVICES.map((s) => (
                    <option key={s} value={s} className="bg-[color:var(--onyx)]">{s}</option>
                  ))}
                </select>
                {errors.service && (
                  <p id="consultation-service-error" role="alert" className="mt-1.5 text-sm font-medium text-red-800">{errors.service}</p>
                )}
              </div>
            </div>

            <div className="mt-4">
              <label htmlFor="consultation-message" className="block text-sm font-semibold text-foreground mb-2">
                Question or preferred time (optional)
              </label>
              <textarea
                id="consultation-message"
                name="message"
                aria-label="Question or preferred time (optional)"
                value={form.message}
                onChange={(e) => update("message", e.target.value)}
                rows={3}
                maxLength={1000}
                placeholder="For example, do you have evening classes in my time zone?"
                className="w-full rounded-xl border border-foreground/60 bg-background px-4 py-3 text-base outline-none transition-colors focus:ring-2 focus:ring-primary"
              />
            </div>

            <button type="submit" disabled={busy} className="btn-gold mt-7 w-full justify-center disabled:opacity-60">
              {busy ? "Sending…" : "Request my free consultation"} <ArrowRight className="h-4 w-4" />
            </button>
            <p className="mt-3 text-center text-sm leading-relaxed text-muted-foreground">
              Please leave medical and payment details out of this form.
            </p>
          </motion.form>
        )}
      </AnimatePresence>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-2 border-t border-white/[0.06] pt-5">
        {TRUST.map(({ Icon, t }) => (
          <span key={t} className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[0.55rem] uppercase tracking-[0.24em] text-foreground/80">
            <Icon className="h-3.5 w-3.5 text-[color:var(--gold)]" /> {t}
          </span>
        ))}
      </div>
    </div>
  );
}

function Field({
  label, name, placeholder, error, value, onChange, type = "text", autoComplete,
}: {
  label: string; name: string; placeholder: string; error?: string;
  value: string; onChange: (v: string) => void; type?: string; autoComplete?: string;
}) {
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-semibold text-foreground mb-2">{label}</label>
      <input
        id={name}
        name={name}
        type={type}
        aria-required={name === "name"}
        aria-invalid={!!error}
        aria-describedby={error ? name + "-error" : undefined}
        autoComplete={autoComplete}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-[1rem] border border-foreground/60 bg-background px-4 py-3 text-base outline-none transition-colors focus:ring-2 focus:ring-primary"
      />
      {error ? <p id={name + "-error"} role="alert" className="mt-1.5 text-sm font-medium text-red-800">{error}</p> : null}
    </div>
  );
}

