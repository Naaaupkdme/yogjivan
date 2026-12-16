import { RepeatEnquiry } from "./RepeatEnquiry";
import { groupSummary, validChoice, type GroupChoice } from "@/lib/facts/group-schedule";
import { useEffect, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Check, Loader2, MessageCircle, ShieldCheck, Sparkles } from "lucide-react";
import { defaultCountries, parseCountry } from "react-international-phone";
import type { CountryIso2 } from "react-international-phone";
import { SearchablePhoneInput } from "@/components/site/SearchablePhoneInput";
import { leadErrorMessage } from "@/lib/leads";
import { LeadGuardFields } from "@/components/site/LeadGuardFields";
import { trackFormStart } from "@/lib/analytics";
import { captureAttribution, detectMarket, leadAttributionMeta, onConsentAttributionSync, type Attribution } from "@/lib/attribution";
import { waHref } from "@/lib/wa";
import { ONLINE_CLASS, TRIAL } from "@/lib/facts";
import { PUBLIC_TRUST } from "@/lib/facts/trust";
import { useLeadSubmission, getTimezone } from "@/lib/leads/form-submission";

/**
 * Two-field inline enquiry form for the live online group funnel.
 *
 * Exists so visitors on /online-yoga-classes never have to leave the page to
 * ask for a class — every extra navigation step loses leads. Uses the existing
 * lead pipeline (submitLead -> leads table) with source="website"; the funnel
 * is distinguished through non-PII meta only.
 */

const schema = z.object({
  name: z.string().trim().min(2, "Please share your full name").max(120),
  whatsapp: z.string().trim().min(6, "Please share a valid WhatsApp number").max(40),
});

const groupMarkets: Record<string, CountryIso2> = {
  "America/Toronto":"ca", "America/Edmonton":"ca", "America/Vancouver":"ca", "America/Winnipeg":"ca",
  "America/New_York":"us","America/Denver":"us","America/Los_Angeles":"us","America/Chicago":"us",
  "Europe/London":"gb", "Asia/Kolkata":"in", "Asia/Dubai":"ae", "Asia/Riyadh":"sa", "Asia/Qatar":"qa","Asia/Ho_Chi_Minh":"vn",
  "Australia/Sydney":"au","Australia/Brisbane":"au","Australia/Perth":"au","Australia/Melbourne":"au",
};
const FORM_ID = "online_group_quick_enquiry";
const SUPPORTED_ISO2 = new Set(defaultCountries.map((c) => parseCountry(c).iso2 as string));

const TRUST_POINTS = [
  `Live 2-way video — groups capped at ${ONLINE_CLASS.maxGroupSize} students`,
  `${PUBLIC_TRUST.studentsTaught} students guided across ${PUBLIC_TRUST.countries} countries`,
  `Taught in English — no experience needed`,
];

