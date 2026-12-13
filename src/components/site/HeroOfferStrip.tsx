import {
  DECEMBER_OFFER_DEADLINE_LABEL,
  DECEMBER_OFFER_DEADLINE_LABEL_VI,
  PRIVATE_OFFER_NAME,
  PRIVATE_DEADLINE,
  PRIVATE_DEADLINE_VI,
  SHARED_OFFER_NAME,
  formatUSD,
  perSessionUSD,
  privatePackagesFor,
} from "@/lib/facts/pricing";
import { sharedPackagesFor, type SharedKind } from "@/lib/facts/shared-offers";
import { usePrivatePhase, usePricingPhase } from "@/lib/pricing/phase";

type Row = { label: string; total: string; per: string };

/**
 * Hero price strip (HTML, SSR-safe). All numbers come from the pricing facts for
 * the current phase; December wording disappears after the offer ends.
 */
export function HeroOfferStrip({ variant, lang = "EN" }: { variant: "private" | "couples" | "family"; lang?: "EN" | "VI" }) {
  const phase = usePricingPhase();
  const solo = usePrivatePhase();
  const active = variant === "private" ? solo !== "regular" : phase === "december2026";
  const vi = lang === "VI";

  const shared = (kind: SharedKind) => sharedPackagesFor(kind, phase).find((r) => r.sessions === 12)!;
  let rows: Row[];
  if (variant === "private") {
    const p = privatePackagesFor(solo).find((x) => x.sessions === 12)!;
    const per = perSessionUSD(p.totalUSD, 12);
    rows = [
      vi
        ? { label: "12 buổi 1 kèm 1 · 60 phút/buổi", total: `${p.totalUSD} USD tổng`, per: `${per.replace(".", ",")} USD/buổi` }
        : { label: "12 private sessions · 60 min each", total: `US${formatUSD(p.totalUSD)} total`, per: `US$${per} per session` },
    ];
  } else if (variant === "couples") {
    const r = shared("couples");
    rows = [{ label: "12 sessions for two adults", total: `US${formatUSD(r.totalUSD)} total for two`, per: `US$${r.perSessionUSD} per session for both` }];
  } else {
    const r3 = shared("family3");
    const r4 = shared("family4");
    rows = [
      { label: "Family of 3 · 12 sessions", total: `US${formatUSD(r3.totalUSD)} total for 3`, per: `US$${r3.perSessionUSD} per session` },
      { label: "Family of 4 · 12 sessions", total: `US${formatUSD(r4.totalUSD)} total for 4`, per: `US$${r4.perSessionUSD} per session` },
    ];
  }

  const heading = active
    ? variant === "private" ? (vi ? "Ưu đãi yoga riêng 12 buổi" : PRIVATE_OFFER_NAME) : SHARED_OFFER_NAME
    : vi ? "Gói tập riêng" : "Package price";

  return (
    <div data-hero-offer className="w-full max-w-xl rounded-2xl border border-[color:var(--offer-gold)]/45 bg-[color:var(--offer-surface)] p-4 text-[color:var(--offer-fg)] sm:p-5">
      <p className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[color:var(--offer-gold)]">{heading}</p>
      <ul className="mt-2 space-y-2">
        {rows.map((r) => (
          <li key={r.label} className="min-w-0">
            <span className="block text-sm text-[color:var(--offer-muted)]">{r.label}</span>
            <span className="block font-display text-2xl leading-tight text-[color:var(--offer-fg)] sm:text-[1.7rem]">{r.total}</span>
            <span className="block text-sm text-[color:var(--offer-muted)]">{r.per}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-[color:var(--offer-fg)]">
        {variant === "private" ? (vi ? "Cùng giáo viên đã ghép; điều chỉnh lịch được trao đổi với bạn." : "Same matched teacher; rescheduling is agreed with you.") : (vi ? "Thường học cùng một giáo viên được ghép phù hợp." : "Usually the same matched teacher.")}
        {active && (vi ? " Áp dụng cho tất cả học viên, cả mới và hiện tại." : " Open to all members, new and existing.")}
      </p>
      {active && (
        <p className="mt-1 text-xs text-[color:var(--offer-muted)]">
          {vi
            ? `Đến ${variant === "private" ? PRIVATE_DEADLINE_VI : DECEMBER_OFFER_DEADLINE_LABEL_VI} · chi tiết ở phần gói tập.`
            : `Until ${variant === "private" ? PRIVATE_DEADLINE : DECEMBER_OFFER_DEADLINE_LABEL} · full details with the plans below.`}
        </p>
      )}
    </div>
  );
}
