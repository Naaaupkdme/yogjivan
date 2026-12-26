import { Movement } from "./movement";
import { useState } from "react";
import { comparePractice, reviewSchedule, type CheckIn } from "./progress";
export const date = (d: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(d));
export function Trends({
  reviews,
  initialReach = false,
  example = false,
}: {
  reviews: CheckIn[];
  initialReach?: boolean;
  example?: boolean;
}) {
  const [period, pick] = useState<"first" | "week" | "fortnight">("first");
  const { last, base } = comparePractice(reviews, period);
  if (!last) return <p>Your first check-in will appear here after your teacher records it.</p>;
  const fields = [
    ["backbend_cm", "Backbend reference gap", "cm"],
    ["reach_cm", "Forward reach gap", "cm"],
    ["balance", "Balance hold", "sec"],
    ["mobility", "Movement comfort", "/ 5"],
    ["focus", "Focus", "/ 5"],
    ["meditation_min", "Meditation", "min"],
  ] as const;
  return (
    <>
      <div className="yj-period">
        <h3>Compare with</h3>
        <div className="yj-range">
          {(["first", "week", "fortnight"] as const).map((v, i) => (
            <button key={v} aria-pressed={period === v} onClick={() => pick(v)}>
              {["Start", "7 days", "14 days"][i]}
            </button>
          ))}
        </div>
        <span>
          {base ? date(base.day) + " → " : "Latest · "}
          {date(last.day)}
        </span>
      </div>{" "}
      {!base && (
        <p className="yj-sub">
          No earlier entry for this interval yet. Showing the latest check-in.
        </p>
      )}
      <div className="yj-report-grid">
        <Movement initialReach={initialReach} reviews={reviews} last={last} base={base} />
        <div>
          <h3>Practice snapshot</h3>
          {fields.slice(2).map(([k, title, unit]) => {
            const current = last[k];
            if (current == null) return null;
            const start = base?.[k];
            const diff = start == null ? null : Number((current - start).toFixed(1));
            const series = reviews
              .filter((r) => !base || r.day >= base.day)
              .sort((a, b) => a.day.localeCompare(b.day));
            const points = series.filter((v) => v[k] != null).map((v) => Number(v[k]));
            const min = Math.min(...points),
              max = Math.max(...points);
            return (
              <div className="yj-stat" key={k}>
                <div>
                  <strong>{title}</strong>
                  <span>
                    {start != null ? start + " → " : ""}
                    {current} {unit}
                  </span>
                </div>
                {points.length > 1 && (
                  <svg width="86" height="35" viewBox="0 0 86 35" aria-hidden="true">
                    <polyline
                      fill="none"
                      stroke="#227361"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={points
                        .map(
                          (p, j) =>
                            4 +
                            (78 * j) / (points.length - 1) +
                            "," +
                            (min === max ? 18 : 30 - ((p - min) * 24) / (max - min)),
                        )
                        .join(" ")}
                    />
                  </svg>
                )}
                <b>
                  {diff == null
                    ? base
                      ? "No match"
                      : "Baseline"
                    : diff === 0
                      ? "No change"
                      : (diff > 0 ? "+" : "") + diff + (unit === "/ 5" ? "" : " " + unit)}
                </b>
              </div>
            );
          })}
          <p className="yj-sub">
            You rated comfort and focus out of 5. Lines follow the order of check-ins.
          </p>
          <div className="yj-next">
            <strong>From your teacher</strong>
            <p>{last.note}</p>
            <strong>Next practice</strong>
            <p>{last.next}</p>
          </div>
        </div>
      </div>
      <p className="yj-sub">
        {example ? "Illustrative check-ins" : reviewSchedule(reviews)} · For 7 or 14 days, we use
        the nearest entry at least that far back. Check the dates above.
      </p>
      <details>
        <summary>All check-ins ({reviews.length})</summary>
        {[...reviews]
          .sort((a, b) => b.day.localeCompare(a.day))
          .map((r) => (
            <article key={r.day}>
              <strong>{date(r.day)}</strong>
              <p>
                {fields
                  .filter(([k]) => r[k] != null)
                  .map(([k, title, u]) => title + " " + r[k] + " " + u)
                  .join(" · ")}
              </p>
              <p>{r.note}</p>
            </article>
          ))}
      </details>
    </>
  );
}
