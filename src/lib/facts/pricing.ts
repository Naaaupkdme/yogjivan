// Group enrolments use class counts. Calendar validity and teaching weeks are distinct.
export const ONLINE_PLANS = [
  { id: "essential8", label: "Bronze", classes: 8, weeks: 4, months: 0, priceUSD: 19 },
  { id: "complete16", label: "Silver", classes: 16, weeks: 4, months: 0, priceUSD: 29 },
  { id: "complete48", label: "Gold", classes: 48, weeks: 12, months: 0, priceUSD: 80 },
  { id: "complete96", label: "Platinum", classes: 96, weeks: 24, months: 6, priceUSD: 150 },
] as const;

export type Plan = (typeof ONLINE_PLANS)[number];
export const ENTRY_PRICE_USD = ONLINE_PLANS[0].priceUSD;
export const CURRENCY = "USD";

export function formatUSD(n: number) {
  return Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2)}`;
}

export function groupDuration(plan: Plan) {
  return plan.months ? `${plan.months} months` : `${plan.weeks} weeks`;
}

export function groupDescription(plan: Plan) {
  return `${plan.classes} classes in ${groupDuration(plan)}`;
}

export const PRICING_SUMMARY = "Live online group packages per person: " +
  ONLINE_PLANS.map(p => `${groupDescription(p)} for US$${p.priceUSD}`).join(", ") + ".";

/** Studio pricing is not published publicly. */
export const STUDIO_PRICING_NOTE =
  "Studio membership rates are shared directly — message us on WhatsApp or Zalo for current pricing.";

/**
 * Private 1-on-1 online pricing.
 * Standalone rate is retained for historical data, not public display. Package totals depend on the pricing
 * phase (owner-confirmed 2026-12-01): the December 2026 launch offer runs until
 * DECEMBER_OFFER_END_UTC_MS, then only the 12-session offer continues through January.
 * `packages` below = regular (post-offer) totals; anything rendering package
 * totals must go through privatePackagesFor(phase).
 */
export const PRIVATE_PRICING = {
  sessionMinutes: 60,
  singleUSD: 25,
  packages: [
    { sessions: 12, totalUSD: 149 },
    { sessions: 20, totalUSD: 239 },
    { sessions: 24, totalUSD: 279 },
  ],
} as const;

/* ---------------- December 2026 launch offer (time-aware) ---------------- */

/** Offer shows until 2027-01-01 00:00 UTC (= 31 Dec 2026 11:59 pm GMT). */
export const DECEMBER_OFFER_END_UTC_MS = Date.UTC(2027, 0, 1, 0, 0, 0);
export const DECEMBER_OFFER_DEADLINE_LABEL = "31 December 2026, 11:59 pm UK time (GMT)";
export const DECEMBER_OFFER_DEADLINE_LABEL_VI = "23:59 ngày 31/12/2026, giờ Anh (GMT)";
export const PRIVATE_OFFER_NAME = "12-session private yoga offer";
export const PRIVATE_OFFER_END = Date.UTC(2027, 1, 1);
export const PRIVATE_DEADLINE = "31 January 2027, 11:59 pm UK time (GMT)";
export const PRIVATE_DEADLINE_VI = "23:59 ngày 31/01/2027, giờ Anh (GMT)";
export const SHARED_OFFER_NAME = "Couples and family offer";
export const SHARED_OFFER_END = Date.UTC(2027, 1, 1);
export const SHARED_DEADLINE = "31 January 2027, 11:59 pm UK time (GMT)";
export const SHARED_DEADLINE_VI = "23:59 ngày 31/01/2027, giờ Anh (GMT)";
export type SharedPhase = "offer" | "regular";

export function sharedPhaseAt(ms: number): SharedPhase {
  return Number.isFinite(ms) && ms < SHARED_OFFER_END ? "offer" : "regular";
}

export type PricingPhase = "december2026" | "regular";

export function pricingPhaseAt(asOfMs: number): PricingPhase {
  return Number.isFinite(asOfMs) && asOfMs < DECEMBER_OFFER_END_UTC_MS ? "december2026" : "regular";
}

/**
 * Server as-of time decides the first render; a later client clock can only
 * move the page forward to regular prices (never back to the offer), so cached
 * or long-lived HTML cannot keep showing an expired offer.
 */
export function resolvePricingPhase(serverAsOfMs: number, clientNowMs?: number): PricingPhase {
  if (pricingPhaseAt(serverAsOfMs) === "regular") return "regular";
  if (clientNowMs !== undefined && pricingPhaseAt(clientNowMs) === "regular") return "regular";
  return "december2026";
}

export const PRIVATE_DECEMBER_PACKAGES = [
  { sessions: 12, totalUSD: 99 },
  { sessions: 20, totalUSD: 159 },
  { sessions: 24, totalUSD: 185 },
] as const;

export type PackagePrice = { readonly sessions: number; readonly totalUSD: number };

export type PrivatePhase = PricingPhase | "january2027";

export function privatePhaseAt(ms: number): PrivatePhase {
  if (pricingPhaseAt(ms) === "december2026") return "december2026";
  return Number.isFinite(ms) && ms < PRIVATE_OFFER_END ? "january2027" : "regular";
}

export function privatePackagesFor(phase: PrivatePhase): readonly PackagePrice[] {
  if (phase === "january2027") return [PRIVATE_DECEMBER_PACKAGES[0], ...PRIVATE_PRICING.packages.slice(1)];
  return phase === "december2026" ? PRIVATE_DECEMBER_PACKAGES : PRIVATE_PRICING.packages;
}

/** Public price answer shared by the English and Vietnamese plan sections. */
export function privatePriceAnswer(phase: PrivatePhase, lang: "EN" | "VI" = "EN"): string {
  const packages = privatePackagesFor(phase);
  if (lang === "VI") {
    const totals = packages.map(({ sessions, totalUSD }) => `${sessions} buổi giá ${totalUSD} USD`).join(", ");
    const expiry = phase !== "regular"
      ? ` Gói 12 buổi ưu đãi đến ${PRIVATE_DEADLINE_VI}.` +
        (phase === "december2026" ? ` Ưu đãi 20 và 24 buổi đến ${DECEMBER_OFFER_DEADLINE_LABEL_VI}.` : "")
      : "";
    return `Giá trọn gói yoga 1 kèm 1 online tại Yog Jivan: ${totals}. Mỗi buổi kéo dài ${PRIVATE_PRICING.sessionMinutes} phút.${expiry}`;
  }

  const totals = packages.map(({ sessions, totalUSD }) => `US${formatUSD(totalUSD)} for ${sessions} sessions`).join(", ");
  const expiry = phase !== "regular"
    ? ` The 12-session offer runs until ${PRIVATE_DEADLINE}.` +
      (phase === "december2026" ? ` The 20- and 24-session offers end on ${DECEMBER_OFFER_DEADLINE_LABEL}.` : "")
    : "";
  return `Yog Jivan private online yoga packages cost ${totals}. Each one-to-one session lasts ${PRIVATE_PRICING.sessionMinutes} minutes.${expiry}`;
}

/** Rounded per-session price, always 2 decimals (e.g. "8.25"). */
export function perSessionUSD(totalUSD: number, sessions: number): string {
  return (Math.round((totalUSD / sessions) * 100) / 100).toFixed(2);
}

export const PRIVATE_ONLINE_SINGLE_SUMMARY =
  `Private online yoga sessions last ${PRIVATE_PRICING.sessionMinutes} minutes. Current package totals are listed on the private online yoga page.`;

/** Timeless summary: package totals are time-aware and live on the private page only. */
export const PRIVATE_ONLINE_PRICING_SUMMARY =
  `Private 1-on-1 online yoga sessions last ${PRIVATE_PRICING.sessionMinutes} minutes. Current totals for 12-, 20- and 24-session packages are shown on the private online yoga page. Custom plans remain available by enquiry.`;

export const PRIVATE_ONLINE_PRICING_SUMMARY_VI =
  `Mỗi buổi yoga 1 kèm 1 online kéo dài ${PRIVATE_PRICING.sessionMinutes} phút. Giá hiện tại của các gói 12, 20 và 24 buổi được hiển thị trên trang yoga 1 kèm 1 online. Gói theo nhu cầu vẫn được báo giá khi bạn gửi yêu cầu.`;
