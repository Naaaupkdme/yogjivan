import { Drawing } from "../../components/site/PracticeDrawing";
import { useState } from "react";
import { type CheckIn, movementSeries } from "./progress";
export const standardSetup = "Block + floor A";
type Gap = "backbend_cm" | "reach_cm";
const measures = [
  ["backbend_cm", "Backbend"],
  ["reach_cm", "Forward reach"],
] as const;
const short = (day: string) =>
  new Date(day).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
export function Movement({
  reviews,
  last,
  base,
  initialReach = false,
}: {
  reviews: CheckIn[];
  last: CheckIn;
  base?: CheckIn;
  initialReach?: boolean;
}) {
  const [metric, set] = useState<Gap>(initialReach ? "reach_cm" : "backbend_cm");
  const available = measures.filter(([k]) => last[k] != null);
  if (!available.length) return null;
  const [key, title] = available.find(([k]) => k === metric) ?? available[0];
  const current = last[key]!,
    start = base && last.protocol && last.protocol === base.protocol ? base[key] : null;
  const fold = key === "reach_cm",
    known = last.protocol === standardSetup,
    point = known ? (fold ? "floor" : "block") : "reference point";
  const diff = start == null ? null : Number((start - current).toFixed(1));
  const series = movementSeries(reviews, key, last.protocol).filter(
    (r) => !base || r.day >= base.day,
  );
  const max = Math.max(...series.map((r) => r[key]!), current, 1);
  const scale = known ? Math.min(2.2, (fold ? 43 : 65) / max) : 115 / max;
  return (
    <section className="yj-motion">
      <div className="yj-range" role="group" aria-label="Choose a movement">
        {available.map(([k, t]) => (
          <button key={k} aria-pressed={k === key} onClick={() => set(k)}>
            {t}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        <span className="yj-print-measure">
          {title} · {known ? "Fingertips to " + point : "Reference gap"}
        </span>
        <div className="yj-pair">
          {(start != null && base ? [base, last] : [last]).map((r) => (
            <div key={r.day}>
              <span>
                {r === last ? "Latest" : "Before"} · {short(r.day)}
              </span>
              <strong>
                {r[key]} <em>cm</em>
              </strong>
              <Drawing gap={r[key]!} scale={scale} fold={fold} known={known} />
            </div>
          ))}
        </div>
        <div className="yj-insight">
          <strong>
            {diff == null
              ? title + " measurement"
              : diff === 0
                ? "Same distance"
                : Math.abs(diff) + " cm " + (diff > 0 ? "closer" : "farther away")}
          </strong>
          <span>
            {diff == null && base
              ? "No matching earlier measurement for this setup."
              : known
                ? "We measured from your fingertips to the " + point + "."
                : "Distance to your teacher’s reference point."}
          </span>
        </div>
      </div>
      {series.length > 1 && (
        <div className="yj-checkpoints" aria-label="Recorded distances in order">
          {series.map((r) => (
            <div key={r.day}>
              <span>{short(r.day)}</span>
              <b>{r[key]} cm</b>
              <i style={{ width: (100 * r[key]!) / max + "%" }} />
            </div>
          ))}
        </div>
      )}
      <p className="yj-sub">
        {known ? "Illustrations show where we measured. They don’t recreate your pose. " : ""}Setup
        · {last.protocol || "Unspecified"}. A smaller gap isn’t a goal.
      </p>
    </section>
  );
}
