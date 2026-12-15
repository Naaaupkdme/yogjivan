import { describe, expect, it } from "vitest";
import {
  calendar,
  cities,
  cycleEnd,
  groupSummary,
  lessons,
  slots,
  type GroupChoice,
} from "./group-schedule";
import {
  ONLINE_PLANS,
  privatePhaseAt,
  privatePackagesFor,
  PRIVATE_OFFER_END,
  privatePriceAnswer,
  pricingPhaseAt,
} from "./pricing";
import { finalLeadSchema } from "../leads/intake";
import { BLOG_POSTS } from "../blog-posts";
describe("January 2027 workday classes", () => {
  it("keeps exactly 64 distinct one-hour starts in four rooms", () => {
    const list = slots.flatMap((id) => lessons(id, ONLINE_PLANS[1], "Asia/Ho_Chi_Minh"));
    expect(new Set(list.map((x) => x.at)).size).toBe(64);
    expect(Math.max(...list.map((l) => l.at)) + 3600000).toBe(cycleEnd);
    expect(lessons("A", ONLINE_PLANS[1], "Asia/Ho_Chi_Minh").every((l) => l.time === "07:00")).toBe(
      true,
    );
  });
  it("has four per-person packages and no month/week substitutions", () => {
    expect(ONLINE_PLANS.map((p) => p.label)).toEqual(["Bronze", "Silver", "Gold", "Platinum"]);
    expect(ONLINE_PLANS.map((p) => [p.classes, p.priceUSD])).toEqual([
      [8, 19],
      [16, 29],
      [48, 80],
      [96, 150],
    ]);
  });
  it.each([
    ["Toronto", "C", "06:30", "Mon", "11 Jan", "5 Feb"],
    ["Montréal", "A", "19:00", "Mon", "4 Jan", "29 Jan"],
    ["New York", "A", "19:00", "Mon", "4 Jan", "29 Jan"],
    ["London", "B", "07:00", "Thu", "7 Jan", "2 Feb"],
    ["London", "D", "19:30", "Fri", "15 Jan", "11 Feb"],
    ["Sydney", "D", "06:30", "Sat", "16 Jan", "12 Feb"],
    ["Melbourne", "D", "06:30", "Sat", "16 Jan", "12 Feb"],
    ["Melbourne", "B", "18:00", "Thu", "7 Jan", "2 Feb"],
    ["Brisbane", "D", "05:30", "Sat", "16 Jan", "12 Feb"],
    ["Perth", "A", "08:00", "Tue", "5 Jan", "30 Jan"],
    ["Mumbai", "A", "05:30", "Tue", "5 Jan", "30 Jan"],
    ["Hanoi", "D", "02:30", "Sat", "16 Jan", "12 Feb"],
  ] as const)("shows local dates for %s %s", (city, slot, time, day, date, last) => {
    const full = calendar(slot, ONLINE_PLANS[1], cities[city]);
    const short = calendar(slot, ONLINE_PLANS[0], cities[city]);
    expect(full.list[0]).toMatchObject({ time, day, date });
    expect(full.list[15].date).toBe(last);
    expect(short.list.map((l) => l.i)).toEqual([0, 2, 4, 6, 8, 10, 12, 14]);
  });
  const selected: GroupChoice = {
    group_cycle: "2027-01",
    group_city: "Toronto",
    group_zone: cities.Toronto,
    group_slot: "A",
    group_plan: "essential8",
    group_days: "Mon Thu",
    group_time: "19:00",
  };
  const payload = (p: GroupChoice) => ({
    name: "Test",
    whatsapp: "+12025550100",
    source: "website",
    preferred_time: groupSummary(p),
    meta: { ...p, timezone: p.group_zone, funnel: "online_group_inline" },
  });
  it("accepts a fixed request or an independent schedule suggestion", () => {
    expect(finalLeadSchema.safeParse(payload(selected)).success).toBe(true);
    expect(
      finalLeadSchema.safeParse(
        payload({
          ...selected,
          group_slot: "custom",
          group_cycle: "future",
          group_days: "Wed Sat",
          group_time: "18:05",
        }),
      ).success,
    ).toBe(true);
  });
  it("round trips optional interests and all preset cities across every batch and plan", () => {
    expect(slots).toEqual(["A", "B", "C", "D"]);
    for (const [group_city, group_zone] of Object.entries(cities)) {
      for (const group_slot of slots)
        for (const plan of ONLINE_PLANS) {
          const { time, days } = calendar(group_slot, plan, group_zone);
          const selection: GroupChoice = {
            ...selected,
            group_plan: plan.id,
            group_city,
            group_zone,
            group_slot,
            group_time: time,
            group_days: days,
            group_interest: "Hip mobility",
          };
          expect(finalLeadSchema.safeParse(payload(selection)).success).toBe(true);
        }
    }
  });
  it("rejects inconsistent time, plan, zone, city, day and cycle", () => {
    const base = payload(selected);
    for (const patch of [
      { group_slot: "E" },
      { group_interest: "other" },
      { group_slot: "C" },
      { group_plan: "retired" },
      { group_plan: "complete192" },
      { group_city: "Sydney" },
      { group_zone: "fake" },
      { group_time: "25:00" },
      { group_days: "Fri" },
      { group_cycle: "future" },
    ]) {
      const meta = { ...base.meta, ...patch } as GroupChoice;
      expect(
        finalLeadSchema.safeParse({ ...base, meta, preferred_time: groupSummary(meta) }).success,
      ).toBe(false);
    }
    expect(finalLeadSchema.safeParse({ ...base, preferred_time: "other" }).success).toBe(false);
  });
  it("expires shared plans separately and the solo offer at February UK midnight", () => {
    const boundary = Date.UTC(2027, 0, 1);
    expect(PRIVATE_OFFER_END).toBe(Date.UTC(2027, 1, 1));
    expect(pricingPhaseAt(boundary)).toBe("regular");
    for (const ms of [boundary, PRIVATE_OFFER_END - 1]) {
      const phase = privatePhaseAt(ms);
      expect(privatePackagesFor(phase).map((x) => x.totalUSD)).toEqual([99, 239, 279]);
      expect(privatePriceAnswer(phase, "VI")).toContain("31/01/2027");
      expect(privatePriceAnswer(phase)).toContain("31 January 2027");
    }
    expect(privatePackagesFor(privatePhaseAt(PRIVATE_OFFER_END))[0].totalUSD).toBe(149);
  });
  it("includes the three distinct workday guides with resolvable related posts", () => {
    for (const slug of [
      "live-online-yoga-canadian-winter",
      "virtual-chair-yoga-for-remote-teams",
      "online-yoga-before-or-after-work",
    ]) {
      const guides = BLOG_POSTS.filter((x) => x.slug === slug);
      expect(guides).toHaveLength(1);
      for (const r of guides[0].related.filter((x) => x.to.startsWith("/blog/")))
        expect(BLOG_POSTS.some((x) => "/blog/" + x.slug === r.to)).toBe(true);
    }
  });
});
