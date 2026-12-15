import { ANALYTICS_URL_PARAMS, MARKETING_URL_PARAMS } from "./consent-attribution";
import { calendar, cities, slots, type GroupChoice, type Slot } from "./facts/group-schedule";
import { ONLINE_PLANS, type Plan } from "./facts/pricing";

export type ScheduleSelection = { city: string; slot: GroupChoice["group_slot"]; plan: Plan };

// The January guide and city search must agree on office-friendly start times.
export function workRank(t: string) {
  if (t >= "06:00" && t <= "08:00") return 0;
  if (t >= "17:00" && t <= "20:30") return 1;
  return 2;
}

const byZone = new Map<string, { id: Slot; time: string }[]>();
export function workingSlots(city: string) {
  if (!Object.hasOwn(cities, city)) return [];
  const zone = cities[city];
  const saved = byZone.get(zone);
  if (saved) return saved;
  const times = slots
    .map((id) => ({ id, time: calendar(id, ONLINE_PLANS[1], zone).time }))
    .filter(({ time }) => workRank(time) < 2)
    .sort((a, b) => a.time.localeCompare(b.time));
  byZone.set(zone, times);
  return times;
}

export function defaultSlot(city: string, open: Slot[]) {
  return workingSlots(city).find(({ id }) => open.includes(id))?.id ?? "custom";
}

export function readSelection(search: string, localZone: string, open: Slot[]): ScheduleSelection {
  const params = new URLSearchParams(search);
  const key = params.get("city");
  const city =
    key === "other"
      ? ""
      : key && Object.hasOwn(cities, key)
        ? key
        : (Object.keys(cities).find((c) => cities[c] === localZone) ?? "Toronto");
  const batch = params.get("batch");
  const requested = slots.find((id) => id === (batch === "E" ? "D" : batch));
  // Never silently switch an expired deep link to another class.
  const slot =
    requested && open.includes(requested)
      ? requested
      : requested || batch === "custom"
        ? "custom"
        : defaultSlot(city, open);
  const plan = ONLINE_PLANS.find((p) => p.id === params.get("plan")) ?? ONLINE_PLANS[1];
  return { city, slot, plan };
}

// Only public schedule choices and existing campaign tags may enter the URL.
// Free text, preferred days/times and contact details stay local to the form.
export function scheduleHref(
  { city, slot, plan }: ScheduleSelection,
  search = "",
  hash = "#schedule",
) {
  const params = new URLSearchParams({
    city: Object.hasOwn(cities, city) ? city : "other",
    batch: slot,
    plan: plan.id,
  });
  const current = new URLSearchParams(search);
  for (const key of [...ANALYTICS_URL_PARAMS, ...MARKETING_URL_PARAMS]) {
    const value = current.get(key);
    if (value) params.set(key, value);
  }
  return "/online-yoga-classes?" + params.toString() + hash;
}
