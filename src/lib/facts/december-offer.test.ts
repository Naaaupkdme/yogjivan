import { sharedPhaseAt } from "./pricing";
import { describe, expect, it } from "vitest";
import {
  DECEMBER_OFFER_DEADLINE_LABEL,
  DECEMBER_OFFER_END_UTC_MS,
  PRIVATE_PRICING,
  perSessionUSD,
  pricingPhaseAt, privatePhaseAt, PRIVATE_OFFER_END,
  privatePackagesFor,
  privatePriceAnswer,
  resolvePricingPhase,
} from "./pricing";
import { SHARED_PRICING_TABLE, sharedPackagesFor, sharedPlansFor, COUPLES_PLANS, getSharedPlanSummary } from "./shared-offers";

const LAST_MS = Date.UTC(2026, 11, 31, 23, 59, 59, 999);
const END = Date.UTC(2027, 0, 1, 0, 0, 0);
const totals = (rows: readonly { totalUSD: number }[]) => rows.map((r) => r.totalUSD);

describe("December 2026 offer boundary", () => {
  it("ends exactly at 2027-01-01 00:00 UTC", () => {
    expect(DECEMBER_OFFER_END_UTC_MS).toBe(END);
    expect(pricingPhaseAt(LAST_MS)).toBe("december2026");
    expect(pricingPhaseAt(END)).toBe("regular");
    expect(pricingPhaseAt(Date.UTC(2026, 11, 1))).toBe("december2026");
  });
  it("shows the UK-time deadline label", () => {
    expect(DECEMBER_OFFER_DEADLINE_LABEL).toBe("31 December 2026, 11:59 pm UK time (GMT)");
  });
  it("a later client clock can end the offer but never revive it", () => {
    expect(resolvePricingPhase(LAST_MS)).toBe("december2026");
    expect(resolvePricingPhase(LAST_MS, END)).toBe("regular"); // cached HTML after deadline
    expect(resolvePricingPhase(END, LAST_MS)).toBe("regular"); // slow client clock
    expect(resolvePricingPhase(Number.NaN)).toBe("regular");
  });
});

describe("solo private packages", () => {
  it("December 12/20/24 = $99/$159/$185", () => {
    expect(privatePackagesFor("december2026").map((p) => [p.sessions, p.totalUSD])).toEqual([[12, 99], [20, 159], [24, 185]]);
  });
  it("regular from 1 Feb 2027 12/20/24 = $149/$239/$279", () => {
    expect(privatePackagesFor("regular").map((p) => [p.sessions, p.totalUSD])).toEqual([[12, 149], [20, 239], [24, 279]]);
  });
  it("standalone stays US$25 for 60 minutes", () => {
    expect(PRIVATE_PRICING.singleUSD).toBe(25);
    expect(PRIVATE_PRICING.sessionMinutes).toBe(60);
  });
  it("keeps English and Vietnamese public answers aligned across the offer expiry", () => {
    const during = pricingPhaseAt(LAST_MS);
    expect(privatePriceAnswer(during)).toContain("US$99 for 12 sessions, US$159 for 20 sessions, US$185 for 24 sessions");
    expect(privatePriceAnswer(during)).toContain(DECEMBER_OFFER_DEADLINE_LABEL);
    expect(privatePriceAnswer(during, "VI")).toContain("12 buổi giá 99 USD, 20 buổi giá 159 USD, 24 buổi giá 185 USD");
    expect(privatePriceAnswer(during, "VI")).toContain("31/12/2026");

    const after = privatePhaseAt(PRIVATE_OFFER_END);
    expect(privatePriceAnswer(after)).toContain("US$149 for 12 sessions, US$239 for 20 sessions, US$279 for 24 sessions");
    expect(privatePriceAnswer(after, "VI")).toContain("12 buổi giá 149 USD, 20 buổi giá 239 USD, 24 buổi giá 279 USD");
    expect(privatePriceAnswer(after)).not.toMatch(/US\$25\b|31 December|US\$99/);
    expect(privatePriceAnswer(after, "VI")).not.toMatch(/25 USD\b|31\/12\/2026|99 USD/);
  });
  it("rounds per-session price to cents", () => {
    expect(perSessionUSD(185, 24)).toBe("7.71");
    expect(perSessionUSD(99, 12)).toBe("8.25");
  });
});

