import { useEffect, useState } from "react";
import { ONLINE_PLANS, groupDescription, type Plan } from "@/lib/facts/pricing";
import {
  calendar,
  cities,
  days,
  slots,
  recommended,
  slotEnd,
  tracks,
  type Slot,
  validChoice,
  type GroupChoice,
} from "@/lib/facts/group-schedule";
import { useOfferClock } from "@/lib/pricing/phase";
import { GroupCityPicker } from "./GroupCityPicker";
import { QuickEnquiryForm } from "./QuickEnquiryForm";

const course = [
  [
    "Mobility foundations",
    "Explore shoulder and hip movement with a chair, then stand at your own pace.",
  ],
  ["Feet & balance", "Shift weight with support from a wall and try a short balance."],
  [
    "Breath & focus meditation",
    "Pair easy arm movements with your breath and finish with three quiet minutes.",
  ],
  ["Gentle Yin yoga", "Try supported floor shapes with space to pause."],
  ["Hip mobility & hamstrings", "Compare a bent-knee fold and a supported standing stretch."],
  ["Everyday strength", "Practise chair squats and wall presses with breaks."],
  [
    "Desk reset & Yoga Nidra",
    "Link side bends and gentle turns, then settle into a guided body scan.",
  ],
  ["Restorative evening flow", "Explore simple supported poses and a quiet breathing pause."],
  ["Balance in motion", "Move between standing shapes using a wall when useful."],
  ["Slow flow", "Repeat a short sequence at two speeds and choose where to pause."],
  ["Yin & attention", "Use supported stretches and bring attention back to sound or breath."],
  ["Hips & shoulders", "Combine familiar movements in a standing flow."],
  ["Your go-to sequence", "Rehearse three movements you can return to after work."],
  ["Strength & stability", "Revisit the second week with slower, more controlled transitions."],
  [
    "Practice review & meditation",
    "Repeat an early movement, notice what feels familiar and choose a home routine.",
  ],
  [
    "Integrated flow",
    "Combine standing and floor work. Ask for an optional advanced yoga variation or keep the supported version.",
  ],
];

const phases = [
  ["Foundations", "Learn supported poses and choose a comfortable pace."],
  [
    "Hips & shoulders",
    "Explore hip rotation and shoulder movement, then link them in standing poses.",
  ],
  ["Balance & breath", "Use a wall for balance, then put a short sequence together from memory."],
  ["Leg strength", "Build from chair-supported poses to slower transitions."],
  ["Spine & posture", "Practise gentle turns and supported backbends."],
  ["Independent practice", "Choose variations and build a short routine for busy workdays."],
];
const card = (on: boolean) =>
  "min-w-0 rounded-2xl border p-3 text-left sm:p-5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f7d595] " +
  (on
    ? "border-[#e3bc79] bg-[#352819] text-[#fff5e3]"
    : "border-[#796852] bg-[#1b1612] hover:border-[#e3bc79]");
const gold = "text-[#edcc90]";
const h = "mb-4 font-display text-3xl leading-tight sm:text-4xl";
const muted = "text-sm leading-relaxed text-[#d4c7b7]";
const field =
  "block mt-2 min-h-12 w-full min-w-0 rounded-xl border border-[#907954] bg-[#211b16] px-3 text-base text-[#fff5e3] [color-scheme:dark]";
