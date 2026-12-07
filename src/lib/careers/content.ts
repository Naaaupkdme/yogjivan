// Single source of truth for the Online Yoga Teacher role copy and form options.
// Browser-safe: no secrets, no server imports.

export const ROLE_SLUG = "online-yoga-teacher" as const;
export const ROLE_TITLE = "Online Yoga Teacher";
export const ROLE_OPENINGS_DEFAULT = 10;
export const SITE = "https://www.yogjivan.com";
export const NOTICE_VERSION = "applicant-notice-2026-12-v1";

export type RoleStatus = "open" | "paused" | "closed" | "unknown";
export type RoleState = { status: RoleStatus; openings: number; datePosted: string | null };

export function applicationMode(role: RoleState): "apply" | "preview" | "unavailable" {
  if (role.status === "paused" || role.status === "closed") return "unavailable";
  return role.status === "open" && role.datePosted ? "apply" : "preview";
}

export const RECRUITMENT_WA_MESSAGE =
  "Hello Yog Jivan, I have a question about the Online Yoga Teacher application.";
export const RECRUITMENT_WA_HREF = `https://wa.me/84782046066?text=${encodeURIComponent(RECRUITMENT_WA_MESSAGE)}`;
export const RECRUITMENT_EMAIL = "hello@yogjivan.com";
export const RECRUITMENT_PHONE_DISPLAY = "+84 782 046 066";

/** Only these short campaign labels are carried from /careers to the form and stored privately. */
export const CAREERS_UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content"] as const;
export type CareersUtm = Partial<Record<(typeof CAREERS_UTM_KEYS)[number], string>>;

export function pickCareersUtm(search: Record<string, unknown>): CareersUtm {
  const out: CareersUtm = {};
  for (const k of CAREERS_UTM_KEYS) {
    const v = search[k];
    if (typeof v === "string" && /^[a-z0-9_.-]{1,40}$/i.test(v)) out[k] = v.toLowerCase();
  }
  return out;
}

export const FORMATS = [
  { value: "private", label: "Private 1-on-1" },
  { value: "group", label: "Live group" },
  { value: "couples", label: "Couples / partners" },
  { value: "family", label: "Family / parent–child" },
  { value: "other", label: "Other" },
] as const;

export const QUALIFICATIONS = [
  { value: "diploma", label: "Diploma in Yoga" },
  { value: "bachelor", label: "Bachelor’s degree in Yoga" },
  { value: "master", label: "Master’s degree in Yoga" },
  { value: "doctorate", label: "Doctorate in Yoga" },
  { value: "other_degree", label: "Other Yoga degree or diploma" },
  { value: "certificate_only", label: "Certificate only, or no degree/diploma" },
] as const;

export const EXPERIENCE = [
  { value: "lt3", label: "Less than 3 years" },
  { value: "3_5", label: "3–5 years" },
  { value: "6_10", label: "6–10 years" },
  { value: "gt10", label: "More than 10 years" },
] as const;

export const ENGLISH = [
  { value: "fluent", label: "Fluent", hint: "I teach full classes in English and answer any question naturally." },
  { value: "advanced", label: "Advanced", hint: "I teach independently in English with only occasional searching for words." },
  { value: "intermediate", label: "Intermediate", hint: "I can give cues but find open questions or long explanations difficult." },
  { value: "basic", label: "Basic", hint: "I cannot yet teach a full class in English on my own." },
] as const;

export const STYLES = [
  { value: "hatha", label: "Hatha" },
  { value: "vinyasa", label: "Vinyasa" },
  { value: "ashtanga", label: "Ashtanga" },
  { value: "power", label: "Power" },
  { value: "restorative_yin", label: "Restorative / Yin" },
  { value: "pranayama", label: "Pranayama" },
  { value: "meditation", label: "Meditation" },
  { value: "mobility", label: "Mobility / Alignment" },
  { value: "other", label: "Other" },
] as const;

export const ONLINE_EXPERIENCE = [
  { value: "none", label: "None yet" },
  { value: "lt1", label: "Less than 1 year" },
  { value: "1_2", label: "1–2 years" },
  { value: "3plus", label: "3+ years" },
] as const;

export const INTERNATIONAL = [
  { value: "regularly", label: "Regularly" },
  { value: "occasionally", label: "Occasionally" },
  { value: "not_yet", label: "Not yet" },
] as const;

export const FOCUS_AREAS = [
  { value: "beginners", label: "Beginners" },
  { value: "seniors", label: "Seniors" },
  { value: "mobility", label: "Mobility" },
  { value: "stress", label: "Stress management" },
  { value: "prenatal_postnatal", label: "Prenatal / postnatal" },
  { value: "children", label: "Children" },
] as const;

export const DAYS = [
  { value: "mon", label: "Monday" }, { value: "tue", label: "Tuesday" }, { value: "wed", label: "Wednesday" },
  { value: "thu", label: "Thursday" }, { value: "fri", label: "Friday" }, { value: "sat", label: "Saturday" },
  { value: "sun", label: "Sunday" },
] as const;

export const TIME_WINDOWS = [
  { value: "04_08", label: "4–8 AM IST" },
  { value: "08_12", label: "8 AM–12 PM IST" },
  { value: "12_16", label: "12–4 PM IST" },
  { value: "16_20", label: "4–8 PM IST" },
  { value: "20_24", label: "8 PM–12 AM IST" },
  { value: "00_04", label: "12–4 AM IST" },
  { value: "discuss", label: "Schedule to discuss" },
] as const;

export const CAPACITY = [
  { value: "1_2", label: "1–2 sessions of 60 minutes" },
  { value: "3_4", label: "3–4 sessions of 60 minutes" },
  { value: "5plus", label: "5 or more sessions of 60 minutes" },
  { value: "discuss", label: "To discuss" },
] as const;

export const START = [
  { value: "immediately", label: "Immediately" },
  { value: "2w", label: "Within two weeks" },
  { value: "1m", label: "Within one month" },
  { value: "later", label: "Later" },
] as const;

export const SETUP = [
  { value: "device", label: "Suitable laptop or desktop (tablet only as a backup)" },
  { value: "internet", label: "Stable internet" },
  { value: "room", label: "Quiet, well-lit room" },
  { value: "camera", label: "Stable camera mount with a full-body view" },
  { value: "microphone", label: "Clear microphone" },
  { value: "space", label: "Enough open space to show standing and floor movements" },
  { value: "backup", label: "Backup internet or power (useful, not required)" },
  { value: "improvements", label: "Setup improvements needed" },
] as const;

/** Required core setup items; "backup" is a contingency, not a requirement. */
export const REQUIRED_SETUP = ["device", "internet", "room", "camera", "microphone", "space"] as const;

export const SELECTION_STAGES = [
  { title: "Application review", body: "A member of the Yog Jivan team reads every application in full. No automated scoring or AI decides who moves forward." },
  { title: "English screening", body: "A short spoken conversation to hear how you explain, cue and answer questions." },
  { title: "Technical interview", body: "Yoga knowledge, alignment, sequencing, anatomy awareness and safe modifications." },
  { title: "Teaching demonstration", body: "A live online demo so we can see your pacing, cues and camera setup." },
  { title: "Qualification verification", body: "We verify your degree or diploma and any specialist training before any offer." },
] as const;
