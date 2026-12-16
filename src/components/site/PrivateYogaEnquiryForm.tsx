import { RepeatEnquiry } from "./RepeatEnquiry";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Check, MessageCircle, ShieldCheck, Loader2, ArrowRight } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { defaultCountries, parseCountry } from "react-international-phone";
import type { CountryIso2 } from "react-international-phone";
import { SearchablePhoneInput } from "@/components/site/SearchablePhoneInput";
import { leadErrorMessage } from "@/lib/leads";
import { LeadGuardFields } from "@/components/site/LeadGuardFields";
import { waHref } from "@/lib/wa";
import { trackFormStart } from "@/lib/analytics";
import {
  captureAttribution,
  detectMarket,
  leadAttributionMeta,
  onConsentAttributionSync,
  type Attribution,
} from "@/lib/attribution";
import { useLeadSubmission, getTimezone } from "@/lib/leads/form-submission";
import {
  PRIVATE_PLAN_OPTIONS,
  PRIVATE_LANGUAGE_OPTIONS,
  ALL_ACCEPTED_PRIVATE_PLANS,
  VALID_PLAN_SESSIONS,
  privateRequestDetails,
} from "@/lib/leads/private-plans";

export { PRIVATE_PLAN_OPTIONS, PRIVATE_LANGUAGE_OPTIONS };

const LEVELS = ["Complete Beginner", "Some Yoga Experience", "Regular or Advanced Practitioner"];

const TIMES = ["Morning", "Afternoon", "Evening", "Flexible"];

const FOCUS = [
  "Foundations & Alignment",
  "Flexibility & Mobility",
  "Strength & Balance",
  "Advanced Practice",
  "Breathwork & Relaxation",
  "Not Sure — Please Advise",
];

const VI_OPTION_LABELS: Record<string, string> = {
  "Complete Beginner": "Người mới bắt đầu hoàn toàn",
  "Some Yoga Experience": "Đã có chút kinh nghiệm yoga",
  "Regular or Advanced Practitioner": "Tập đều đặn hoặc trình độ nâng cao",
  Morning: "Buổi sáng",
  Afternoon: "Buổi chiều",
  Evening: "Buổi tối",
  Flexible: "Linh hoạt",
  "Foundations & Alignment": "Nền tảng & Căn chỉnh tư thế",
  "Flexibility & Mobility": "Độ dẻo dai & Linh hoạt khớp",
  "Strength & Balance": "Sức mạnh & Thăng bằng",
  "Advanced Practice": "Luyện tập nâng cao",
  "Breathwork & Relaxation": "Kỹ thuật thở & Thư giãn",
  "Not Sure — Please Advise": "Chưa rõ — hãy tư vấn giúp tôi",
  "12-Session Plan": "Gói 12 buổi",
  "20-Session Plan": "Gói 20 buổi",
  "24-Session Plan": "Gói 24 buổi",
  "Custom Sessions": "Số buổi tùy chỉnh",
  "Not sure — help me choose": "Chưa chắc — hãy tư vấn giúp tôi",
  English: "Tiếng Anh",
  Vietnamese: "Tiếng Việt",
  Hindi: "Tiếng Hindi",
  "Flexible / Any": "Linh hoạt / Ngôn ngữ nào cũng được",
};

function createSchema(vi: boolean) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(2, vi ? "Vui lòng nhập họ và tên của bạn" : "Please share your full name")
      .max(120),
    whatsapp: z
      .string()
      .trim()
      .min(6, vi ? "Vui lòng nhập số WhatsApp hợp lệ" : "Please share a valid WhatsApp number")
      .max(40),
    level: z
      .string()
      .min(1, vi ? "Vui lòng chọn trình độ hiện tại của bạn" : "Please choose your current level"),
    plan: z
      .enum(ALL_ACCEPTED_PRIVATE_PLANS, {
        errorMap: () => ({
          message: vi ? "Vui lòng chọn gói buổi tập hợp lệ" : "Please select a valid session plan",
        }),
      })
      .or(z.literal(""))
      .optional(),
    language: z
      .enum(PRIVATE_LANGUAGE_OPTIONS, {
        errorMap: () => ({
          message: vi
            ? "Vui lòng chọn ngôn ngữ mong muốn hợp lệ"
            : "Please select a valid language preference",
        }),
      })
      .or(z.literal(""))
      .optional(),
    email: z
      .string()
      .trim()
      .email(vi ? "Vui lòng nhập địa chỉ email hợp lệ" : "Please share a valid email")
      .max(200)
      .optional()
      .or(z.literal("")),
    time: z.string().max(80).optional(),
    focus: z.string().max(80).optional(),
  });
}

