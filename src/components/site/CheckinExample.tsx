import { useRef, useState } from "react";
import { Trends } from "../../lib/class-pass/Trends";
import { standardSetup } from "../../lib/class-pass/movement";
import type { CheckIn } from "../../lib/class-pass/progress";
import "../../lib/class-pass/pass.css";

// Fixed examples only. This module has no login, member API, storage or editable fields.
const first: CheckIn = {
  day: "2026-12-01",
  backbend_cm: 24,
  reach_cm: 13,
  balance: 12,
  focus: 3,
  mobility: 3,
  protocol: standardSetup,
  note: "We chose a comfortable starting point.",
  next: "Repeat with the same mat and block.",
};
const week: CheckIn = {
  ...first,
  day: "2026-12-08",
  backbend_cm: 22,
  reach_cm: 12,
  balance: 15,
  note: "We repeated the same setup.",
};
export default function CheckinExample({
  pair,
  initialReach,
}: {
  pair: boolean;
  initialReach: boolean;
}) {
  const [member, setMember] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const last: CheckIn = {
    ...week,
    day: "2026-12-15",
    backbend_cm: 19,
    reach_cm: 10,
    balance: 19,
    mobility: 4,
    note: initialReach
      ? "You reached 3 cm closer to the floor with the same support."
      : "Your fingertips came 5 cm closer to the same block.",
    next: "Keep the same setup and notice how comfortable the movement feels.",
  };
  function switchView() {
    setMember(!member);
    title.current?.focus({ preventScroll: true });
    title.current?.closest("dialog")?.scrollTo(0, 0);
  }
  return (
    <div className="yj-pass">
      <div>
        <section className="yj-card yj-dashboard">
          <div className="yj-intro">
            <div>
              <small>
                {member ? "Member report" : "Teacher check-in"} · {pair ? "Couples" : "Private"}{" "}
                yoga
              </small>
              <h2 ref={title} tabIndex={-1}>
                {member ? "Alex’s practice" : "Alex’s two-week review"}
              </h2>
            </div>
            <div>
              <b>4 of 12</b> attended · 8 left
              <progress aria-label="Sample attendance" value={4} max={12} />
            </div>
          </div>
          {member ? (
            <>
              <Trends reviews={[first, week, last]} initialReach={initialReach} example />
              <button className="yj-alt" type="button" onClick={switchView}>
                Back to teacher view
              </button>
            </>
          ) : (
            <>
              <button type="button" onClick={switchView}>
                See Alex’s progress report →
              </button>
              <h3>What the teacher records</h3>
              <p>
                15 Dec · Same mat, block and support as the first class.{" "}
                {pair ? "Each partner has an individual check-in." : ""}
              </p>
              <div className="yj-value">
                <strong>Backbend gap</strong>19 cm
              </div>
              <div className="yj-value">
                <strong>Forward reach gap</strong>10 cm
              </div>
              <div className="yj-value">
                <strong>Balance hold</strong>19 sec
              </div>
              <div className="yj-value">
                <strong>Focus · self-rating</strong>3 / 5
              </div>
              <div className="yj-value">
                <strong>Comfort · self-rating</strong>4 / 5
              </div>
              <div className="yj-next">
                <strong>Teacher’s note</strong>
                <p>{last.note}</p>
                <strong>Next practice</strong>
                <p>{last.next}</p>
              </div>
              <p className="yj-sub">Fictional example. No personal data is needed or saved.</p>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
