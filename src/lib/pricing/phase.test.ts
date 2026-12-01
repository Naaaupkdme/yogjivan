import { describe, it, expect } from "vitest";
import { MAX_TIMER_MS, nextCheckDelay, scheduleOfferEnd } from "./phase";
import { DECEMBER_OFFER_END_UTC_MS, pricingPhaseAt } from "@/lib/facts/pricing";

function fakeClock(start: number) {
  let now = start; const timers: { at: number; cb: () => void; id: number }[] = []; let n = 0;
  return {
    now: () => now,
    setTimeout: (cb: () => void, ms: number) => { const id = ++n; timers.push({ at: now + ms, cb, id }); return id; },
    clearTimeout: (id: unknown) => { const i = timers.findIndex((t) => t.id === id); if (i >= 0) timers.splice(i, 1); },
    pending: () => timers.length,
    runNext() { timers.sort((a, b) => a.at - b.at); const t = timers.shift()!; now = t.at; t.cb(); return t; },
    jump(ms: number) { now += ms; },
  };
}

describe("offer-end timer", () => {
  it("caps each wait at the browser maximum", () => {
    expect(nextCheckDelay(Date.UTC(2026, 11, 1) - 40 * 86_400_000)).toBe(MAX_TIMER_MS);
    expect(nextCheckDelay(DECEMBER_OFFER_END_UTC_MS - 1000)).toBe(1050);
    expect(nextCheckDelay(DECEMBER_OFFER_END_UTC_MS)).toBeNull();
  });

  it("re-arms past the cap and flips to regular at 2027-01-01T00:00:00Z", () => {
    const start = DECEMBER_OFFER_END_UTC_MS - 60 * 86_400_000; // longer than one capped wait
    const c = fakeClock(start); const ticks: number[] = [];
    scheduleOfferEnd((t) => ticks.push(t), c);
    expect(c.runNext().at - start).toBe(MAX_TIMER_MS);
    expect(c.pending()).toBe(1); // re-armed, not given up
    while (c.pending()) c.runNext();
    const last = ticks[ticks.length - 1]!;
    expect(last).toBeGreaterThanOrEqual(DECEMBER_OFFER_END_UTC_MS);
    expect(pricingPhaseAt(last)).toBe("regular");
    expect(pricingPhaseAt(ticks[ticks.length - 2]!)).toBe("december2026");
  });

  it("rechecks immediately when a sleeping tab becomes visible after the cutoff", () => {
    const c = fakeClock(DECEMBER_OFFER_END_UTC_MS - 86_400_000); const ticks: number[] = [];
    const doc = new EventTarget() as unknown as Document;
    Object.defineProperty(doc, "visibilityState", { value: "visible" });
    scheduleOfferEnd((t) => ticks.push(t), { ...c, doc });
    c.jump(2 * 86_400_000); // laptop slept; timer did not fire
    doc.dispatchEvent(new Event("visibilitychange"));
    expect(pricingPhaseAt(ticks[ticks.length - 1]!)).toBe("regular");
    expect(c.pending()).toBe(0);
  });
});
