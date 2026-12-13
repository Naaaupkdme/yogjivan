import { useEffect, useState } from "react";
import { ONLINE_PLANS, groupDescription, type Plan } from "@/lib/facts/pricing";
import {
  calendar,
  cities,
  days,
  slots,
  recommended,
  cycleEnd,
  validChoice,
  type GroupChoice,
} from "@/lib/facts/group-schedule";
import { useOfferClock } from "@/lib/pricing/phase";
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
  ["Desk reset flow", "Link side bends and gentle turns with a seated breathing pause."],
  ["Yoga Nidra", "Unwind with shoulder movements and a guided body scan."],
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
const field =
  "mt-2 block min-h-12 w-full min-w-0 rounded-xl border border-white/25 bg-background p-3 text-base";
const card =
  "scroll-my-28 rounded-2xl border p-4 text-left transition-colors focus-visible:outline focus-visible:outline-offset-4 focus-visible:outline-[var(--gold)] ";
const style = (yes: boolean) =>
  card +
  (yes
    ? "border-[var(--gold)] bg-[color:var(--gold)]/10"
    : "border-white/20 hover:border-[var(--gold)]");
const gold = "text-[color:var(--gold)]";
const micro = "text-sm leading-relaxed text-muted-foreground";
const heading = "mt-3 mb-5 font-display text-3xl sm:text-4xl";
const citiesByName = Object.keys(cities).sort();
export function GroupSchedule() {
  const [city, setCity] = useState("Toronto");
  const [other, setOther] = useState("");
  const [zone, setZone] = useState("UTC");
  const [zones, setZones] = useState(["UTC"]);
  const [plan, setPlan] = useState<Plan>(ONLINE_PLANS[1]);
  const [slot, setSlot] = useState<GroupChoice["group_slot"]>("D");
  const [time, setTime] = useState("");
  const [wanted, setWanted] = useState<string[]>([]);
  const now = useOfferClock(cycleEnd);
  const ended = now >= cycleEnd;
  const chosenZone = cities[city] || zone;
  const cityName = city || other.trim();
  const selected = ended ? "custom" : slot;
  const main = recommended(city);
  const order = [...main, ...slots.filter((x) => !main.includes(x))];
  const table = order.map((id) => ({ id, ...calendar(id, plan, chosenZone) }));
  const choice = table.find((x) => x.id === selected);
  const request: GroupChoice = {
    group_cycle: choice ? "2027-01" : "future",
    group_city: cityName,
    group_zone: chosenZone,
    group_plan: plan.id,
    group_slot: selected,
    group_time: choice?.time ?? time,
    group_days: choice?.days ?? days.filter((d) => wanted.includes(d)).join(" "),
  };
  const valid = validChoice(request);
  const sample = (choice ?? table[0]).list;
  useEffect(() => {
    const local = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    const values =
      (Intl as typeof Intl & { supportedValuesOf?: (t: string) => string[] }).supportedValuesOf?.(
        "timeZone",
      ) || Object.values(cities);
    setZones([...new Set(["UTC", local, ...values])]);
    setZone(local);
    const params = new URLSearchParams(location.search);
    const requestedCity = params.get("city") || "";
    if (citiesByName.includes(requestedCity)) {
      const batch = slots.find((id) => id === params.get("batch"));
      setCity(requestedCity);
      setSlot(batch ?? recommended(requestedCity)[0] ?? "custom");
    }
  }, []);
  function changeCity(value: string) {
    setCity(value);
    setSlot(recommended(value)[0] || "custom");
    setTime("");
    setWanted([]);
  }
  return (
    <section
      className="section-tight scroll-mt-24"
      id="start-live-online-yoga"
      tabIndex={-1}
      aria-labelledby="group-heading"
    >
      <div className="container-luxe max-w-6xl">
        <div className="grid items-start gap-8 lg:grid-cols-2">
          <div id="schedule" className="min-w-0 scroll-mt-28">
            <span className={gold}>01 / Your local time</span>
            <h2 id="group-heading" className={heading}>
              {ended ? "Request the next group" : "Find your January 2027 class"}
            </h2>
            <label className="block">
              City
              <select className={field} value={city} onChange={(e) => changeCity(e.target.value)}>
                {citiesByName.map((c) => (
                  <option key={c}>{c}</option>
                ))}
                <option value="">Other city</option>
              </select>
            </label>
            {!city && (
              <>
                <label className="mt-3 block">
                  Your city
                  <input
                    className={field}
                    value={other}
                    maxLength={30}
                    onChange={(e) => setOther(e.target.value)}
                  />
                </label>
                <label className="mt-3 block">
                  Time zone
                  <select value={zone} className={field} onChange={(e) => setZone(e.target.value)}>
                    {zones.map((z) => (
                      <option key={z}>{z}</option>
                    ))}
                  </select>
                </label>
              </>
            )}
            <p className={"my-3 " + micro}>
              24-hour clock · {chosenZone.replaceAll("_", " ")} · 60 minutes
            </p>
            {!ended && (
              <>
                <p className={micro}>
                  Four groups start the week of 4 January. Your first local date appears below. If a
                  group has started, ask about the next available cycle.
                </p>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  {table.map((t) => (
                    <button
                      type="button"
                      key={t.id}
                      aria-pressed={selected === t.id}
                      className={style(t.id === selected)}
                      onClick={() => setSlot(t.id)}
                    >
                      <span className={gold}>Group {t.id}</span>
                      <span className="block text-lg font-semibold">
                        {t.time}–{t.list[0].end}
                      </span>
                      <span className="block text-sm">{t.days}</span>
                      <span className={micro}>
                        {t.list[0].date} – {t.list[t.list.length - 1].date}
                      </span>
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setSlot("custom")}
                  aria-pressed={!choice}
                  className={"mt-3 w-full " + style(!choice)}
                >
                  Suggest another time
                </button>
              </>
            )}
            {!choice && (
              <div className="mt-4">
                <label>
                  Preferred start time
                  <input
                    className={field}
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                  />
                </label>
                <fieldset className="mt-4">
                  <legend>Which days could work?</legend>
                  <div className="mt-2 grid grid-cols-4 gap-2">
                    {days.map((d) => (
                      <button
                        type="button"
                        key={d}
                        aria-pressed={wanted.includes(d)}
                        className={style(wanted.includes(d)) + " !px-1 !text-center !text-sm"}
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
                      className={style(wanted.length === 7) + " !px-0 !text-center !text-xs"}
                      type="button"
                      aria-pressed={wanted.length === 7}
                      onClick={() => setWanted(wanted.length === 7 ? [] : days)}
                    >
                      All days
                    </button>
                  </div>
                </fieldset>
                <p className={"mt-3 " + micro}>
                  We use requests to plan new groups. We’ll check with you before offering a
                  different time.
                </p>
              </div>
            )}
          </div>
          <div id="pricing" className="scroll-mt-28">
            <span className={gold}>02 / Choose a rhythm</span>
            <h2 className={heading}>How often would you like to practise?</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {ONLINE_PLANS.slice(0, 2).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={plan.id === p.id}
                  onClick={() => setPlan(p)}
                  className={style(plan.id === p.id)}
                >
                  <span className="flex justify-between gap-2 font-display text-xl sm:text-2xl lg:text-xl">
                    {p.label}
                    <span className={gold}>US${p.priceUSD}</span>
                  </span>
                  <span className="mt-2 block">
                    {groupDescription(p)} · {p.classes / 4} per week
                    <br />
                    US${(p.priceUSD / p.classes).toFixed(2)} per class
                  </span>
                  <span className={micro}>
                    {p.classes === 8
                      ? "Two steady days for a busy week."
                      : "Eight extra classes for US$10 more."}
                  </span>
                </button>
              ))}
            </div>
            <details className="mt-3 rounded-2xl border border-white/20 p-4">
              <summary className="cursor-pointer py-2">
                Longer Complete plans · 12 weeks, 6 or 12 months
              </summary>
              <div className="my-3 grid gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
                {ONLINE_PLANS.slice(2).map((p) => (
                  <button
                    className={style(plan.id === p.id)}
                    type="button"
                    aria-pressed={plan.id === p.id}
                    key={p.id}
                    onClick={() => setPlan(p)}
                  >
                    <span className={"block text-xl " + gold}>US${p.priceUSD} total</span>
                    {groupDescription(p)}
                    <span className={"block " + micro}>
                      {p.weeks} teaching weeks · save US$
                      {(p.classes / 16) * ONLINE_PLANS[1].priceUSD - p.priceUSD} vs consecutive
                      16-class packs
                    </span>
                  </button>
                ))}
              </div>
              <p className={micro}>
                Four classes per teaching week. First build a routine, then work on control and
                linking movements over weeks 5–12. Weeks 13–24 explore pace and independent
                practice. In the second half of the annual plan, revisit the same skills with new
                sequences and teacher feedback. Confirm breaks, local clock changes and future dates
                before paying.
              </p>
            </details>
            <p className={"mt-3 " + micro}>
              Prices per person in USD. One regular group, up to eight people. A request does not
              reserve a place or take payment.
            </p>
          </div>
        </div>
        <div id="group-request" className="mx-auto mt-10 max-w-3xl scroll-mt-28">
          <div className="min-w-0">
            <span className={gold}>03 / Check availability</span>
            <div role="status" className="my-4">
              <h2 className="font-display text-2xl">
                {plan.label} · {plan.classes} classes · US${plan.priceUSD}
              </h2>
              <p>
                {choice ? "Group " + choice.id : "Time request"} · {cityName} · {request.group_time}{" "}
                {request.group_days}
              </p>
              {!valid && (
                <p className={gold}>
                  Check your city, local start time and at least one day above.
                </p>
              )}
            </div>
            {choice && (
              <details className="mb-4 rounded-xl border border-white/20 px-4">
                <summary className="cursor-pointer py-4">
                  Check all {sample.length} dates in the first four weeks
                </summary>
                <ol className="grid grid-cols-2 gap-2 pb-4 sm:grid-cols-4">
                  {sample.map((l) => (
                    <li key={l.i}>
                      {l.day} {l.date}
                    </li>
                  ))}
                </ol>
              </details>
            )}
            <QuickEnquiryForm group={request} />
            <aside className="mt-6">
              <h3 className="font-display text-2xl">
                Who will teach {choice ? "Group " + choice.id : "my class"}?
              </h3>
              <p className={micro}>
                We’ll confirm the assigned Yog Jivan teacher, language and first class time with you
                before you join. Tell us if you need a particular language. Your teacher can see up
                to eight students on camera and give individual cues.
              </p>
              <a className="mt-2 inline-block underline" href="/about">
                Meet the team behind Yog Jivan
              </a>
            </aside>
          </div>
        </div>
        <div id="curriculum" className="mt-12 scroll-mt-28">
          <span className={gold}>Your first four weeks</span>
          <h2 className={heading}>What will we practise in {sample.length} classes?</h2>
          <p className={micro}>
            Each week builds on the last. Your teacher can offer a supported variation.{" "}
            {choice
              ? "Dates shown in " + chosenZone + " for January 2027."
              : "Sample sequence for your preferred schedule."}
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {["Set up", "Move with control", "Link movements", "Build your routine"].map(
              (label, i) => (
                <details open={i === 0} key={label} className="glass-luxe rounded-2xl p-5">
                  <summary className="cursor-pointer py-2 text-lg">
                    Week {i + 1} · {label}
                  </summary>
                  {sample
                    .filter((l) => Math.floor(l.i / 4) === i)
                    .map((l) => (
                      <div key={l.i} className="mt-4">
                        <h3 className={gold}>
                          {choice ? l.day + " " + l.date + " · " : ""}
                          {course[l.i][0]}
                        </h3>
                        <p className={micro}>{course[l.i][1]}</p>
                      </div>
                    ))}
                </details>
              ),
            )}
          </div>
        </div>
        <div className="mt-8 flex flex-wrap gap-5 text-sm underline">
          <a href="/blog/online-yoga-before-or-after-work">Before work or after work?</a>
          <a href="/blog/live-online-yoga-canadian-winter">Winter classes across Canada</a>
          <a href="/blog/virtual-chair-yoga-for-remote-teams">Yoga for hybrid teams</a>
        </div>
        {!ended && (
          <details className="mt-8">
            <summary className="cursor-pointer py-3">
              Before or after work? Compare January class times by city
            </summary>
            <p className="my-3">
              Toronto, Montréal and New York share 06:30 and 20:30 starts. A 06:30 class ends at
              07:30, leaving 90 minutes before a 09:00 shift. In London, Manchester and Birmingham,
              try 07:00 or 20:00.
            </p>
            <p>
              Sydney and Melbourne share 07:00 and 18:00. Brisbane has 06:00 and 17:00. The
              Australian morning group starts Tuesday 5 January, the same class as Monday evening in
              the UK. If you commute, include travel and changing time before choosing.
            </p>
            <p className="mt-3">
              Winnipeg and Chicago share a 19:30 option. In Calgary and Edmonton it starts at 18:30.
              That same class starts the next day at 07:00 in Delhi and Mumbai and 09:30 in Perth.
            </p>
            <p className="mt-3">
              Will the time change in March? January times apply to this cycle only. The US, UK and
              Australia change clocks on different dates. Check your follow-on schedule with the
              teacher before renewing.
            </p>
            <p className="mt-3">
              Looking for an evening class in Dubai or Doha? Suggest your local time above. For a
              team at work,{" "}
              <a className="underline" href="/corporate">
                ask about a corporate session
              </a>
              .
            </p>
          </details>
        )}
      </div>
    </section>
  );
}