type FormState = {
  name: string;
  whatsapp: string;
  level: string;
  plan: string;
  language: string;
  email: string;
  time: string;
  focus: string;
};

const empty: FormState = {
  name: "",
  whatsapp: "",
  level: "",
  plan: "",
  language: "",
  email: "",
  time: "",
  focus: "",
};

const FORM_ID = "private_yoga_enquiry";
const SUPPORTED_ISO2 = new Set(defaultCountries.map((c) => parseCountry(c).iso2 as string));

const NEXT_STEPS = [
  {
    title: "We read your request",
    body: "We look at your current level, what you want to work on and the times that suit you.",
  },
  {
    title: "We match you with a teacher",
    body: "You are matched with a Yog Jivan teacher suited to your level and goals, and we agree the match with you.",
  },
  {
    title: "Your first live 1-on-1 session",
    body: "Your matched teacher guides a live 60-minute session, and sessions are generally kept with that same teacher for continuity.",
  },
];

const NEXT_STEPS_VI = [
  {
    title: "Chúng tôi xem yêu cầu của bạn",
    body: "Đội ngũ xem xét trình độ hiện tại, mục tiêu luyện tập và khung giờ phù hợp với bạn.",
  },
  {
    title: "Chúng tôi ghép giáo viên phù hợp",
    body: "Bạn được ghép với một giáo viên Yog Jivan phù hợp với trình độ và mục tiêu, và cùng thống nhất với bạn.",
  },
  {
    title: "Buổi tập 1 kèm 1 trực tiếp đầu tiên",
    body: "Giáo viên đã ghép hướng dẫn buổi tập trực tiếp 60 phút, và các buổi sau thường giữ cùng giáo viên để nối tiếp tiến trình.",
  },
];

export type PrivateYogaEnquiryFormProps = {
  selectedPlan?: string;
  selectedIntent?: "demo" | "package";
  lang?: "EN" | "VI";
  onSelectPlan?: (plan: string) => void;
  /** Keeps the parent's intent in sync with manual selection changes so page CTAs always re-apply. */
  onSelectIntent?: (intent: "demo" | "package") => void;
};

