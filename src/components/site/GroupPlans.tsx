import { ArrowUpRight, Check } from "lucide-react";
import { ONLINE_PLANS, type Plan } from "@/lib/facts/pricing";
import "./group-plans.css";

type Props =
  | { selected: Plan; onSelect: (plan: Plan) => void; vi?: never }
  | { selected?: never; onSelect?: never; vi?: boolean };

export function GroupPlans({ selected, onSelect, vi }: Props) {
  return (
    <div
      className="yj-plans grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
      role="group"
      aria-label={vi ? "Các gói tập nhóm" : "Group membership plans"}
    >
      {ONLINE_PLANS.map((p) => {
        const active = p.id === selected?.id;
        const perWeek = p.classes / p.weeks;
        const duration = p.months
          ? (vi ? `${p.months} tháng` : `${p.months} months`)
          : (vi ? `${p.weeks} tuần` : `${p.weeks} weeks`);
        const body = (
          <>
            <span className="yj-plan-heading">
              {p.label}
              {onSelect ? (
                <span className="yj-plan-tick" aria-hidden="true">
                  {active && <Check size={14} strokeWidth={3.5} />}
                </span>
              ) : (
                <ArrowUpRight aria-hidden size={17} />
              )}
            </span>
            {onSelect && (
              <span className="plan-intent">
                {
                  (
                    {
                      essential8: "Busy weeks",
                      complete16: "Regular practice",
                      complete48: "Save US$7",
                      complete96: "Save US$24",
                    } as const
                  )[p.id]
                }
              </span>
            )}
            <span className="yj-plan-price">
              <span>US$</span>
              {p.priceUSD}
            </span>
            <span className="yj-plan-term font-semibold">
              {perWeek} {vi ? "buổi mỗi tuần" : "classes a week"}
            </span>
            <span className="yj-plan-days">
              {p.classes} {vi ? "buổi trong" : "classes in"} {duration}
              {p.months > 0 && (
                <span className="block">
                  {p.weeks} {vi ? "tuần học" : "teaching weeks"}
                </span>
              )}
            </span>
          </>
        );
        return onSelect ? (
          <button
            key={p.id}
            className="yj-plan"
            data-plan={p.id}
            data-metal={p.label}
            type="button"
            aria-pressed={active}
            aria-controls="plan-summary schedule curriculum group-request"
            onClick={() => onSelect(p)}
          >
            {body}
          </button>
        ) : (
          <a
            key={p.id}
            className="yj-plan"
            data-metal={p.label}
            href={"/online-yoga-classes?plan=" + p.id + "#pricing"}
          >
            {body}
          </a>
        );
      })}
    </div>
  );
}
