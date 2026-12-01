import {
  DECEMBER_OFFER_DEADLINE_LABEL,
  DECEMBER_OFFER_DEADLINE_LABEL_VI,
  PRIVATE_OFFER_NAME,
  SHARED_OFFER_NAME,
} from "@/lib/facts/pricing";
import { usePricingPhase } from "@/lib/pricing/phase";

/** Factual offer notice (no countdown, no strike-through, no CTA of its own). Hidden after the offer ends. */
export function DecemberOfferNote({ variant, lang = "EN" }: { variant: "private" | "shared"; lang?: "EN" | "VI" }) {
  const phase = usePricingPhase();
  if (phase !== "december2026") return null;
  const vi = lang === "VI";
  const name = variant === "private" ? PRIVATE_OFFER_NAME : SHARED_OFFER_NAME;
  const body = vi
    ? variant === "private"
      ? `Giá gói bên dưới là tổng số tiền bằng USD, mỗi buổi 60 phút, thường học cùng một giáo viên được ghép phù hợp. Áp dụng đến ${DECEMBER_OFFER_DEADLINE_LABEL_VI}. Buổi lẻ vẫn là 25 USD.`
      : `Giá gói là tổng số tiền bằng USD cho tất cả người tham gia. Áp dụng đến ${DECEMBER_OFFER_DEADLINE_LABEL_VI}.`
    : variant === "private"
      ? `Package prices below are USD totals for 60-minute sessions, usually with the same matched teacher. Available until ${DECEMBER_OFFER_DEADLINE_LABEL}. The standalone session stays US$25.`
      : `Package prices below are USD totals covering all participants, usually with the same matched teacher. Available until ${DECEMBER_OFFER_DEADLINE_LABEL}.`;
  return (
    <div data-december-offer className="mt-6 rounded-2xl border border-[color:var(--gold)]/40 bg-[color:var(--gold)]/10 p-4 md:p-5">
      <p className="text-sm font-semibold text-[color:var(--gold)]">{name}</p>
      <p data-offer-eligibility className="mt-1 text-sm font-medium text-foreground">
        {vi ? "Áp dụng cho tất cả học viên, cả mới và hiện tại." : "Open to all members, new and existing."}
      </p>
      <p className="mt-1 text-sm leading-relaxed text-foreground/85">{body}</p>
    </div>
  );
}
