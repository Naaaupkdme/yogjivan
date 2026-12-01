// One as-of date for pricing on server and client.
// The root route loader stamps `pricingAsOf` (server time during SSR, so the
// hydrated first render matches the server HTML). After mount the browser
// clock may only move the page FORWARD to regular prices (see
// resolvePricingPhase), and a timer flips it exactly at the offer end, so
// cached or long-open pages cannot keep showing an expired offer.
// There is deliberately no URL/preview date override.
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { DECEMBER_OFFER_END_UTC_MS, resolvePricingPhase, type PricingPhase } from "@/lib/facts/pricing";

const PricingAsOfContext = createContext<number | undefined>(undefined);

export function PricingAsOfProvider({ asOf, children }: { asOf: number; children: ReactNode }) {
  return <PricingAsOfContext.Provider value={asOf}>{children}</PricingAsOfContext.Provider>;
}

export function usePricingPhase(): PricingPhase {
  const ctx = useContext(PricingAsOfContext);
  const [serverAsOf] = useState(() => ctx ?? Date.now());
  const [clientNow, setClientNow] = useState<number | undefined>(undefined);
  useEffect(() => {
    const now = Date.now();
    setClientNow(now);
    if (now >= DECEMBER_OFFER_END_UTC_MS) return;
    const wait = Math.min(DECEMBER_OFFER_END_UTC_MS - now + 50, 2_147_483_000);
    const t = window.setTimeout(() => setClientNow(Date.now()), wait);
    return () => window.clearTimeout(t);
  }, []);
  return resolvePricingPhase(ctx ?? serverAsOf, clientNow);
}
