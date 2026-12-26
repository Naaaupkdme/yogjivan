import { useState } from "react";
import { type CheckIn, movementSeries } from "./rules";
export const standardSetup = "Block + floor A";
type Gap = "backbend_cm" | "reach_cm";
const measures = [
  ["backbend_cm", "Backbend"],
  ["reach_cm", "Forward reach"],
] as const;
const short = (day: string) =>
  new Date(day).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
// Only the measurement line encodes distance. The diagram is a reference, never an inferred pose.
function Drawing({
  gap,
  scale,
  fold,
  known,
}: {
  gap: number;
  scale: number;
  fold: boolean;
  known: boolean;
}) {
  const floor = 151,
    anchor = known && !fold ? 128 : floor,
    end = anchor - gap * scale;
  const bend = Math.max(-10, Math.min(30, end - 80));
  const shift = Math.max(-10, Math.min(19, end - 125));
  const skin = "#b96246",
    ink = "#153f3e",
    top = "#268276";
  return (
    <svg viewBox="0 0 184 166" width="184" height="166" aria-hidden="true">
      <ellipse cx="87" cy="152" rx="78" ry="5" fill="#143932" opacity=".09" />
      <path d="M11 151H173" stroke="#648279" strokeWidth="1.5" />
      {known && (
        <>
          <circle cx="79" cy="79" r="67" fill="#fff" opacity=".47" />
          {fold ? (
            <g>
              <path
                fill={skin}
                d="M43 136L42 149Q42 152 67 151Q69 148 54 144L53 136M56 137L56 150H82Q83 147 66 144L66 137"
              />
              <path fill={ink} d="M58 20C25 9 27 46 40 76L42 140H54L58 77L68 46Z" />
              <path
                fill="#245b55"
                d="M53 18Q65 17 73 26L64 53L71 79L67 140H55L53 82Q29 55 41 30Z"
              />
              <path
                fill={top}
                d={`M64 19C99 24 115 ${51 + shift} 115 ${70 + shift}Q108 ${83 + shift} 96 ${79 + shift}L78 55L64 50Z`}
              />
              <g transform={`translate(0 ${shift})`}>
                <path fill={skin} d="M109 68L122 73L115 86L102 77Z" />
                <circle cx="138" cy="82" r="8" fill={ink} />
                <ellipse cx="123" cy="85" rx="13" ry="15" fill={skin} />
                <path fill={ink} d="M108 79C109 61 138 66 138 86L134 97L123 94L125 85Z" />
              </g>
              <path
                d={`M100 ${69 + shift} Q95 ${88 + shift} 103 ${(end + 72 + shift) / 2} L117 ${end - 7}`}
                stroke={skin}
                strokeWidth="12"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d={`M116 ${end - 9}L123 ${end}`}
                stroke={skin}
                strokeWidth="7"
                strokeLinecap="round"
              />
            </g>
          ) : (
            <g>
              <path d="M92 135L124 145Q131 151 123 151H92Z" fill={skin} />
              <path
                fill={ink}
                d="M35 68C31 86 33 114 36 136Q35 151 48 151L104 150L105 137L58 128L65 77Z"
              />
              <path
                fill="#215854"
                d="M62 75L57 134Q76 132 104 139L103 147H49Q41 143 42 131L42 70Z"
              />
              <path
                fill={top}
                d={`M35 69C34 40 53 ${10 + bend} 83 ${18 + bend}Q101 ${23 + bend} 94 ${39 + bend}C70 ${45 + bend} 60 59 64 80Z`}
              />
              <g transform={`translate(0 ${bend})`}>
                <path fill={skin} d="M88 22L107 24L105 39L89 35Z" />
                <circle cx="128" cy="41" r="8" fill={ink} />
                <ellipse cx="113" cy="29" rx="15" ry="13" fill={skin} />
                <path d="M104 35Q127 36 121 18C141 29 119 55 102 38Z" fill={ink} />
              </g>
              <path
                d={`M84 ${31 + bend} Q102 ${40 + bend} 109 ${(end + 31 + bend) / 2}L122 ${end - 6}`}
                stroke={skin}
                strokeWidth="12"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d={`M122 ${end - 8}L125 ${end}`}
                stroke={skin}
                strokeWidth="7"
                strokeLinecap="round"
              />
              <rect x="108" y="128" width="37" height="23" rx="3" fill="#bd8647" />
              <path d="M112 133H141" stroke="#f6d6a2" strokeWidth="2" />
            </g>
          )}
        </>
      )}
      {!known && (
        <>
          {Array.from({ length: 11 }, (_, i) => (
            <path
              key={i}
              d={`M56 ${151 - i * 12}h${i % 2 ? 12 : 23}`}
              stroke="#72948c"
              strokeWidth="2"
            />
          ))}
          <path d={`M85 ${end}H142V151H85Z`} fill="currentColor" opacity=".25" />
        </>
      )}
      <g stroke="currentColor" strokeWidth="2" fill="currentColor">
        <path d={`M127 ${end}H159M147 ${anchor}H159M154 ${anchor}V${end}`} fill="none" />
        <circle cx="154" cy={end} r="3" />
        <circle cx="154" cy={anchor} r="3" />
      </g>
    </svg>
  );
}
export function Movement({
  reviews,
  last,
  base,
}: {
  reviews: CheckIn[];
  last: CheckIn;
  base?: CheckIn;
}) {
  const [metric, set] = useState<Gap>("backbend_cm");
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
