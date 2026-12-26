import { lazy, Suspense, useRef, useState, type MouseEventHandler } from "react";
import { Drawing } from "./PracticeDrawing";
import "./progress-sample.css";

const CheckinExample = lazy(() =>
  import("./CheckinExample").catch(() => ({
    default: () => (
      <p role="alert">
        The sample could not load. Close this window and refresh the page to try again.
      </p>
    ),
  })),
);

// Only invented examples. This component never loads an account, invoice or student record.
const examples = [
  {
    name: "Backbend",
    unit: "cm",
    values: [24, 22, 19],
    label: "Fingertips to the same block",
    change: "5 cm closer",
    note: "You reached closer to the block. Next time, tell me how that felt before we change the setup.",
  },
  {
    name: "Forward reach",
    unit: "cm",
    values: [13, 12, 10],
    label: "Fingertips to the floor",
    change: "3 cm closer",
    note: "The gap got smaller with the same support. Let’s also check how comfortable the movement feels.",
  },
  {
    name: "Balance",
    unit: "sec",
    values: [12, 15, 19],
    label: "Time in balance with the same support",
    change: "7 seconds longer",
    note: "You held your balance for longer. Next time, notice whether you can keep breathing comfortably.",
  },
  {
    name: "Focus",
    unit: "/ 5",
    values: [3, 3, 3],
    label: "How focused you felt during class",
    change: "Same rating",
    note: "Your rating stayed the same. Which part of class was easiest to follow? We can start there.",
  },
] as const;

type Page = "home" | "family" | "group" | "private" | "couples";
export function ProgressSample({
  page,
  onEnquire,
}: {
  page: Page;
  onEnquire?: MouseEventHandler<HTMLAnchorElement>;
}) {
  const pair = page === "couples";
  const report = useRef<HTMLDialogElement>(null);
  const [opened, show] = useState(false);
  const [choice, select] = useState(pair ? 1 : 0);
  if (page !== "private" && !pair)
    return (
      <aside className="yj-preview-link">
        <strong>
          {page === "home"
            ? "What can change between two yoga classes?"
            : "Curious about individual feedback?"}
        </strong>
        <a href="/private-online-yoga#progress-sample">
          See a sample private yoga report <span aria-hidden="true">→</span>
        </a>
      </aside>
    );
  const metric = examples[choice];
  const pose = choice < 2;
  return (
    <section
      className="yj-example section-pad-sm"
      id="progress-sample"
      aria-labelledby="yj-progress-heading"
    >
      <div className="container-luxe yj-ex-grid">
        <div className="yj-explain">
          <span className="eyebrow">Personal progress · Preview</span>
          <h2 id="yj-progress-heading">
            {pair ? "One class, two personal goals." : "See what changes between classes."}
          </h2>
          <p>
            {pair
              ? "You might work on flexibility while your partner explores balance. This sample shows one adult’s report. Each partner would have their own private view."
              : "Follow one movement from your first session to your two-week review. Choose a goal to see how a teacher might guide your next class."}
          </p>
        </div>
        <div className="yj-example-paper">
          <div className="yj-ex-heading">
            <h3>Sample report</h3>
            <span>14 days</span>
          </div>
          <div className="yj-ex-tabs" role="group" aria-label="Choose a sample goal">
            {examples.map((ex, i) => (
              <button
                key={ex.name}
                type="button"
                aria-pressed={choice === i}
                onClick={() => select(i)}
              >
                {ex.name}
              </button>
            ))}
          </div>
          <div aria-live="polite" aria-atomic="true">
            <div className="yj-ex-pair" key={metric.name}>
              {([0, 2] as const).map((day) => (
                <div key={day}>
                  <span>{day === 0 ? "First class" : "Day 14"}</span>
                  <strong>
                    {metric.values[day]} <em>{metric.unit}</em>
                  </strong>
                  {pose ? (
                    <Drawing known fold={choice === 1} gap={metric.values[day]} scale={2.2} />
                  ) : (
                    <svg
                      className="yj-ex-ring"
                      viewBox="0 0 130 112"
                      width="130"
                      height="112"
                      aria-hidden="true"
                    >
                      <circle cx="65" cy="56" r="44" fill="none" stroke="white" strokeWidth="9" />
                      <circle
                        cx="65"
                        cy="56"
                        r="44"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="9"
                        pathLength="100"
                        strokeLinecap="round"
                        transform="rotate(-90 65 56)"
                        strokeDasharray={
                          (100 * metric.values[day]) / (choice === 2 ? 30 : 5) + " 100"
                        }
                      />
                      {choice === 2 ? (
                        <g fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                          <circle cx="65" cy="57" r="18" />
                          <path d="M65 47v11l9 5M61 33h8" />
                        </g>
                      ) : (
                        <g stroke="currentColor" strokeWidth="2">
                          {[0, 1, 2, 3, 4].map((i) => (
                            <circle
                              key={i}
                              cx={43 + i * 11}
                              cy="56"
                              r="3.4"
                              fill={i < metric.values[day] ? "currentColor" : "none"}
                            />
                          ))}
                        </g>
                      )}
                    </svg>
                  )}
                </div>
              ))}
            </div>
            <div className="yj-ex-result">
              <strong>{metric.change}</strong>
              <span>
                {metric.label}
                {choice === 2 ? " · 30-second scale" : ""}
              </span>
            </div>
            <div className="yj-ex-sequence">
              {metric.values.map((v, i) => (
                <div key={i}>
                  <span>{["Start", "Day 7", "Day 14"][i]}</span>
                  <b>
                    {v} {metric.unit}
                  </b>
                  <i
                    aria-hidden="true"
                    style={{
                      width: (100 * v) / (choice === 3 ? 5 : Math.max(...metric.values)) + "%",
                    }}
                  />
                </div>
              ))}
            </div>
            <div className="yj-ex-note">
              <b>Teacher’s note</b>
              <p>{metric.note}</p>
            </div>
          </div>
          <p className="yj-ex-disclaimer">
            Illustrative data only. Results vary. A smaller gap isn’t a target.
          </p>
        </div>
        <div className="yj-ex-links">
          <ol>
            <li>
              <b>First class</b> Choose one goal with your teacher.
            </li>
            <li>
              <b>After practice</b> Look back at a short session note.
            </li>
            <li>
              <b>Every two weeks</b> Compare check-ins under the same conditions.
            </li>
          </ol>
          <button
            className="yj-tour-open"
            aria-haspopup="dialog"
            type="button"
            onClick={() => {
              show(true);
              report.current?.showModal();
            }}
          >
            Try a sample check-in <span aria-hidden="true">→</span>
          </button>
          <dialog
            ref={report}
            className="yj-tour"
            aria-label="Sample yoga check-in"
            onClose={() => show(false)}
          >
            <div className="yj-tour-bar">
              <strong>Yog Jivan · Sample only</strong>
              <button type="button" onClick={() => report.current?.close()}>
                Close ×
              </button>
            </div>
            {opened && (
              <Suspense fallback={<p role="status">Opening the sample…</p>}>
                <CheckinExample pair={pair} initialReach={choice === 1} />
              </Suspense>
            )}
          </dialog>
          <p>We’re testing these reports. Ask about availability before booking.</p>
          <a
            className="btn-gold"
            href={pair ? "#book-session" : "#private-enquiry"}
            onClick={onEnquire}
          >
            {pair ? "Ask about a class for two" : "Request a free private demo"}{" "}
            <span aria-hidden="true">→</span>
          </a>
        </div>
      </div>
    </section>
  );
}
