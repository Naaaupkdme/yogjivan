// One as-of date for pricing on server and client.
// The root route loader stamps `pricingAsOf` (server time during SSR, so the
// hydrated first render matches the server HTML). After mount the browser
// clock may only move the page FORWARD to regular prices (see
// resolvePricingPhase), and a timer flips it exactly at the offer end, so
// cached or long-open pages cannot keep showing an expired offer.
// There is deliberately no URL/preview date override.
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { sharedPhaseAt, SHARED_OFFER_END, type SharedPhase, DECEMBER_OFFER_END_UTC_MS, pricingPhaseAt, privatePhaseAt, PRIVATE_OFFER_END, type PricingPhase } from "@/lib/facts/pricing";

const PricingAsOfContext = createContext<number | undefined>(undefined);

export function PricingAsOfProvider({ asOf, children }: { asOf: number; children: ReactNode }) {
  return <PricingAsOfContext.Provider value={asOf}>{children}</PricingAsOfContext.Provider>;
}

/** Largest delay browsers honour for setTimeout; longer waits are re-armed. */
export const MAX_TIMER_MS = 2_147_483_000;

/** Delay until the next check, or null when the offer has already ended. */
export function nextCheckDelay(nowMs: number, endMs: number = DECEMBER_OFFER_END_UTC_MS): number | null {
  if (nowMs >= endMs) return null;
  return Math.min(endMs - nowMs + 50, MAX_TIMER_MS);
}

/**
 * Re-arming bounded timer: calls onTick at each wake-up and on tab
 * visibility/resume, rescheduling until the offer end has passed.
 */
export function scheduleOfferEnd(
  onTick: (nowMs: number) => void,
  deps: { now: () => number; setTimeout: (cb: () => void, ms: number) => unknown; clearTimeout: (id: unknown) => void; doc?: Document; win?: Window },
  endMs: number = DECEMBER_OFFER_END_UTC_MS,
): () => void {
  let id: unknown;
  let stopped = false;
  const check = () => {
    if (stopped) return;
    deps.clearTimeout(id);
    const now = deps.now();
    onTick(now);
    const d = nextCheckDelay(now, endMs);
    if (d === null) return stop();
    id = deps.setTimeout(check, d);
  };
  const onVis = () => { if (!deps.doc || deps.doc.visibilityState === "visible") check(); };
  deps.doc?.addEventListener("visibilitychange", onVis);
  deps.win?.addEventListener("focus", onVis);
  deps.win?.addEventListener("pageshow", onVis);
  function stop() {
    stopped = true;
    deps.clearTimeout(id);
    deps.doc?.removeEventListener("visibilitychange", onVis);
    deps.win?.removeEventListener("focus", onVis);
    deps.win?.removeEventListener("pageshow", onVis);
  }
  check();
  return stop;
}

export function useOfferClock(endMs: number) {
  const ctx = useContext(PricingAsOfContext);
  const [serverAsOf] = useState(() => ctx ?? Date.now());
  const [clientNow, setClientNow] = useState<number | undefined>(undefined);
  useEffect(() => {
    return scheduleOfferEnd(setClientNow, {
      now: () => Date.now(),
      setTimeout: (cb, ms) => window.setTimeout(cb, ms),
      clearTimeout: (id) => window.clearTimeout(id as number),
      doc: document,
      win: window,
    }, endMs);
  }, [endMs]);
  return Math.max(ctx ?? serverAsOf, clientNow ?? -Infinity);
}

export function useSharedPhase(): SharedPhase {
  return sharedPhaseAt(useOfferClock(SHARED_OFFER_END));
}

export function usePricingPhase(): PricingPhase {
  return pricingPhaseAt(useOfferClock(DECEMBER_OFFER_END_UTC_MS));
}

export function usePrivatePhase() {
  const december = usePricingPhase();
  const phase = privatePhaseAt(useOfferClock(PRIVATE_OFFER_END));
  if (phase === "regular") return phase;
  return december === "december2026" ? december : "january2027";
}
