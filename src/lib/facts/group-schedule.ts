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
  Dallas: "America/Chicago",
  Houston: "America/Chicago",
  "San Francisco": "America/Los_Angeles",
  Pune: "Asia/Kolkata",
  Hyderabad: "Asia/Kolkata",
  Chennai: "Asia/Kolkata",
  Kolkata: "Asia/Kolkata",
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
  Seattle: "America/Los_Angeles",
  Portland: "America/Los_Angeles",
  "San Diego": "America/Los_Angeles",
  Austin: "America/Chicago",
  Atlanta: "America/New_York",
  Miami: "America/New_York",
  "Washington DC": "America/New_York",
  Halifax: "America/Halifax",
  Mississauga: "America/Toronto",
  Ahmedabad: "Asia/Kolkata",
  Gurugram: "Asia/Kolkata",
  Noida: "Asia/Kolkata",
  Jaipur: "Asia/Kolkata",
  Adelaide: "Australia/Adelaide",
  Canberra: "Australia/Sydney",
  "Gold Coast": "Australia/Brisbane",
  Edinburgh: "Europe/London",
  Bristol: "Europe/London",
  Singapore: "Asia/Singapore",
  Hanoi: "Asia/Ho_Chi_Minh",
  "Ho Chi Minh City": "Asia/Ho_Chi_Minh",
  "Da Nang": "Asia/Ho_Chi_Minh",
  "Hai Phong": "Asia/Ho_Chi_Minh",
  "Hai Duong": "Asia/Ho_Chi_Minh",
};
export const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const countries: Record<string, string> = {
  "America/Toronto": "Canada",
  "America/Edmonton": "Canada",
  "America/Winnipeg": "Canada",
  "America/Vancouver": "Canada",
  "America/New_York": "United States",
  "America/Denver": "United States",
  "America/Chicago": "United States",
  "America/Los_Angeles": "United States",
  "Europe/London": "United Kingdom",
  "Australia/Sydney": "Australia",
  "Australia/Melbourne": "Australia",
  "Australia/Brisbane": "Australia",
  "Australia/Perth": "Australia",
  "Asia/Dubai": "United Arab Emirates",
  "Asia/Qatar": "Qatar",
  "Asia/Riyadh": "Saudi Arabia",
  "Asia/Kolkata": "India",
  "Asia/Ho_Chi_Minh": "Vietnam",
  "Asia/Singapore": "Singapore",
  "Australia/Adelaide": "Australia",
  "America/Halifax": "Canada",
};
// One UTC instant per room. Local dates may fall on the next day.
// Offsets keep Monday, Tuesday, Thursday and Friday in the anchor city.
// The two-day pack always takes the first and third meetings of a teaching week.
const mon = [0, 1, 3, 4],
  thu = [0, 1, 4, 5],
  fri = [0, 3, 4, 6];
const starts = {
  A: { at: Date.UTC(2027, 0, 5, 0), days: mon },
  B: { at: Date.UTC(2027, 0, 7, 7), days: thu },
  C: { at: Date.UTC(2027, 0, 11, 11, 30), days: mon },
  D: { at: Date.UTC(2027, 0, 15, 19, 30), days: fri },
};
export type Slot = keyof typeof starts;
export const slots = Object.keys(starts) as Slot[];
const dayMs = 86400000;
export function slotEnd(id: Slot) {
  return starts[id].at + (21 + starts[id].days[3]) * dayMs + 3600000;
}
export const cycleEnd = Math.max(...slots.map(slotEnd));
// Jan–Feb 2027 timetable. Older Intl databases differ across clients and servers.
// Keep the original IANA zone on the request. These display offsets apply only to this cohort.
const jan27:Record<string,string> = {
  "America/Winnipeg":"Etc/GMT+5",
  "America/Edmonton":"Etc/GMT+6",
  "America/Vancouver":"Etc/GMT+7",
};
export function lessons(id: Slot, plan: Plan, timeZone: string) {
  const fmt = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-GB", { timeZone: jan27[timeZone] ?? timeZone, ...options });
  const weekday = fmt({ weekday: "short" }),
    date = fmt({ day: "numeric", month: "short" }),
    clock = fmt({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  return Array.from({ length: 16 }, (_, i) => {
    const at = starts[id].at + (7 * Math.floor(i / 4) + starts[id].days[i % 4]) * dayMs;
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
  if (zone.startsWith("Europe")) return ["B", "D"];
  if (zone === "Australia/Perth") return ["A", "C"];
  if (zone.startsWith("Australia")) return ["D", "B"];
  if (zone.startsWith("America")) return ["A", "C"];
  if (zone === "Asia/Kolkata" || zone === "Asia/Ho_Chi_Minh") return ["A", "C"];
  if (zone.startsWith("Asia/")) return ["B", "C"];
  return [];
}
export const tracks = ["General", "Hip mobility", "Backbends", "Advanced flow"] as const;
export type GroupChoice = {
  group_interest?: (typeof tracks)[number];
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
    (p.group_interest !== undefined && !tracks.includes(p.group_interest)) ||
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
