import { ONLINE_PLANS, type Plan } from "./pricing";

export const cities: Record<string, string> = {
  Toronto: "America/Toronto",
  Montréal: "America/Toronto",
  Ottawa: "America/Toronto",
  "New York": "America/New_York",
  Philadelphia: "America/New_York",
  Boston: "America/New_York",
  Buffalo: "America/New_York",
  Winnipeg: "America/Winnipeg",
  Chicago: "America/Chicago",
  Minneapolis: "America/Chicago",
  Edmonton: "America/Edmonton",
  Calgary: "America/Edmonton",
  Denver: "America/Denver",
  Vancouver: "America/Vancouver",
  "Los Angeles": "America/Los_Angeles",
  London: "Europe/London",
  Birmingham: "Europe/London",
  Manchester: "Europe/London",
  Sydney: "Australia/Sydney",
  Melbourne: "Australia/Melbourne",
  Brisbane: "Australia/Brisbane",
  Perth: "Australia/Perth",
  Dubai: "Asia/Dubai",
  "Abu Dhabi": "Asia/Dubai",
  Doha: "Asia/Qatar",
  Riyadh: "Asia/Riyadh",
  Delhi: "Asia/Kolkata",
  Bengaluru: "Asia/Kolkata",
  Mumbai: "Asia/Kolkata",
  Hanoi: "Asia/Ho_Chi_Minh",
};
export const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
// January anchors only. A is the evening of Jan 4 in Eastern time.
const first = {
  D: Date.UTC(2027, 0, 4, 11, 30),
  A: Date.UTC(2027, 0, 5, 1, 30),
  B: Date.UTC(2027, 0, 4, 7),
  E: Date.UTC(2027, 0, 4, 20),
};
export const slots = Object.keys(first) as (keyof typeof first)[];
export type Slot = keyof typeof first;
export const cycleEnd = first.A + 25 * 86400000 + 3600000;
export function lessons(id: Slot, plan: Plan, timeZone: string) {
  const fmt = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-GB", { timeZone, ...options });
  const weekday = fmt({ weekday: "short" }),
    date = fmt({ day: "numeric", month: "short" }),
    clock = fmt({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  return Array.from({ length: 16 }, (_, i) => {
    const at = first[id] + (7 * Math.floor(i / 4) + [0, 1, 3, 4][i % 4]) * 86400000;
    return {
      i,
      at,
      day: weekday.format(at),
      date: date.format(at),
      time: clock.format(at),
      end: clock.format(at + 3600000),
    };
  }).filter((x) => plan.classes !== 8 || x.i % 2 === 0);
}
export function calendar(id: Slot, plan: Plan, zone: string) {
  const list = lessons(id, plan, zone);
  return {
    list,
    time: list[0].time,
    days: list
      .slice(0, list.length / 4)
      .map((l) => l.day)
      .join(" "),
  };
}
export function recommended(city: string): Slot[] {
  const zone = cities[city] || "";
  if (zone.startsWith("Europe")) return ["B", "E"];
  if (zone === "Australia/Perth") return ["A", "D"];
  if (zone.startsWith("Australia")) return ["E", "B"];
  if (zone.startsWith("America")) return ["D", "A"];
  return [];
}
export type GroupChoice = {
  group_cycle: "2027-01" | "future";
  group_city: string;
  group_zone: string;
  group_slot: Slot | "custom";
  group_plan: Plan["id"];
  group_time: string;
  group_days: string;
};
export function groupSummary(p: GroupChoice) {
  return [
    p.group_city,
    p.group_time,
    p.group_days,
    p.group_slot === "custom" ? "Requested" : "Jan 2027 " + p.group_slot,
    p.group_plan,
    p.group_zone,
  ].join(" · ");
}
export function validChoice(data: Record<string, unknown>) {
  const p = data as GroupChoice;
  const plan = ONLINE_PLANS.find((x) => x.id === p.group_plan);
  if (
    !plan ||
    typeof p.group_slot !== "string" ||
    typeof p.group_city !== "string" ||
    typeof p.group_zone !== "string" ||
    typeof p.group_days !== "string" ||
    typeof p.group_time !== "string"
  )
    return false;
  if (Object.hasOwn(cities, p.group_city)) {
    if (cities[p.group_city] !== p.group_zone) return false;
  } else {
    if (
      !/^[\p{L}][\p{L} .’'-]{0,29}$/u.test(p.group_city) ||
      !/^([A-Za-z_+-]+\/){1,2}[A-Za-z0-9_+-]+$|^UTC$/.test(p.group_zone)
    )
      return false;
    try {
      new Intl.DateTimeFormat("en", { timeZone: p.group_zone });
    } catch {
      return false;
    }
  }
  if (groupSummary(p).length > 120) return false;
  if (p.group_slot === "custom") {
    if (p.group_cycle !== "future") return false;
    const parts = p.group_days.split(" ");
    return (
      /^([01]\d|2[0-3]):[0-5]\d$/.test(p.group_time) &&
      parts.every((d) => days.includes(d)) &&
      new Set(parts).size === parts.length
    );
  }
  if (p.group_cycle !== "2027-01" || !slots.includes(p.group_slot)) return false;
  const fixed = calendar(p.group_slot, plan, p.group_zone);
  return fixed.days === p.group_days && fixed.time === p.group_time;
}