describe("shared offer (totals cover all participants)", () => {
  it("Couples 6/12/24 = $75/$139/$259", () => {
    expect(totals(sharedPackagesFor("couples", "offer"))).toEqual([75, 139, 259]);
  });
  it("Family of 3 = $95/$179/$339; Family of 4 = $115/$219/$409", () => {
    expect(totals(sharedPackagesFor("family3", "offer"))).toEqual([95, 179, 339]);
    expect(totals(sharedPackagesFor("family4", "offer"))).toEqual([115, 219, 409]);
  });
  it("after December falls back to the unchanged regular prices", () => {
    expect(totals(sharedPackagesFor("couples", "regular"))).toEqual([192, 349, 669]);
    expect(totals(sharedPackagesFor("family3", "regular"))).toEqual([228, 429, 819]);
    expect(totals(sharedPackagesFor("family4", "regular"))).toEqual([276, 519, 999]);
  });
  it("standalone shared sessions unchanged", () => {
    expect([SHARED_PRICING_TABLE.couples.singleUSD, SHARED_PRICING_TABLE.family3.singleUSD, SHARED_PRICING_TABLE.family4.singleUSD]).toEqual([36, 44, 52]);
  });
  it("December cards carry no savings claim and keep plan values", () => {
    const dec = sharedPlansFor(COUPLES_PLANS, "couples", "offer");
    expect(dec.map((c) => c.planValue)).toEqual(COUPLES_PLANS.map((c) => c.planValue));
    expect(dec[1]?.pricing).toBe("US$139 total for 2 adults");
    expect(dec.some((c) => c.comparison || c.discountNote)).toBe(false);
    expect(dec[3]?.pricing).toBe("Quote by enquiry");
  });
  it("form summary matches cards for the phase", () => {
    expect(getSharedPlanSummary("couples", 2, "12-Session Plan", "offer")?.headline).toContain("US$139 total");
    expect(getSharedPlanSummary("couples", 2, "12-Session Plan", "regular")?.headline).toContain("US$349 total");
    expect(getSharedPlanSummary("couples", 2, "Single Session", "offer")?.headline).toContain("US$36 total");
  });
});

describe("December offer eligibility", () => {
  it("states all members, new and existing, in EN and VI", async () => {
    const { readFileSync } = await import("node:fs");
    const src = readFileSync("src/components/site/DecemberOfferNote.tsx", "utf8");
    expect(src).toContain("Open to all members, new and existing.");
    expect(src).toContain("Áp dụng cho tất cả học viên, cả mới và hiện tại.");
    expect(src).not.toMatch(/first[- ]time|new (students|members) only/i);
  });
});

describe("shared packs have their own UK cutoff", () => {
  it("keeps all nine totals through January independently of private 20/24 prices", () => {
    const end = Date.UTC(2027, 1, 1);
    for (const ms of [Date.UTC(2027, 0, 1), end - 1]) {
      const phase = sharedPhaseAt(ms);
      expect(totals(sharedPackagesFor("couples", phase))).toEqual([75, 139, 259]);
      expect(totals(sharedPackagesFor("family3", phase))).toEqual([95, 179, 339]);
      expect(totals(sharedPackagesFor("family4", phase))).toEqual([115, 219, 409]);
      expect(pricingPhaseAt(ms)).toBe("regular");
    }
    expect(sharedPhaseAt(end)).toBe("regular");
    expect(sharedPhaseAt(NaN)).toBe("regular");
    expect(sharedPackagesFor("couples", sharedPhaseAt(end))[1]?.totalUSD).toBe(349);
  });
});
