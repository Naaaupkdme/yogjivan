// Shared (browser + server) application validation. The server re-validates everything.
import { z } from "zod";
import {
  CAPACITY, DAYS, ENGLISH, EXPERIENCE, FOCUS_AREAS, FORMATS, INTERNATIONAL, ONLINE_EXPERIENCE,
  QUALIFICATIONS, REQUIRED_SETUP, ROLE_SLUG, SETUP, START, STYLES, TIME_WINDOWS,
} from "./content";

const vals = <T extends readonly { value: string }[]>(o: T) => o.map((x) => x.value) as [T[number]["value"], ...T[number]["value"][]];
const text = (min: number, max: number) => z.string().trim().min(min).max(max);
const optText = (max: number) => z.string().trim().max(max).optional().default("");
const multi = <T extends readonly { value: string }[]>(o: T, min = 1) => z.array(z.enum(vals(o))).min(min).max(o.length)
  .transform((a) => Array.from(new Set(a)));

export const DEGREE_LEVELS = ["diploma", "bachelor", "master", "doctorate", "other_degree"] as const;
const currentYear = () => new Date().getUTCFullYear();

/** Accepts an https URL only; never fetched by the server. */
export const httpsLink = z.string().trim().max(300).refine((v) => {
  if (!v) return true;
  try { const u = new URL(v); return u.protocol === "https:" && !!u.hostname && !u.username && !u.password; } catch { return false; }
}, "Use a full https:// link").optional().default("");

/** Country code + local digits → E.164. Accepts spaces, dashes, brackets. */
export function normalizeWhatsApp(countryCode: string, local: string): string | null {
  const cc = countryCode.replace(/\D/g, "");
  let digits = local.replace(/[\s\-().]/g, "");
  if (digits.startsWith("+")) { digits = digits.slice(1); if (!/^\d+$/.test(digits)) return null; return digits.length >= 8 && digits.length <= 15 ? `+${digits}` : null; }
  if (!/^\d+$/.test(digits) || !/^\d{1,3}$/.test(cc)) return null;
  digits = digits.replace(/^0+/, "");
  if (digits.startsWith(cc) && digits.length - cc.length >= 8) digits = digits.slice(cc.length);
  const full = cc + digits;
  return full.length >= 8 && full.length <= 15 ? `+${full}` : null;
}

export const step1Schema = z.object({
  fullName: text(2, 120),
  email: z.string().trim().toLowerCase().max(200).email(),
  whatsappCountry: z.string().regex(/^\+?\d{1,3}$/),
  whatsappLocal: text(5, 20),
  city: text(2, 80),
  state: text(2, 80),
  basedInIndia: z.enum(["yes", "no"]),
  qualificationLevel: z.enum(vals(QUALIFICATIONS)),
  qualificationTitle: optText(150),
  institution: optText(150),
  completionYear: z.string().trim().max(4).optional().default(""),
  experience: z.enum(vals(EXPERIENCE)),
  english: z.enum(vals(ENGLISH)),
}).superRefine((d, ctx) => {
  if (!normalizeWhatsApp(d.whatsappCountry, d.whatsappLocal)) ctx.addIssue({ code: "custom", path: ["whatsappLocal"], message: "Enter a valid WhatsApp number" });
  if ((DEGREE_LEVELS as readonly string[]).includes(d.qualificationLevel)) {
    if (d.qualificationTitle.length < 2) ctx.addIssue({ code: "custom", path: ["qualificationTitle"], message: "Enter the exact qualification title" });
    if (d.institution.length < 2) ctx.addIssue({ code: "custom", path: ["institution"], message: "Enter the institution or university" });
    const y = Number(d.completionYear);
    if (!/^\d{4}$/.test(d.completionYear) || y < 1960 || y > currentYear()) ctx.addIssue({ code: "custom", path: ["completionYear"], message: "Enter the completion year (YYYY)" });
  }
});

export const step2Schema = z.object({
  styles: multi(STYLES),
  styleOther: optText(100),
  formats: multi(FORMATS),
  formatOther: optText(100),
  onlineExperience: z.enum(vals(ONLINE_EXPERIENCE)),
  international: z.enum(vals(INTERNATIONAL)),
  answerBeginner: text(40, 800),
  answerPain: text(30, 600),
  focusAreas: multi(FOCUS_AREAS, 0).optional().default([]),
  specialistTraining: optText(300),
  profileLink: httpsLink,
  videoLink: httpsLink,
}).superRefine((d, ctx) => {
  if (d.styles.includes("other") && d.styleOther.length < 2) ctx.addIssue({ code: "custom", path: ["styleOther"], message: "Tell us the other style" });
  if (d.formats.includes("other") && d.formatOther.length < 2) ctx.addIssue({ code: "custom", path: ["formatOther"], message: "Tell us the other format" });
});

export const step3Schema = z.object({
  days: multi(DAYS),
  timeWindows: multi(TIME_WINDOWS),
  capacity: z.enum(vals(CAPACITY)),
  start: z.enum(vals(START)),
  setup: multi(SETUP),
  willingInterview: z.enum(["yes", "no"]),
  restrictions: optText(400),
  referral: optText(120),
});

export const step4Schema = z.object({
  accuracy: z.literal(true, { errorMap: () => ({ message: "Please confirm your answers are accurate" }) }),
  privacyAck: z.literal(true, { errorMap: () => ({ message: "Please acknowledge the applicant privacy notice" }) }),
  futureConsent: z.boolean().optional().default(false),
});

export const applicationSchema = z.object({
  role: z.literal(ROLE_SLUG),
  idempotencyKey: z.string().regex(/^[A-Za-z0-9-]{16,100}$/),
  hp: z.string().max(200).optional().default(""),
  utm: z.record(z.string(), z.string()).optional().default({}),
  step1: step1Schema,
  step2: step2Schema,
  step3: step3Schema,
  step4: step4Schema,
});
export type ApplicationInput = z.input<typeof applicationSchema>;
export type Application = z.output<typeof applicationSchema>;

/**
 * Human-review flags. They never reject or score anyone; reviewers see them as context.
 */
export function eligibilityFlags(a: Pick<Application, "step1" | "step3">): string[] {
  const f: string[] = [];
  if (a.step1.basedInIndia === "no") f.push("not_based_in_india");
  if (a.step1.qualificationLevel === "certificate_only") f.push("no_yoga_degree_or_diploma");
  if (a.step1.experience === "lt3") f.push("under_3_years_experience");
  if (a.step1.english === "intermediate" || a.step1.english === "basic") f.push("english_below_advanced");
  if (a.step3.willingInterview === "no") f.push("declined_interview_or_demo");
  const s = new Set<string>(a.step3.setup);
  if (s.has("improvements") || REQUIRED_SETUP.some((r) => !s.has(r))) f.push("setup_incomplete");
  return f;
}

/** Stable JSON (sorted keys) for idempotent payload hashing. */
export function canonicalJson(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonicalJson).join(",")}]`;
  if (v && typeof v === "object") return `{${Object.keys(v as object).sort().map((k) => `${JSON.stringify(k)}:${canonicalJson((v as Record<string, unknown>)[k])}`).join(",")}}`;
  return JSON.stringify(v);
}