export function PrivateYogaEnquiryForm({
  selectedPlan,
  selectedIntent = "package",
  lang = "EN",
  onSelectPlan,
  onSelectIntent,
}: PrivateYogaEnquiryFormProps = {}) {
  const formRef = useRef<HTMLFormElement>(null);
  const extrasRef = useRef<HTMLDetailsElement>(null);
  const [form, setForm] = useState<FormState>(() => ({
    ...empty,
    plan: selectedPlan || "",
  }));
  const vi = lang === "VI";
  const [intent, setIntent] = useState(selectedIntent);
  useEffect(() => {
    setIntent(selectedIntent);
  }, [selectedIntent]);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [busy, setBusy] = useState(false);
  const submission = useLeadSubmission();
  const [done, setDone] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [attribution, setAttribution] = useState<Attribution>({});
  const [country, setCountry] = useState<CountryIso2>("vn");

  useEffect(() => {
    if (selectedPlan !== undefined) {
      setForm((s) => (s.plan === selectedPlan ? s : { ...s, plan: selectedPlan }));
    }
  }, [selectedPlan]);

  useEffect(() => {
    const a = captureAttribution();
    setAttribution(a);
    const market = detectMarket(a);
    if (market && SUPPORTED_ISO2.has(market)) setCountry(market as CountryIso2);
    return onConsentAttributionSync(setAttribution);
  }, []);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((s) => ({ ...s, [key]: value }));
    setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const parsed = createSchema(vi).safeParse(intent === "demo" ? { ...form, plan: "" } : form);
    if (!parsed.success) {
      const next: typeof errors = {};
      parsed.error.issues.forEach((i) => {
        next[i.path[0] as keyof FormState] = i.message;
      });
      if (extrasRef.current && (next.email || next.language || next.time || next.focus)) {
        extrasRef.current.open = true;
      }
      setErrors(next);
      const firstKey = parsed.error.issues[0]?.path[0];
      if (typeof firstKey === "string") {
        const targetName = firstKey === "whatsapp" ? "pv-whatsapp" : `pv-${firstKey}`;
        window.requestAnimationFrame(() => {
          const el = formRef.current?.querySelector<HTMLElement>(
            `[id="${targetName}"], [name="${targetName}"]`,
          );
          if (el) {
            el.focus({ preventScroll: true });
            if (typeof el.scrollIntoView === "function") {
              el.scrollIntoView({ behavior: "instant", block: "center" });
            }
          }
        });
      }
      return;
    }
    setErrors({});

    try {
      await submission.submit({
        data: { ...parsed.data, requestIntent: intent },
        formId: FORM_ID,
        category: "private_online",
        setBusy,
        buildPayload: (data, leadEventId) => {
          const validatedPlan = data.plan && VALID_PLAN_SESSIONS.has(data.plan) ? data.plan : null;
          const validatedLanguage =
            data.language && (PRIVATE_LANGUAGE_OPTIONS as readonly string[]).includes(data.language)
              ? data.language
              : null;

          const planDetail =
            validatedPlan &&
            !["Custom / Undecided", "Not sure — help me choose"].includes(validatedPlan)
              ? validatedPlan
              : null;
          const langDetail =
            validatedLanguage && validatedLanguage !== "Flexible / Any"
              ? `Language: ${validatedLanguage}`
              : null;
          const details = [planDetail, langDetail].filter(Boolean).join(" · ");
          const request = privateRequestDetails(intent, details);
          const preferredExperience = request.preferredExperience;

          return {
            name: data.name,
            whatsapp: data.whatsapp,
            email: data.email || undefined,
            experience_level: data.level,
            preferred_experience: preferredExperience,
            preferred_time: data.time || undefined,
            goals: data.focus ? [data.focus] : [],
            status: "submitted",
            source: "website",
            meta: {
              funnel: request.funnel,
              landing_page: vi ? "/vi/yoga-1-kem-1-online" : "/private-online-yoga",
              lead_event_id: leadEventId,
              market: country,
              timezone: getTimezone(),
              plan_sessions: intent === "demo" ? null : validatedPlan,
              preferred_language: validatedLanguage,
              ...leadAttributionMeta(attribution, true),
            },
          };
        },
        onSuccess: ({ outcome }) => {
          setRepeat(outcome === "duplicate");
          setDone(true);
          setForm(empty);
        },
        onError: (err) => {
          console.error(err);
          toast.error(leadErrorMessage(err, lang));
        },
      });
    } catch {
      /* handled in onError */
    }
  }

  if (repeat) return <RepeatEnquiry intent="private" vi={vi} />;

  if (done) {
    return (
      <div className="glass-luxe rounded-[1.5rem] p-6 sm:p-9">
        <div className="text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full border-2 border-emerald-400/60 bg-emerald-400/10">
            <Check className="h-7 w-7 text-emerald-300" />
          </div>
          <h2 className="mt-5 font-display text-2xl leading-tight sm:text-3xl">
            {vi ? "Đã nhận yêu cầu." : "Request received."}
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
            {vi
              ? "Đã nhận yêu cầu. Đội ngũ Yog Jivan sẽ xác nhận thời gian với bạn; lịch chưa được tự động xác nhận."
              : "The Yog Jivan team will confirm the time with you. Your session is not automatically confirmed."}
          </p>
        </div>

        <ol className="mt-6 space-y-4 text-left">
          {(vi ? NEXT_STEPS_VI : NEXT_STEPS).map((s, i) => (
            <li key={s.title} className="flex gap-4">
              <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border border-[color:var(--gold)]/40 bg-[color:var(--gold)]/10 text-[0.7rem] font-semibold text-[color:var(--gold)]">
                {i + 1}
              </span>
              <div>
                <h3 className="text-sm font-semibold">{s.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-7 flex flex-col gap-3">
          <a
            href={waHref("private")}
            target="_blank"
            rel="noopener noreferrer"
            data-cta-location="private_yoga_success"
            className="btn-gold justify-center"
          >
            <MessageCircle className="h-4 w-4" />{" "}
            {vi ? "Nhắn cho chúng tôi qua WhatsApp" : "Message us on WhatsApp"}
          </a>
          <Link
            to={vi ? "/vi/lop-yoga-online" : "/online-yoga-classes"}
            data-cta-location="private_yoga_success"
            className="btn-ghost-gold justify-center"
          >
            {vi ? "Xem các lớp nhóm trực tiếp" : "Compare live group classes"}{" "}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      onChangeCapture={(event) => {
        const field = event.target;
        if ((field instanceof HTMLInputElement || field instanceof HTMLSelectElement ||
             field instanceof HTMLTextAreaElement) && /^(pv|qe)-/.test(field.name)) {
          trackFormStart(FORM_ID);
        }
      }}
      data-cta-location="private_yoga_form"
      className="glass-luxe scroll-mb-24 rounded-[1.5rem] p-6 sm:p-8"
      noValidate
    >
      <LeadGuardFields />
      <h2 className="font-display text-2xl leading-tight sm:text-3xl">
        {intent === "demo"
          ? vi
            ? "Yêu cầu buổi trải nghiệm yoga riêng miễn phí 60 phút"
            : "Free 60-minute demo"
          : vi
            ? "Gửi yêu cầu gói yoga riêng"
            : "Enquire about private 1-on-1 yoga"}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        {vi
          ? "Đội ngũ sẽ xác nhận lịch với bạn. Không yêu cầu thanh toán trên trang này."
          : "We’ll confirm the time on WhatsApp. No payment required."}
      </p>

      <fieldset className="mt-3 min-w-0" disabled={busy}>
        <legend className="sr-only">
          {vi ? "Loại yêu cầu" : "What would you like to arrange?"}
        </legend>
        <div className="yj-request-switch">
          {(["demo", "package"] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={intent === value}
              onClick={() => {
                setIntent(value);
                onSelectIntent?.(value);
              }}
            >
              {value === "demo"
                ? vi
                  ? "Buổi trải nghiệm miễn phí"
                  : "Free demo"
                : vi
                  ? "Gói tập riêng"
                  : "Paid packages"}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field
          label={vi ? "Họ và tên *" : "Full name *"}
          value={form.name}
          onChange={(v) => update("name", v)}
          error={errors.name}
          placeholder={vi ? "Họ và tên của bạn" : "Your full name"}
          name="pv-name"
          autoComplete="name"
        />

        <div>
          <label
            htmlFor="pv-whatsapp"
            className="mb-2 block text-[0.6rem] uppercase tracking-[0.26em] text-muted-foreground"
          >
            {vi ? "Số WhatsApp *" : "WhatsApp number *"}
          </label>
          <SearchablePhoneInput
            value={form.whatsapp}
            onChange={(v) => update("whatsapp", v)}
            defaultCountry={country}
            placeholder={vi ? "Số điện thoại" : "Your number"}
            name="pv-whatsapp"
            ariaLabel={vi ? "Số WhatsApp" : "WhatsApp number"}
            lang={lang}
          />
          {errors.whatsapp && (
            <p role="alert" className="mt-1.5 text-xs text-red-300">
              {errors.whatsapp}
            </p>
          )}
        </div>

        <Select
          label={vi ? "Trình độ hiện tại *" : "Your current level *"}
          value={form.level}
          onChange={(v) => update("level", v)}
          error={errors.level}
          options={LEVELS}
          getLabel={vi ? (o) => VI_OPTION_LABELS[o] ?? o : undefined}
          name="pv-level"
          placeholder={vi ? "Chọn một mục" : "Choose one"}
        />

        {intent === "package" && (
          <Select
            label={vi ? "Gói tập mong muốn (không bắt buộc)" : "Preferred session plan (optional)"}
            value={form.plan}
            onChange={(v) => {
              update("plan", v);
              onSelectPlan?.(v);
            }}
            options={PRIVATE_PLAN_OPTIONS}
            getLabel={vi ? (o) => VI_OPTION_LABELS[o] ?? o : undefined}
            name="pv-plan"
            placeholder={vi ? "Chọn gói (không bắt buộc)" : "Choose a plan (optional)"}
            error={errors.plan}
          />
        )}
      </div>

      <details className="yj-demo-extras" ref={extrasRef}>
        <summary>
          {vi ? "Thời gian và tùy chọn khác (không bắt buộc)" : "More preferences (optional)"}
        </summary>
        <div className="grid gap-3 pb-4 sm:grid-cols-2">
          <Select
            label={vi ? "Ngôn ngữ mong muốn (không bắt buộc)" : "Language preference (optional)"}
            value={form.language}
            onChange={(v) => update("language", v)}
            options={PRIVATE_LANGUAGE_OPTIONS}
            getLabel={vi ? (o) => VI_OPTION_LABELS[o] ?? o : undefined}
            name="pv-language"
            placeholder={vi ? "Chọn ngôn ngữ (không bắt buộc)" : "Choose language (optional)"}
            error={errors.language}
          />
          <Select
            label={
              vi
                ? "Thời gian mong muốn (giờ địa phương)"
                : "Preferred session time (in your local time zone)"
            }
            value={form.time}
            onChange={(v) => update("time", v)}
            options={TIMES}
            getLabel={vi ? (o) => VI_OPTION_LABELS[o] ?? o : undefined}
            name="pv-time"
            placeholder={
              vi
                ? "Khung giờ nào cũng phù hợp (theo múi giờ của bạn)"
                : "Any time works (scheduled in your time zone)"
            }
          />
          <Field
            label={vi ? "Email (không bắt buộc)" : "Email (optional)"}
            value={form.email}
            onChange={(v) => update("email", v)}
            error={errors.email}
            placeholder={vi ? "ban@example.com" : "you@example.com"}
            name="pv-email"
            type="email"
            autoComplete="email"
          />
          <Select
            label={vi ? "Mục tiêu chính (không bắt buộc)" : "Main focus (optional)"}
            value={form.focus}
            onChange={(v) => update("focus", v)}
            options={FOCUS}
            getLabel={vi ? (o) => VI_OPTION_LABELS[o] ?? o : undefined}
            name="pv-focus"
            placeholder={vi ? "Chọn một mục" : "Choose one"}
          />
        </div>
      </details>

      <button type="submit" disabled={busy} className="btn-gold mt-3 w-full justify-center">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {busy
          ? vi
            ? "Đang gửi…"
            : "Sending…"
          : intent === "demo"
            ? vi
              ? "Yêu cầu tập thử miễn phí"
              : "Request free demo"
            : vi
              ? "Gửi yêu cầu gói tập riêng"
              : "Enquire About Private 1-on-1 Yoga"}
      </button>

      <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[color:var(--gold)]" />
        {vi
          ? "Chúng tôi chỉ dùng thông tin để sắp xếp buổi tập. Không gửi thư rác; bạn có thể yêu cầu xóa thông tin bất cứ lúc nào."
          : "We use your details only to arrange classes. Ask us to delete them anytime."}
      </p>
    </form>
  );
}

function Field({
  label,
  value,
  onChange,
  error,
  placeholder,
  name,
  type = "text",
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  placeholder?: string;
  name: string;
  type?: string;
  autoComplete?: string;
}) {
  return (
    <div>
      <label
        htmlFor={name}
        className="mb-2 block text-[0.6rem] uppercase tracking-[0.26em] text-muted-foreground"
      >
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        autoComplete={autoComplete}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? name + "-error" : undefined}
        className="w-full rounded-[1rem] border border-white/10 bg-white/[0.04] px-3 py-3 text-sm outline-none transition-colors focus:border-[color:var(--gold)]/60"
      />
      {error && (
        <p id={name + "-error"} role="alert" className="mt-1.5 text-xs text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}

function Select({
  label,
  value,
  onChange,
  error,
  options,
  getLabel,
  name,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  options: readonly string[];
  getLabel?: (option: string) => string;
  name: string;
  placeholder: string;
}) {
  return (
    <div>
      <label
        htmlFor={name}
        className="mb-2 block text-[0.6rem] uppercase tracking-[0.26em] text-muted-foreground"
      >
        {label}
      </label>
      <select
        id={name}
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? name + "-error" : undefined}
        className="w-full rounded-[1rem] border border-white/10 bg-white/[0.04] px-3 py-3 text-sm outline-none transition-colors focus:border-[color:var(--gold)]/60"
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o} value={o} className="bg-[color:var(--onyx)]">
            {getLabel ? getLabel(o) : o}
          </option>
        ))}
      </select>
      {error && (
        <p id={name + "-error"} role="alert" className="mt-1.5 text-xs text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
