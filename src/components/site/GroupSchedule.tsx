import { useEffect, useMemo, useState, type MouseEvent } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import {
  defaultSlot,
  readSelection,
  scheduleHref,
  workingSlots,
  workRank,
  type ScheduleSelection,
} from "@/lib/group-selection";
import { ONLINE_PLANS, groupDescription, type Plan } from "@/lib/facts/pricing";
import {
  calendar,
  cities,
  countries,
  days,
  slots,
  slotEnd,
  tracks,
  validChoice,
  type GroupChoice,
} from "@/lib/facts/group-schedule";
import { useOfferClock } from "@/lib/pricing/phase";
import { GroupPlans } from "./GroupPlans";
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
  ["Restorative flow", "Explore simple supported poses and a quiet breathing pause."],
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
const card = "yj-choice min-w-0 rounded-2xl border p-3 text-left sm:p-5 border-[#80766a] bg-card";
const accent = "yj-accent";
const h = "mb-4 font-display text-3xl leading-tight sm:text-4xl";
const muted = "text-sm leading-relaxed text-muted-foreground";
const field =
  "block mt-2 min-h-12 w-full min-w-0 rounded-xl border border-[#907954] bg-card px-3 text-base text-foreground [color-scheme:light]";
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
function BronzeRenewals() {
  const bronze = ONLINE_PLANS[0];
  const [blocks, setBlocks] = useState(3);
  return (
    <section
      className="mt-4 border-t border-[var(--tier-edge)] pt-4"
      aria-labelledby="bronze-heading"
    >
      <h4 id="bronze-heading" className="font-semibold">
        Keep going twice a week
      </h4>
      <p className={"mt-1 " + muted}>Compare costs if you renew at today’s rate.</p>
      <div
        role="group"
        aria-label="Estimate your Bronze practice time"
        className="my-3 grid max-w-sm grid-cols-3 gap-2"
      >
        {[1, 3, 6].map((count) => (
          <button
            type="button"
            key={count}
            className="min-h-12 rounded-xl border border-[var(--tier-edge)] px-1 text-sm font-semibold aria-pressed:bg-[#0b5749] aria-pressed:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            aria-pressed={count === blocks}
            aria-controls="bronze-estimate"
            onClick={() => setBlocks(count)}
          >
            {count * bronze.weeks} weeks
          </button>
        ))}
      </div>
      <p id="bronze-estimate" role="status" aria-atomic="true" className="font-semibold">
        {blocks * bronze.classes} classes · US${blocks * bronze.priceUSD} over{" "}
        {blocks * bronze.weeks} weeks
      </p>
      <p className={"mt-1 " + muted}>
        Pay {cost(bronze)} for {bronze.classes} classes at a time. Choose whether to renew every{" "}
        {bronze.weeks} weeks. We’ll check available times with you before each renewal.
      </p>
    </section>
  );
}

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
// Use the same place names as the picker and the booking validator.
const markets = Array.from(new Set(Object.values(countries))).map((region) => {
  const places = Object.keys(cities).filter((city) => countries[cities[city]] === region).sort();
  return [region, places] as const;
});
export function GroupSchedule() {
  const navigate = useNavigate();
  const search = useRouterState({ select: (s) => s.location.searchStr });
  const [localZone, setLocalZone] = useState("UTC");
  const [other, setOther] = useState("");
  const [zone, setZone] = useState("UTC");
  const [zones, setZones] = useState(["UTC"]);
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
  // The URL is the only source of public selection state, including back/forward.
  const { city, plan, slot } = readSelection(search, localZone, open);
  const chosenZone = cities[city] || zone;
  const name = city || other.trim();
  const table = open.map((id) => ({ id, ...calendar(id, plan, chosenZone) }));
  const choice = table.find((x) => x.id === slot);
  // Rank by the displayed local time. Preserve explicitly linked choices.
  const sorted = [...table].sort(
    (a, b) => workRank(a.time) - workRank(b.time) || a.time.localeCompare(b.time),
  );
  const primary = sorted.filter((r) => workRank(r.time) < 2 || r.id === slot);
  const [more, setMore] = useState(false);
  const showAll = more || primary.length === sorted.length;
  const visible = showAll ? sorted : primary;
  // A city search or form keystroke should not reformat every class in the directory.
  const directory = useMemo(() => {
    const zones = new Map<string, Record<string, string>>();
    return markets.map(([region, places]) => ({
      region,
      places: places.map((place) => {
        const zone = cities[place];
        const times = workingSlots(place);
        if (!zones.has(zone)) {
          zones.set(zone, Object.fromEntries(
            times.map(({ id }) => [id, calendar(id, plan, zone).days]),
          ));
        }
        const weekdays = zones.get(zone)!;
        return { place, times: times.map((item) => ({ ...item, days: weekdays[item.id] })) };
      }),
    }));
  }, [plan]);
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
    setLocalZone(local);
  }, []);
  useEffect(() => {
    setMore(false);
    setTime("");
    setWanted([]);
  }, [city]);

  function select(next: Partial<ScheduleSelection>, jump = false) {
    const hash = jump ? "#schedule" : window.location.hash;
    const href = scheduleHref({ city, plan, slot, ...next }, window.location.search, hash);
    void navigate({ href, resetScroll: false, hashScrollIntoView: false });
    if (jump) document.getElementById("schedule")?.scrollIntoView({ block: "start" });
  }

  function followCity(
    e: MouseEvent<HTMLAnchorElement>,
    place: string,
    batch: ScheduleSelection["slot"],
  ) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    e.preventDefault();
    select({ city: place, slot: batch }, true);
  }
  return (
    <section
      id="start-live-online-yoga"
      className="yj-group scroll-mt-24 pb-10"
      data-metal={plan.label}
      aria-labelledby="group-heading"
    >
      <div className="container-luxe max-w-5xl">
        <div id="pricing" className="scroll-mt-24">
          <div className="yj-eyebrow">Memberships</div>
          <h2 id="group-heading" className={h}>
            Pick your plan
          </h2>
          <p className={"mb-4 " + muted}>
            Start with 2 or 4 classes a week. Prices are per person for the full plan.
          </p>
          {open.length > 0 && (
            <a className="mb-4 inline-block font-semibold underline underline-offset-4" href="#local-guide">
              Compare local times by country and city
            </a>
          )}
          <GroupPlans selected={plan} onSelect={(plan) => select({ plan })} />
          <div id="plan-summary" className="yj-tier-panel mt-4 p-4 sm:p-5">
            <div role="status" aria-atomic="true">
              <h3 className={"font-semibold text-lg " + accent}>
                {plan.label} · {groupDescription(plan)}
              </h3>
              <p className="my-2">{benefits[plan.id]}</p>
              <p className={"yj-tier-muted " + muted}>
                {plan.classes / plan.weeks} classes a week · {cost(plan)} total per person · US$
                {(plan.priceUSD / plan.classes).toFixed(2)} per class
                {plan.months ? ` · ${plan.weeks} teaching weeks` : ""}
              </p>
            </div>
            <p className={"yj-tier-muted " + muted}>
              No automatic renewal. No card needed for the trial.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-x-5">
              <a className="btn-gold" href="#schedule">
                See local times ↓
              </a>
              <a href="#curriculum" className="py-3 underline underline-offset-4">
                Explore {plan.classes} classes ↓
              </a>
            </div>
            {plan.id === "essential8" && <BronzeRenewals />}
          </div>
        </div>
        <div id="schedule" className="mt-8 scroll-mt-24 border-t border-white/15 pt-6">
          <h2 className={h}>Choose your local time</h2>
          <div className="grid items-center gap-3 sm:grid-cols-2">
            <GroupCityPicker
              city={city}
              onChange={(nextCity) => {
                if (nextCity !== city)
                  select({ city: nextCity, slot: defaultSlot(nextCity, open) });
              }}
            />
            <p className={muted}>
              Search by city, state, province or country. Check the date and time in your city.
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
                    <option className="bg-card text-foreground" key={z} value={z}>
                      {z.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
          <p className="my-4 font-medium" role="status">
            {open.length ? "January 2027 starts · " : ""}
            {label} local time · {n} classes a week
          </p>
          <div className={"grid gap-3 " + (visible.length === 1 ? "max-w-md" : visible.length > 2 ? "grid-cols-2 lg:grid-cols-4" : "grid-cols-2")}>
            {visible.map((row) => (
              <button
                key={row.id}
                data-slot={row.id}
                type="button"
                aria-pressed={choice?.id === row.id}
                className={card + " flex flex-col items-stretch max-sm:p-2"}
                onClick={() => select({ slot: row.id })}
              >
                <span className={"block text-sm font-medium " + accent}>
                  {workRank(row.time) === 0
                    ? "Before work"
                    : workRank(row.time) === 1
                      ? "After work"
                      : Number(row.time.slice(0, 2)) < 5
                        ? "Overnight"
                        : Number(row.time.slice(0, 2)) < 12
                          ? "Morning"
                          : Number(row.time.slice(0, 2)) < 17
                            ? "Afternoon"
                            : "Evening"}{" "}
                  {row.id === choice?.id ? "✓" : ""}
                </span>
                <span className="my-1 block text-base sm:text-xl font-semibold">
                  {row.time}–{row.list[0].end}
                </span>
                <span className={"yj-day block " + muted}>{row.days.split(" ").join(" · ")}</span>
                <span className="mt-2 block text-sm">
                  Batch {row.id} · {row.list[0].at <= now ? "In progress since " : "Starts "}
                  {row.list[0].day} {row.list[0].date}
                </span>
              </button>
            ))}
          </div>
          {primary.length < sorted.length && (
            <button
              type="button"
              aria-expanded={more}
              onClick={() => setMore(!more)}
              className={"mr-5 mt-2 py-3 underline underline-offset-4 " + accent}
            >
              {more ? "Show fewer times" : "See all " + sorted.length + " times"}
            </button>
          )}
          {open.length > 0 && choice && (
            <button
              type="button"
              className={"mt-2 py-3 underline underline-offset-4 " + accent}
              onClick={() => select({ slot: "custom" })}
            >
              Suggest another time
            </button>
          )}
          {!primary.length && open.length > 0 && !showAll && (
            <p className="my-2 text-sm leading-relaxed" role="status">
              No class starts between 06:00 and 08:00 or 17:00 and 20:30 here.
              See all times above or suggest a time below.
            </p>
          )}
          {!choice && (
            <div className="my-3 rounded-xl bg-card p-4">
              <h3 className="font-semibold">Time preference only</h3>
              <p className={"mb-3 " + muted}>
                {open.length && city && !primary.length
                  ? "There are no before- or after-work starts in this city. "
                  : ""}
                Tell us when you would like to practise. We’ll contact you if a group opens. This
                does not reserve a place.
              </p>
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
                      className={card}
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
                    className={card}
                    onClick={() => setWanted(wanted.length === 7 ? [] : days)}
                    aria-pressed={wanted.length === 7}
                  >
                    All days
                  </button>
                </div>
              </fieldset>
              {!valid && (
                <p className="yj-accent mt-2 text-sm" role="status">
                  Choose your preferred time and at least one day. Check your city and time zone.
                </p>
              )}
            </div>
          )}
          <div className="yj-tier-panel mt-3 flex flex-wrap items-center justify-between gap-3 p-4">
            <div aria-live="polite">
              <p>
                {plan.label} · {plan.classes} classes · {cost(plan)} · {label}
              </p>
              <p className={accent}>
                {choice
                  ? "Batch " + choice.id + " · " + choice.days + " at " + choice.time
                  : "Preferred time · " + (time || "choose a time")}
              </p>
            </div>
            {valid ? (
              <a href="#group-request" className="btn-gold">
                {choice ? "Request my free class" : "Continue with this time"}
              </a>
            ) : (
              choice && (
                <p role="status" className={accent}>
                  Add a valid city and time zone to continue.
                </p>
              )
            )}
          </div>
        </div>
        {chosenZone === "Asia/Kolkata" && open.length > 0 && (
          <p className="mt-4 text-sm">
            <a className="underline underline-offset-4" href="/blog/live-online-yoga-class-times-india">
              Compare January class days and times in India
            </a>
          </p>
        )}
        <p className={"mt-4 " + muted}>
          <strong className={accent}>Missed your morning class?</strong> Ask to join a suitable
          evening group in the same four-week block. We’ll confirm a place if one is free.
        </p>
        <div id="curriculum" className="mt-10 scroll-mt-24">
          <p className="yj-plan-label mb-2">
            {plan.label} · {n} classes a week
          </p>
          <h2 className={h}>What will we practise in {plan.classes} classes?</h2>
          <p className={muted}>
            {plan.classes} classes over {plan.weeks} teaching weeks.{" "}
            {choice
              ? "Dates in " + label + " for the first four weeks."
              : "Sample sequence for a new group."}{" "}
            Select any class for details.
          </p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {[0, 1, 2, 3].map((w) => (
              <div key={w} className="yj-tier-inset rounded-2xl border p-4 sm:p-5">
                <h3 className={"mb-2 font-semibold " + accent}>
                  Week {w + 1} ·{" "}
                  {["Get moving", "Release desk tension", "Find balance", "Build a routine"][w]}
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
                  <div key={title} className="border-l-2 border-[var(--tier-edge)] pl-4">
                    <h4 className={accent}>
                      Weeks {i * 4 + 5}–{i * 4 + 8} · {title}
                    </h4>
                    <p className={muted}>{body}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <section className="yj-tier-inset mt-8 rounded-2xl border p-4 sm:p-6">
          <h2 className={h}>Inside a 60-minute class</h2>
          <div className="grid gap-x-6 sm:grid-cols-2">
            {classSteps.map(([time, title, desc]) => (
              <div className="border-t border-white/15 py-3" key={time}>
                <h3 className="font-semibold">
                  <span className={accent}>{time}</span> · {title}
                </h3>
                <p className={muted}>{desc}</p>
              </div>
            ))}
          </div>
          <details className="border-t border-white/15">
            <summary className={"cursor-pointer py-4 " + accent}>
              How can I track my progress?
            </summary>
            <p>
              Start with one personal goal. Each week, note which movements felt comfortable and
              when you needed guidance. Every two weeks, review the same supported movement with
              your teacher and choose one next step.
            </p>
            <p className={"mt-2 " + muted}>
              After class, tell your teacher how the pace felt. Was it too fast, just right or too
              slow? At the end of week four, decide whether to repeat a focus, try a new time or
              change your weekly routine. Renewal is your choice.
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
          <p className="yj-tier-panel mb-3 p-4">
            {plan.label} · {plan.classes} classes · {cost(plan)} · {label} ·{" "}
            {choice ? "Batch " + choice.id : "Time preference"} ·{" "}
            {request.group_days || "Choose days"} {request.group_time || "Choose a time"}
          </p>
          <p className={"mb-4 " + muted}>
            {choice
              ? "We’ll check the seat and confirm your first class on WhatsApp. Your request is free."
              : "This is a time preference. We’ll message you on WhatsApp if a group becomes available."}{" "}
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
                  className={card}
                  onClick={() => setInterest(t === interest ? undefined : t)}
                >
                  {t}
                </button>
              ))}
            </div>
          </details>
          {!valid && (
            <p role="status" className={accent}>
              Check your city and time zone
              {!choice ? " and choose a time and at least one day" : ""} above.{" "}
              <a href="#schedule" className="underline">
                Edit preferences
              </a>
            </p>
          )}

          <QuickEnquiryForm group={request} />
        </div>
        {open.length > 0 && (
          <section id="local-guide" className="yj-atlas scroll-mt-24">
            <p className="yj-eyebrow">January 2027 · Local start times</p>
            <h2 className={h}>Online yoga classes by city</h2>
            <p>
              Compare morning and evening groups for your working day. Select a time to check the
              first date and weekdays. All groups meet online in English.
            </p>
            <p>
              For two classes a week, choose Bronze and check both days in your city. A Friday
              evening in London can fall on Saturday morning in Sydney. If the times miss your
              working hours, <a href="/private-online-yoga#private-enquiry" className="underline">ask about a private class in your time zone</a>.
            </p>
            <p className="mt-2">
              <a href="/blog/live-online-yoga-class-times-india" className="underline underline-offset-4">
                India timetable in IST
              </a>{" · "}
              <a href="/blog/live-online-yoga-canadian-winter" className="underline underline-offset-4">
                Compare Canadian evening classes
              </a>{" · "}
              <a href="/blog/online-yoga-before-or-after-work" className="underline underline-offset-4">
                Check a class against your commute
              </a>{" · "}
              <a href="/vi/lop-yoga-online" lang="vi" className="underline underline-offset-4">
                Xem lịch học theo giờ Việt Nam
              </a>
            </p>
            {directory.map(({ region, places }) => (
              <details key={region} open={places.some(({ place }) => place === city)}>
                <summary>{region}</summary>
                <div className="yj-region">
                  {places.map(({ place, times }) => {
                    const starts = times.filter(({ id }) => open.includes(id));
                    return (
                      <div key={place}>
                        <strong>{place}</strong>
                        <span>
                          {starts.map((item) => (
                            <a
                              key={item.id}
                              href={scheduleHref({ city: place, slot: item.id, plan })}
                              onClick={(e) => followCity(e, place, item.id)}
                              aria-label={item.time + " · " + item.days + " in " + place + ", Batch " + item.id}
                            >
                              {item.time} · {item.days}
                            </a>
                          ))}
                          {starts.length < 2 && (
                            <a
                              href={scheduleHref({ city: place, slot: "custom", plan })}
                              onClick={(e) => followCity(e, place, "custom")}
                              aria-label={"Suggest time in " + place}
                            >
                              Suggest time
                            </a>
                          )}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </details>
            ))}
            <p className="mt-4">
              Times shown here start from 06:00 to 08:00 or 17:00 to 20:30. For other hours, select{" "}
              <a href="#schedule" className="underline">
                your city in the timetable
              </a>
              . Suggested times are requests, not confirmed classes.
            </p>
          </section>
        )}
      </div>
    </section>
  );
}