export function QuickEnquiryForm({ id = "quick-enquiry", group }: { group?: GroupChoice; id?: string }) {
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [errors, setErrors] = useState<{ name?: string; whatsapp?: string }>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [attribution, setAttribution] = useState<Attribution>({});
  const [country, setCountry] = useState<CountryIso2>("vn");
  const submission = useLeadSubmission();
  const market = (group && groupMarkets[group.group_zone]) || country;

  useEffect(() => {
    const a = captureAttribution();
    setAttribution(a);
    const market = detectMarket(a);
    if (market && SUPPORTED_ISO2.has(market)) setCountry(market as CountryIso2);
    return onConsentAttributionSync(setAttribution);
  }, []);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || (group && !validChoice(group))) return;
    const parsed = schema.safeParse({ name, whatsapp });
    if (!parsed.success) {
      const next: typeof errors = {};
      parsed.error.issues.forEach((i) => {
        next[i.path[0] as "name" | "whatsapp"] = i.message;
      });
      setErrors(next);
      return;
    }
    setErrors({});

    try {
      await submission.submit({
        data: { ...parsed.data, group },
        formId: FORM_ID,
        category: "online_group",
        setBusy,
        buildPayload: (data, leadEventId) => ({
          name: data.name,
          whatsapp: data.whatsapp,
          preferred_experience: "Live online group classes",
          ...(group ? { preferred_time: groupSummary(group) } : {}),
          status: "submitted",
          source: "website",
          meta: {
            funnel: "online_group_inline",
            landing_page: "/online-yoga-classes",
            lead_event_id: leadEventId,
            market,
            timezone: group?.group_zone ?? getTimezone(),
            ...data.group,
            ...leadAttributionMeta(attribution),
          },
        }),
        onSuccess: ({ outcome }) => {
          setRepeat(outcome === "duplicate");
          setDone(true);
          setName("");
          setWhatsapp("");
        },
        onError: (err) => {
          console.error(err);
          toast.error(leadErrorMessage(err));
        },
      });
    } catch {
      /* handled in onError */
    }
  }

  if (repeat) return <RepeatEnquiry intent="group" id={id} />;

  if (done) {
    return (
      <div id={id} className="glass-luxe rounded-[1.5rem] p-6 text-center sm:p-9">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full border-2 border-emerald-400/60 bg-emerald-400/10">
          <Check className="h-7 w-7 text-emerald-300" />
        </div>
        <h2 id={`${id}-heading`} className="mt-5 font-display text-2xl leading-tight sm:text-3xl">Request received.</h2>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
          Our team will message you on WhatsApp with the next available class times. You can also
          start the conversation right now.
        </p>
        <a
          href={waHref("group")}
          target="_blank"
          rel="noopener noreferrer"
          data-cta-location="online_group_quick_success"
          className="btn-gold mt-6 justify-center"
        >
          <MessageCircle className="h-4 w-4" /> Message us on WhatsApp
        </a>
      </div>
    );
  }

  return (
    <form
      id={id}
      onSubmit={onSubmit}
      onChangeCapture={(event) => {
        const field = event.target;
        if ((field instanceof HTMLInputElement || field instanceof HTMLSelectElement ||
             field instanceof HTMLTextAreaElement) && /^(pv|qe)-/.test(field.name)) {
          trackFormStart(FORM_ID);
        }
      }}
      data-cta-location="online_group_quick_form"
      className="glass-luxe rounded-[1.5rem] p-6 sm:p-8"
      noValidate
    >
      <LeadGuardFields />
      <h2 id={`${id}-heading`} className="font-display text-2xl leading-tight sm:text-3xl">
        {group?.group_slot==="custom"?"Send your preferred time":"Where can we confirm your trial?"}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        {group?.group_slot === "custom"
          ? "Share your name and WhatsApp number so we can contact you if this time opens up. This does not reserve a seat."
          : TRIAL.summary + " We’ll confirm availability on WhatsApp."}
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="qe-name"
            className="mb-2 block text-[0.6rem] uppercase tracking-[0.26em] text-muted-foreground"
          >
            Full name *
          </label>
          <input
            id="qe-name"
            name="qe-name"
            autoComplete="name"
            value={name}
            placeholder="Your full name"
            onChange={(e) => {
              setName(e.target.value);
              setErrors((s) => ({ ...s, name: undefined }));
            }}
            aria-invalid={Boolean(errors.name)}
            className="w-full rounded-[1rem] border border-white/10 bg-white/[0.04] px-3 py-3 text-sm outline-none transition-colors focus:border-[color:var(--gold)]/60"
          />
          {errors.name && <p className="mt-1.5 text-xs text-red-300">{errors.name}</p>}
        </div>

        <div>
          <label
            htmlFor="qe-whatsapp"
            className="mb-2 block text-[0.6rem] uppercase tracking-[0.26em] text-muted-foreground"
          >
            WhatsApp number *
          </label>
          <SearchablePhoneInput
            value={whatsapp}
            onChange={(v) => {
              setWhatsapp(v);
              setErrors((s) => ({ ...s, whatsapp: undefined }));
            }}
            defaultCountry={market}
            localFlags={!!group}
            placeholder={group ? "Your number" : "912 345 678"}
            name="qe-whatsapp"
            ariaLabel="WhatsApp number"
          />
          {errors.whatsapp && <p className="mt-1.5 text-xs text-red-300">{errors.whatsapp}</p>}
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <button type="submit" disabled={busy || (!!group && !validChoice(group))} className="btn-gold flex-1 justify-center">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {busy ? "Sending…" : group?.group_slot === "custom" ? "Request this time" : TRIAL.ctaLabel}
        </button>
        <a
          href={waHref("group")}
          target="_blank"
          rel="noopener noreferrer"
          data-cta-location="online_group_quick_whatsapp"
          className="btn-ghost-gold flex-1 justify-center"
        >
          <MessageCircle className="h-4 w-4 text-[#25D366]" /> Chat on WhatsApp instead
        </a>
      </div>

      <ul className="mt-5 grid gap-2 sm:grid-cols-3">
        {TRUST_POINTS.map((t) => (
          <li key={t} className="flex gap-2 text-xs leading-relaxed text-muted-foreground">
            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[color:var(--gold)]" />
            {t}
          </li>
        ))}
      </ul>

      <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[color:var(--gold)]" />
        <span>We only use your details to arrange your classes. No spam, and you can ask us to delete your
        details at any time. <a className="underline" href="/privacy" target="_blank" rel="noopener noreferrer">Privacy policy</a></span>
      </p>
    </form>
  );
}
