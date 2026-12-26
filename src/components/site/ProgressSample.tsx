import { useState } from "react";
import "./progress-sample.css";

const samples = [
  {
    name: "Balance",
    unit: "sec",
    values: [12, 15, 19],
    label: "Holding a balance with the same support",
    result: "7 seconds longer",
    note: "You kept a steady gaze for longer. Next time, let’s notice whether your breathing feels easy too.",
  },
  {
    name: "Forward reach",
    unit: "cm",
    values: [13, 12, 10],
    label: "Distance from fingertips to the floor",
    result: "3 cm closer",
    note: "The gap was smaller with the same setup. Let’s check how comfortable that felt before changing anything.",
  },
  {
    name: "Focus",
    unit: "/ 5",
    values: [3, 3, 3],
    label: "How focused you felt during practice",
    result: "Same rating",
    note: "You rated your focus the same each time. Which part of class was easiest to follow? We can start there.",
  },
] as const;
type Page = "private" | "couples" | "group" | "family" | "home";
export function ProgressSample({ page }: { page: Page }) {
  const [index, choose] = useState(0);
  if (page === "family" || page === "group" || page === "home")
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
  const s = samples[index],
    pair = page === "couples";
  return (
    <section className="yj-example" id="progress-sample" aria-labelledby="yj-progress-heading">
      <div className="yj-explain">
        <span className="yj-kicker">Yog Jivan · {pair ? "Couples" : "Private"} yoga</span>
        <h2 id="yj-progress-heading">
          {pair ? "Share a class. Keep your own goals." : "How will I know what’s changing?"}
        </h2>
        <p>
          {pair
            ? "You might want steadier balance while your partner wants to feel more focused. Our proposed reports give each adult a separate view of their own practice."
            : "A few extra seconds of balance can be easy to miss. Compare two check-ins and see how a teacher might plan your next session."}
        </p>
        <details>
          <summary>How would check-ins work?</summary>
          <p>
            We’re testing a short teacher note after each session and a review every two weeks.
            Choose a goal together and repeat the same check under similar conditions. A recording
            is optional. Ask us about availability before booking.
          </p>
        </details>
        <a className="yj-example-cta" href={pair ? "#book-session" : "#private-enquiry"}>
          {pair ? "Ask about a class for two" : "Request a free private demo"}{" "}
          <span aria-hidden="true">→</span>
        </a>
      </div>
      <div className="yj-example-paper">
        <div className="yj-example-title">
          <b>Sample report</b>
          <span>14 days</span>
        </div>
        <p className="yj-sample-notice">Preview only · Fictional data, no guaranteed results.</p>
        <div className="yj-ex-tabs" role="group" aria-label="Choose a sample goal">
          {samples.map((m, i) => (
            <button key={m.name} type="button" onClick={() => choose(i)} aria-pressed={index === i}>
              {m.name}
            </button>
          ))}
        </div>
        <div aria-live="polite" aria-atomic="true">
          <p className="yj-ex-label">{s.label}</p>
          <div className="yj-ex-chart">
            {s.values.map((v, i) => (
              <div key={i}>
                <span>{["Start", "Day 7", "Day 14"][i]}</span>
                <div aria-hidden="true">
                  <i
                    style={{ width: (100 * v) / (index === 2 ? 5 : Math.max(...s.values)) + "%" }}
                  />
                </div>
                <strong>
                  {v} {s.unit}
                </strong>
              </div>
            ))}
          </div>
          <strong className="yj-ex-change">{s.result}</strong>
          <div className="yj-ex-note">
            <b>Teacher’s note</b>
            <p>{s.note}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