const cost = (p: Plan) => "US$" + p.priceUSD;
const benefits: Record<Plan["id"], string> = {
  essential8:
    "Two steady practice days for busy weeks. Explore hip mobility, balance, meditation and Yoga Nidra.",
  complete16: "Add strength and slow flow to your week, with quieter days for guided rest.",
  complete48:
    "Build on the first four weeks with two more blocks for hip mobility, balance and breath. Save US$7 compared with three Silver blocks.",
  complete96:
    "Follow six progressive blocks, from supported movement to your own routine. Save US$24 compared with six Silver blocks.",
};
const classSteps = [
  ["0–15 min", "Settle in", "Notice your breath and explore gentle pranayama at your own pace."],
  ["15–25 min", "Warm up", "Move through comfortable ranges with support where useful."],
  [
    "25–50 min",
    "Guided practice",
    "Follow the day’s sequence. Choose a supported option or an extra challenge.",
  ],
  [
    "50–60 min",
    "Pause & reflect",
    "Rest, then pick a movement or breathing cue to revisit next time.",
  ],
];
export function GroupSchedule() {
  const [city, setCity] = useState("Toronto");
  const [other, setOther] = useState("");
  const [zone, setZone] = useState("UTC");
  const [zones, setZones] = useState(["UTC"]);
  const [plan, setPlan] = useState<Plan>(ONLINE_PLANS[1]);
  const [slot, setSlot] = useState<GroupChoice["group_slot"]>("A");
  const [time, setTime] = useState("");
  const [wanted, setWanted] = useState<string[]>([]);
  const [interest, setInterest] = useState<GroupChoice["group_interest"]>();
  const now = Math.max(
    useOfferClock(slotEnd("A")),
    useOfferClock(slotEnd("B")),
    useOfferClock(slotEnd("C")),
    useOfferClock(slotEnd("D")),
  );
  const open = slots.filter((id) => slotEnd(id) > now);
  const chosenZone = cities[city] || zone;
  const name = city || other.trim();
  const table = open.map((id) => ({ id, ...calendar(id, plan, chosenZone) }));
  const choice = table.find((x) => x.id === slot);
  const request: GroupChoice = {
    group_cycle: choice ? "2027-01" : "future",
    group_city: name,
    group_zone: chosenZone,
    group_plan: plan.id,
    group_slot: choice?.id ?? "custom",
    group_time: choice?.time ?? time,
    group_days: choice?.days ?? days.filter((d) => wanted.includes(d)).join(" "),
    ...(interest ? { group_interest: interest } : {}),
  };
  const valid = validChoice(request);
  const sample = choice?.list ?? calendar("A", plan, "UTC").list;
  const n = sample.length / 4;
  const label = name || zone.replaceAll("_", " ");
  useEffect(() => {
    const local = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    const values =
      (Intl as typeof Intl & { supportedValuesOf?: (t: string) => string[] }).supportedValuesOf?.(
        "timeZone",
      ) || Object.values(cities);
    setZones([...new Set(["UTC", local, ...values])]);
    setZone(local);
    const params = new URLSearchParams(location.search);
    const key = params.get("city") || "";
    const target = Object.hasOwn(cities, key) ? key : "Toronto";
    setCity(target);
    const batch = params.get("batch");
    const match = slots.find((id) => id === batch);
    setSlot(match ?? (batch === "E" ? "D" : recommended(target)[0]) ?? "A");
    setPlan(ONLINE_PLANS.find((p) => p.id === params.get("plan")) ?? ONLINE_PLANS[1]);
  }, []);
  function changeCity(v: string) {
    setCity(v);
    setSlot(recommended(v).find((id) => open.includes(id)) ?? open[0] ?? "custom");
    setTime("");
    setWanted([]);
  }
  function option(p: Plan) {
    const active = p.id === plan.id,
      short = p.classes <= 16;
    return (
      <button
        type="button"
        key={p.id}
        aria-pressed={active}
        data-plan={p.id}
        className={card(active) + " flex flex-col items-stretch"}
        onClick={() => setPlan(p)}
      >
        <span className="flex flex-wrap items-center justify-between gap-1 font-medium">
          <span>{p.label}</span>
          <span aria-hidden className={gold}>
            {active ? "✓" : "○"}
          </span>
        </span>
        <span className={"mt-1 block text-2xl font-semibold tracking-tight sm:text-3xl " + gold}>
          {cost(p)}
        </span>
        <span className="block font-semibold">{p.classes} classes</span>
        <span className={"mt-1 block " + muted}>
          {short ? "Every 4 weeks" : p.months ? "6 months total" : "12 weeks total"}
        </span>
        <span className={muted}>{p.classes === 8 ? 2 : 4} days a week</span>
      </button>
    );
  }
  return (
    <section
      id="start-live-online-yoga"
      className="scroll-mt-24 pb-10"
      aria-labelledby="group-heading"
    >
      <div className="container-luxe max-w-5xl">
        <div id="pricing" className="scroll-mt-24">
          <h2 id="group-heading" className={h}>
            Choose your plan
          </h2>
          <p className={"mb-4 " + muted}>
            Pick two or four days a week. You can try a class before committing.
          </p>
          <div className="grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-4">
            {ONLINE_PLANS.map(option)}
          </div>
          <div className="mt-4 rounded-2xl border border-[#796852] bg-[#211a13] p-4 sm:p-5">
            <div role="status" aria-atomic="true">
              <h3 className={"font-semibold " + gold}>
                {plan.label} · {groupDescription(plan)}
              </h3>
              <p className="my-2">{benefits[plan.id]}</p>
              <p className={muted}>
                {cost(plan)} {plan.classes <= 16 ? "every 4 weeks" : "total"} per person · US$
                {(plan.priceUSD / plan.classes).toFixed(2)} per class
                {plan.months ? " · 24 teaching weeks" : ""}
              </p>
            </div>
            <p className={muted}>Renew by choice. No automatic charge.</p>
            <div className="mt-3 flex flex-wrap items-center gap-x-5">
              <a className="btn-gold" href="#schedule">
                See local times ↓
              </a>
              <a href="#curriculum" className="py-3 underline underline-offset-4">
                Explore {plan.classes} classes ↓
              </a>
            </div>
          </div>
        </div>
        <div id="schedule" className="mt-8 scroll-mt-24 border-t border-white/15 pt-6">
          <h2 className={h}>Find a class in your time zone</h2>
          <div className="grid items-center gap-3 sm:grid-cols-2">
            <GroupCityPicker city={city} onChange={changeCity} />
            <p className={muted}>
              Search by city or country. Choose one batch below or suggest another time.
            </p>
          </div>
          {!city && (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="min-w-0">
                Your city
                <input
                  className={field}
                  autoComplete="off"
                  maxLength={30}
                  value={other}
                  onChange={(e) => setOther(e.target.value)}
                  placeholder="City name only"
                />
              </label>
              <label className="min-w-0">
                Time zone
                <select className={field} value={zone} onChange={(e) => setZone(e.target.value)}>
                  {zones.map((z) => (
                    <option className="bg-[#211b16] text-[#fff5e3]" key={z} value={z}>
                      {z.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
          <p className="my-4 font-medium" role="status">
            {open.length ? "January 2027 starts · " : ""}
            {label} local time · {n} days a week
          </p>
          <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
            {table.map((row) => (
              <button
                key={row.id}
                data-slot={row.id}
                type="button"
                aria-pressed={choice?.id === row.id}
                className={card(choice?.id === row.id) + " flex flex-col items-stretch max-sm:p-2"}
                onClick={() => setSlot(row.id)}
              >
                <span className={"block text-sm font-medium " + gold}>
                  Batch {row.id} {row.id === choice?.id ? "✓" : ""}
                </span>
                <span className="my-1 block text-base sm:text-xl font-semibold">
                  {row.time}–{row.list[0].end}
                </span>
                <span className={"block " + muted}>{row.days.split(" ").join(" · ")}</span>
                <span className="mt-2 block text-sm">
                  {row.list[0].at <= now ? "In progress since " : "Starts "}
                  {row.list[0].day} {row.list[0].date}
                </span>
              </button>
            ))}
          </div>
          {open.length > 0 && (
            <button
              type="button"
              className={"mt-2 py-3 underline underline-offset-4 " + gold}
              onClick={() => setSlot("custom")}
              aria-pressed={!choice}
            >
              Suggest another time
            </button>
          )}
          {!choice && (
            <div className="my-3 rounded-xl bg-[#211b16] p-4">
              <label className="block max-w-xs">
                Preferred time in {label}
                <input
                  type="time"
                  className={field}
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                />
              </label>
              <fieldset className="mt-4">
                <legend>Which days work for you?</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {days.map((d) => (
                    <button
                      key={d}
                      className={card(wanted.includes(d))}
                      aria-pressed={wanted.includes(d)}
                      type="button"
                      onClick={() =>
                        setWanted(
                          wanted.includes(d) ? wanted.filter((x) => x !== d) : [...wanted, d],
                        )
                      }
                    >
                      {d}
                    </button>
                  ))}
                  <button
                    type="button"
                    className={card(wanted.length === 7)}
                    onClick={() => setWanted(wanted.length === 7 ? [] : days)}
                    aria-pressed={wanted.length === 7}
                  >
                    All days
                  </button>
                </div>
              </fieldset>
              <p className={"mt-3 " + muted}>
                We’ll check demand for this time and contact you if a group opens.
              </p>
            </div>
          )}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#756146] p-4">
            <div aria-live="polite">
              <p>
                {plan.classes} classes · {cost(plan)} · {label}
              </p>
              <p className={gold}>
                {choice
                  ? "Batch " + choice.id + " · " + choice.days + " at " + choice.time
                  : "Preferred time · " + (time || "choose a time")}
              </p>
            </div>
            <a href="#group-request" className="btn-gold">
              {choice ? "Request my free class" : "Send a preference"}
            </a>
          </div>
        </div>
        <p className={"mt-4 " + muted}>
          <strong className="text-[#edcc90]">Missed your morning class?</strong> Ask to join a
          suitable evening group in the same four-week block. We’ll confirm a place if one is free.
        </p>
        <div id="curriculum" className="mt-10 scroll-mt-24">
          <h2 className={h}>What will we practise in {plan.classes} classes?</h2>
          <p className={muted}>
            {n} classes a week · {plan.weeks} teaching weeks.{" "}
            {choice
              ? "Dates in " + label + " for the first four weeks."
              : "Sample sequence for a new group."}{" "}
            Select any class for details.
          </p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {[0, 1, 2, 3].map((w) => (
              <div key={w} className="rounded-2xl border border-white/15 bg-[#1b1612] p-4 sm:p-5">
                <h3 className={"mb-2 font-semibold " + gold}>
                  Week {w + 1} ·{" "}
                  {["Get moving", "Unwind after work", "Find balance", "Build a routine"][w]}
                </h3>
                {sample.slice(w * n, (w + 1) * n).map((l, i) => (
                  <details key={l.i} className="border-t border-white/10">
                    <summary className="cursor-pointer py-3">
                      <span className={muted}>
                        {choice ? l.day + " " + l.date : "Class " + (w * n + i + 1)} ·{" "}
                      </span>
                      {course[l.i][0]}
                    </summary>
                    <p className={"pb-4 " + muted}>{course[l.i][1]}</p>
                  </details>
                ))}
              </div>
            ))}
          </div>
          {plan.weeks > 4 && (
            <div className="mt-5">
              <h3 className="font-display text-2xl">Your next {plan.weeks - 4} weeks</h3>
              <p className={"mt-2 " + muted}>
                Each four-week block has 16 classes. We’ll confirm the later dates and any daylight
                saving changes with you before payment.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {phases.slice(1, plan.weeks / 4).map(([title, body], i) => (
                  <div key={title} className="border-l-2 border-[#96774c] pl-4">
                    <h4 className={gold}>
                      Weeks {i * 4 + 5}–{i * 4 + 8} · {title}
                    </h4>
                    <p className={muted}>{body}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <section className="mt-8 rounded-2xl border border-white/15 bg-[#1b1612] p-4 sm:p-6">
          <h2 className={h}>Inside a 60-minute class</h2>
          <div className="grid gap-x-6 sm:grid-cols-2">
            {classSteps.map(([time, title, desc]) => (
              <div className="border-t border-white/15 py-3" key={time}>
                <h3 className="font-semibold">
                  <span className={gold}>{time}</span> · {title}
                </h3>
                <p className={muted}>{desc}</p>
              </div>
            ))}
          </div>
          <details className="border-t border-white/15">
            <summary className={"cursor-pointer py-4 " + gold}>
              How can I track my progress?
            </summary>
            <p>
              Start with one personal goal. Each week, note which movements felt comfortable and
              when you needed guidance. Every two weeks, review the same supported movement with
              your teacher and choose one next step.
            </p>
            <p className={"mt-2 " + muted}>
              For example, a supported backbend may look the same while you return with more
              control. You can also reflect on whether it felt easier to bring your attention back
              to your breath.
            </p>
          </details>
        </section>
        <div className="mt-10 scroll-mt-24" id="group-request">
          <h2 className={h}>{choice ? "Try a live class" : "Request a different time"}</h2>
          <p className="mb-2">
            {plan.classes} classes · {cost(plan)} · {label} ·{" "}
            {choice ? "Batch " + choice.id : "Requested"} · {request.group_days}{" "}
            {request.group_time}
          </p>
          <p className={"mb-4 " + muted}>
            We’ll confirm availability and your first date before you join.{" "}
            <a href="#pricing" className="underline">
              Change plan
            </a>{" "}
            ·{" "}
            <a href="#schedule" className="underline">
              Change time
            </a>
          </p>
          <details className="mb-3">
            <summary className="cursor-pointer py-3">
              Interested in a specialist group? (optional)
            </summary>
            <p className={muted}>
              Current groups are beginner-friendly and mixed level. Help us plan specialist groups.
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {tracks.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={t === interest}
                  className={card(t === interest)}
                  onClick={() => setInterest(t === interest ? undefined : t)}
                >
                  {t}
                </button>
              ))}
            </div>
          </details>
          {!valid && (
            <p role="status" className={gold}>
              Check your city and time zone
              {!choice ? " and choose a time and at least one day" : ""} above.{" "}
              <a href="#schedule" className="underline">
                Edit preferences
              </a>
            </p>
          )}
          <QuickEnquiryForm group={request} />
        </div>
        {open.length === 4 && (
          <section className="mt-10 border-t border-white/15 pt-8">
            <h2 className="mb-4 font-display text-3xl">Morning and evening yoga in January 2027</h2>
            <p className="mb-4">
              Thinking about an early class or a session after work? Compare local start times for
              the January groups. Select a city to check dates.
            </p>
            <ul className="grid gap-3 sm:grid-cols-2">
              {[
                "Toronto",
                "Montréal",
                "New York",
                "London",
                "Sydney",
                "Melbourne",
                "Brisbane",
                "Ottawa",
              ].map((city) => {
                const [morning, evening] =
                  city === "London"
                    ? (["B", "D"] as const)
                    : cities[city].startsWith("Australia")
                      ? (["D", "B"] as const)
                      : (["C", "A"] as const);
                return (
                  <li key={city}>
                    <a
                      className="flex flex-wrap justify-between gap-2 rounded-xl border border-white/20 p-4 hover:border-[#edcc90]"
                      href="#schedule"
                      onClick={() => changeCity(city)}
                    >
                      <span className="underline underline-offset-4">{city}</span>
                      <span className="text-[#edcc90]">
                        {calendar(morning, ONLINE_PLANS[1], cities[city]).time} /{" "}
                        {calendar(evening, ONLINE_PLANS[1], cities[city]).time}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    </section>
  );
}
