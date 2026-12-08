// Manual 100-point scorecard and CSV export helpers (no automated decisions).
import { z } from "zod";

export const SCORE_FIELDS = [
  { key: "score_english", label: "English communication", max: 25 },
  { key: "score_knowledge", label: "Yoga knowledge", max: 25 },
  { key: "score_demo", label: "Practical demo", max: 20 },
  { key: "score_safety", label: "Safety and modifications", max: 15 },
  { key: "score_professionalism", label: "Professionalism", max: 10 },
  { key: "score_setup", label: "Technical setup", max: 5 },
] as const;
export type ScoreKey = (typeof SCORE_FIELDS)[number]["key"];
/** Use the same prompts and examples for every candidate. Scores remain manual. */
export const INTERVIEW_EVIDENCE: Record<ScoreKey, { prompt: string; anchors: readonly [string, string, string] }> = {
  score_english: {
    prompt: "Ask the candidate to explain a movement in English to a new student and respond to a follow-up.",
    anchors: ["Instructions are difficult to follow.", "Gives clear, usable cues and answers the question.", "Adjusts phrasing and checks that the student understood."],
  },
  score_knowledge: {
    prompt: "Ask why they chose the sequence, warm-up and progression for a beginner session.",
    anchors: ["The sequence has no clear rationale.", "Explains a coherent order and a suitable beginner progression.", "Explains trade-offs and adapts the sequence when a student's needs change."],
  },
  score_demo: {
    prompt: "Use the same five-minute live teaching demonstration with every candidate.",
    anchors: ["The class is difficult to follow on video.", "Demonstrates clearly, paces cues and observes the participant.", "Uses what they see to give timely feedback and checks the adjustment."],
  },
  score_safety: {
    prompt: "During the demo, say that a movement feels sharp or uncomfortable. Ask how they would respond.",
    anchors: ["Continues without checking or offers an unsafe cue.", "Pauses, checks and offers an appropriate simpler option or stops.", "Explains the limits of remote observation and when to stop or refer out."],
  },
  score_professionalism: {
    prompt: "Ask how they would handle a late student or an unexpected schedule change.",
    anchors: ["Gives no clear plan or sets unrealistic expectations.", "Communicates clearly and respects agreed boundaries.", "Explains how they would confirm the next step and follow through."],
  },
  score_setup: {
    prompt: "Check sound, camera framing and available space during the same live demo.",
    anchors: ["Sound or framing prevents instruction.", "Sound and full-body framing are usable.", "Shows consistent framing and a practical fallback if equipment fails."],
  },
};

export const scorePatchSchema = z.object(
  Object.fromEntries(SCORE_FIELDS.map((f) => [f.key, z.number().int().min(0).max(f.max).nullable().optional()])) as Record<ScoreKey, z.ZodOptional<z.ZodNullable<z.ZodNumber>>>,
).strict();

/** Total only when every component is scored; otherwise null (incomplete). */
export function scoreTotal(row: Partial<Record<ScoreKey, number | null>>): number | null {
  let t = 0;
  for (const f of SCORE_FIELDS) {
    const v = row[f.key];
    if (v === null || v === undefined) return null;
    t += v;
  }
  return t;
}

export const STATUSES = [
  { value: "new", label: "New" }, { value: "under_review", label: "Under review" },
  { value: "shortlisted", label: "Shortlisted" }, { value: "interview", label: "Interview" },
  { value: "demo", label: "Demo" }, { value: "verification", label: "Verification" },
  { value: "selected", label: "Selected" }, { value: "on_hold", label: "On hold" },
  { value: "not_selected", label: "Not selected" }, { value: "withdrawn", label: "Withdrawn" },
] as const;
export const statusSchema = z.enum(STATUSES.map((s) => s.value) as [string, ...string[]]);

export const VERIFICATION_CHECKS = [
  { key: "qualification", label: "Degree / diploma verified" },
  { key: "experience", label: "Teaching experience verified" },
  { key: "english", label: "English screening passed" },
  { key: "demo", label: "Teaching demo completed" },
  { key: "specialist", label: "Specialist training verified (if relevant)" },
  { key: "setup", label: "Home teaching setup checked" },
] as const;

/** Neutralise spreadsheet formula injection and quote for CSV. */
export function csvCell(v: unknown): string {
  let s = v === null || v === undefined ? "" : Array.isArray(v) ? v.join("; ") : String(v);
  if (/^(?:[\t\r\n]|[\s\uFEFF]*[=+\-@])/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}
export function toCsv(rows: unknown[][]): string {
  return rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
}
