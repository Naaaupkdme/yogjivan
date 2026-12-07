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
export const SUGGESTED_THRESHOLD = 75;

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
