// SOURCE OF TRUTH — Online membership pricing.
// USD. Premium small-group pricing confirmed by the owner 2026-09-26:
// $36 / $99 / $180 / $300. The older 19.99 / 54.99 / 99.99 / 179.99 ladder is
// retired — never reintroduce it, and there is no "$49/month" plan.
// Studio (VND) rates are deliberately NOT published.

export type Plan = {
  id: string;
  label: string;
  months: number;
  priceUSD: number;
  badge?: string;
};

export const ONLINE_PLANS: Plan[] = [
  { id: "m1", label: "1 Month", months: 1, priceUSD: 36 },
  { id: "m3", label: "3 Months", months: 3, priceUSD: 99, badge: "Most Popular" },
  { id: "m6", label: "6 Months", months: 6, priceUSD: 180 },
  { id: "m12", label: "12 Months", months: 12, priceUSD: 300, badge: "Best Value" },
];

export const ENTRY_PRICE_USD = 36;
export const CURRENCY = "USD";

/** Clean round figures display without trailing ".00". */
export function formatUSD(n: number) {
  return Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2)}`;
}

export function perMonth(plan: Plan) {
  return plan.priceUSD / plan.months;
}

/** Single sentence usable anywhere a pricing summary is needed. */
export const PRICING_SUMMARY =
  "Live online memberships are $36 for 1 month, $99 for 3 months, $180 for 6 months and $300 for 12 months.";

/** Studio pricing is not published publicly. */
export const STUDIO_PRICING_NOTE =
  "Studio membership rates are shared directly — message us on WhatsApp or Zalo for current pricing.";

/**
 * Private 1-on-1 online pricing.
 * Standalone rate is retained for historical data, not public display. Package totals depend on the pricing
 * phase (owner-confirmed 2026-12-01): the December 2026 launch offer runs until
 * DECEMBER_OFFER_END_UTC_MS, then the regular package totals apply.
 * `packages` below = regular (post-December) totals; anything rendering package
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
export const PRIVATE_OFFER_NAME = "December Private Yoga Launch Offer";
export const SHARED_OFFER_NAME = "December Launch Offer";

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

export function privatePackagesFor(phase: PricingPhase): readonly PackagePrice[] {
  return phase === "december2026" ? PRIVATE_DECEMBER_PACKAGES : PRIVATE_PRICING.packages;
}

/** Public price answer shared by the English and Vietnamese plan sections. */
export function privatePriceAnswer(phase: PricingPhase, lang: "EN" | "VI" = "EN"): string {
  const packages = privatePackagesFor(phase);
  if (lang === "VI") {
    const totals = packages.map(({ sessions, totalUSD }) => `${sessions} buổi giá ${totalUSD} USD`).join(", ");
    const expiry = phase === "december2026"
      ? ` Ưu đãi áp dụng đến ${DECEMBER_OFFER_DEADLINE_LABEL_VI}.`
      : "";
    return `Giá trọn gói yoga 1 kèm 1 online tại Yog Jivan: ${totals}. Mỗi buổi kéo dài ${PRIVATE_PRICING.sessionMinutes} phút.${expiry}`;
  }

  const totals = packages.map(({ sessions, totalUSD }) => `US${formatUSD(totalUSD)} for ${sessions} sessions`).join(", ");
  const expiry = phase === "december2026"
    ? ` These offer prices are available until ${DECEMBER_OFFER_DEADLINE_LABEL}.`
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
