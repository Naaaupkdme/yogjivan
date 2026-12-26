export type CheckIn = {
  day: string;
  backbend_cm?: number | null;
  reach_cm?: number | null;
  meditation_min?: number | null;
  protocol?: string | null;
  balance: number;
  focus: number;
  mobility: number;
  note: string;
  next: string;
};
export function comparePractice(rows: CheckIn[], from: "first" | "week" | "fortnight") {
  const ordered = [...rows].sort((a, b) => a.day.localeCompare(b.day));
  const last = ordered.at(-1);
  if (!last) return { last, base: undefined };
  const days = from === "week" ? 7 : from === "fortnight" ? 14 : 1;
  const candidates = ordered.filter(
    (v) => Date.parse(last.day) - Date.parse(v.day) >= days * 86400000,
  );
  return { last, base: from === "first" ? candidates[0] : candidates.at(-1) };
}
export function movementSeries(
  rows: CheckIn[],
  key: "backbend_cm" | "reach_cm",
  protocol?: string | null,
) {
  if (!protocol) return [];
  return rows
    .filter((v) => v.protocol === protocol && v[key] != null)
    .sort((a, b) => a.day.localeCompare(b.day));
}
export function reviewSchedule(rows: CheckIn[], today = new Date().toISOString().slice(0, 10)) {
  if (!rows.length) return "First check-in due";
  const ordered = [...rows].sort((a, b) => a.day.localeCompare(b.day));
  const first = Date.parse(ordered[0].day),
    last = Date.parse(ordered.at(-1)!.day);
  const week = 7 * 86400000;
  const next = first + (Math.floor((last - first) / week) + 1) * week;
  return Date.parse(today) >= next
    ? "Weekly check-in due"
    : "Next check-in · " + new Date(next).toISOString().slice(0, 10);
}
