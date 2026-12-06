// Paid-traffic attribution capture.
//
// Strictly consent-gated by category:
// - NO campaign identifiers or attribution data are stored in localStorage or
//   sessionStorage before consent is granted.
// - Analytics consent (`utm_*`, placement, keyword, matchtype, device, market,
//   referrer_host, landing_path) is required for analytics parameters.
// - Marketing consent (`gclid`, `gbraid`, `wbraid`, `fbclid`, `ttclid`, `msclkid`,
//   `li_fat_id`, `campaign_id`, `adset_id`, `ad_id`) is required for advertising
//   click & ad identifiers, including when marketing is withdrawn while analytics
//   stays enabled.
// - Sensitive health routes are always masked.

import { CONSENT_EVENT, isSensitiveHealthPath, readConsent } from "@/lib/analytics";
import {
  ANALYTICS_URL_PARAMS,
  ATTRIBUTION_STORAGE_KEY,
  MARKETING_URL_PARAMS,
  filterAttributionByConsent,
  pruneStoredAttribution,
  safeLocalStorage,
  safeSessionStorage,
} from "@/lib/consent-attribution";

export const SENSITIVE_HEALTH_LANDING_MASK = "/(health-guide)";

export type Attribution = {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  utm_id?: string;
  campaign_id?: string;
  adset_id?: string;
  ad_id?: string;
  placement?: string;
  keyword?: string;
  matchtype?: string;
  device?: string;
  market?: string;
  gclid?: string;
  gbraid?: string;
  wbraid?: string;
  fbclid?: string;
  ttclid?: string;
  msclkid?: string;
  li_fat_id?: string;
  referrer_host?: string;
  landing_path?: string;
  captured_at?: string;
};

function clean(v: string | null): string | undefined {
  if (!v) return undefined;
  const t = v.trim().slice(0, 120);
  return t || undefined;
}

function clearAttributionStorage() {
  if (typeof window === "undefined") return;
  pruneStoredAttribution(safeLocalStorage, safeSessionStorage, {
    analytics: false,
    marketing: false,
    decided: true,
  });
}

function safeLandingPath(pathname: string): string {
  return isSensitiveHealthPath(pathname) ? SENSITIVE_HEALTH_LANDING_MASK : pathname;
}

/**
 * Reads campaign data from the current URL and stores ONLY the identifier classes
 * permitted by the visitor's active consent choices.
 */
export function captureAttribution(): Attribution {
  if (typeof window === "undefined") return {};
  const consent = readConsent();
  if (!consent.decided || (!consent.analytics && !consent.marketing)) {
    clearAttributionStorage();
    return {};
  }

  const existing = readAttribution();
  const url = new URL(window.location.href);
  const fresh: Attribution = {};
  if (consent.analytics) {
    for (const p of ANALYTICS_URL_PARAMS) {
      const v = clean(url.searchParams.get(p));
      if (v) fresh[p] = v;
    }
  }
  if (consent.marketing) {
    for (const p of MARKETING_URL_PARAMS) {
      const v = clean(url.searchParams.get(p));
      if (v) fresh[p] = v;
    }
  }

  const hasFresh = Object.keys(fresh).length > 0;
  const hasFirstTouch = Boolean(existing.captured_at);

  if (!hasFresh && hasFirstTouch) return existing;

  let referrer_host: string | undefined;
  if (consent.analytics) {
    try {
      if (document.referrer) {
        const r = new URL(document.referrer);
        if (r.host !== window.location.host) referrer_host = r.host.slice(0, 120);
      }
    } catch {
      /* ignore malformed referrer */
    }
  }

  const safePath = consent.analytics ? safeLandingPath(url.pathname) : undefined;
  // First touch wins field-by-field for permitted identifiers: existing values are never replaced.
  const candidate: Attribution = hasFirstTouch
    ? { ...fresh, ...existing }
    : {
        ...fresh,
        ...(referrer_host ? { referrer_host } : {}),
        ...(safePath ? { landing_path: safePath } : {}),
        captured_at: new Date().toISOString(),
      };
  if (hasFirstTouch) {
    if (consent.analytics) {
      if (existing.referrer_host ?? referrer_host) candidate.referrer_host = existing.referrer_host ?? referrer_host;
      if (existing.landing_path ?? safePath) candidate.landing_path = existing.landing_path ?? safePath;
    }
    candidate.captured_at = existing.captured_at;
  }

  const next = filterAttributionByConsent(candidate, consent) as Attribution;
  if (Object.keys(next).length === 0) {
    clearAttributionStorage();
    return {};
  }

  try {
    window.localStorage.setItem(ATTRIBUTION_STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable — attribution is best-effort */
  }
  return next;
}

/** Subscribes to consent grant / partial or full withdrawal so forms stay synchronized cleanly. */
export function onConsentAttributionSync(cb: (next: Attribution) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => cb(captureAttribution());
  window.addEventListener(CONSENT_EVENT, handler);
  return () => window.removeEventListener(CONSENT_EVENT, handler);
}

/**
 * Best-effort market hint for phone defaults, derived from the ?market= URL
 * parameter (highest priority) then the browser locale region. Returns a
 * lowercase ISO-3166 alpha-2 code, or undefined when nothing is reliable.
 */
export function detectMarket(attribution: Attribution = {}): string | undefined {
  if (typeof window === "undefined") return undefined;
  const fromUrl = clean(new URL(window.location.href).searchParams.get("market"));
  const raw = fromUrl ?? attribution.market;
  if (raw && /^[a-zA-Z]{2}$/.test(raw)) return raw.toLowerCase();

  const locales = [
    ...(navigator.languages ?? []),
    navigator.language,
  ].filter(Boolean) as string[];
  for (const l of locales) {
    const region = l.split("-")[1];
    if (region && /^[a-zA-Z]{2}$/.test(region)) return region.toLowerCase();
  }
  return undefined;
}


export function readAttribution(): Attribution {
  if (typeof window === "undefined") return {};
  const consent = readConsent();
  if (!consent.decided || (!consent.analytics && !consent.marketing)) return {};
  try {
    const persistent = window.localStorage.getItem(ATTRIBUTION_STORAGE_KEY);
    if (persistent) {
      return filterAttributionByConsent(JSON.parse(persistent) as Attribution, consent) as Attribution;
    }
  } catch {
    /* ignore */
  }
  return {};
}

/**
 * Returns nullable meta attribution fields aligned with lead intake contracts.
 * Re-reads active consent and storage right at submit time so stale React state
 * can never reintroduce revoked or unconsented identifiers.
 * `includeExtended` matches the full parameter set of Private & BookOnline forms.
 */
export function leadAttributionMeta(
  staleFallback: Attribution = {},
  includeExtended = false,
): Record<string, string | null> {
  let a: Attribution = {};
  if (typeof window !== "undefined") {
    const consent = readConsent();
    const fresh = readAttribution();
    a = filterAttributionByConsent({ ...staleFallback, ...fresh }, consent) as Attribution;
  }
  const core: Record<string, string | null> = {
    utm_source: a.utm_source ?? null,
    utm_medium: a.utm_medium ?? null,
    utm_campaign: a.utm_campaign ?? null,
    utm_term: a.utm_term ?? null,
    utm_content: a.utm_content ?? null,
    utm_id: a.utm_id ?? null,
    gclid: a.gclid ?? null,
    fbclid: a.fbclid ?? null,
    referrer_host: a.referrer_host ?? null,
    landing_first_touch: a.landing_path ?? null,
    first_touch_at: a.captured_at ?? null,
  };
  if (!includeExtended) return core;
  return {
    ...core,
    campaign_id: a.campaign_id ?? null,
    adset_id: a.adset_id ?? null,
    ad_id: a.ad_id ?? null,
    placement: a.placement ?? null,
    keyword: a.keyword ?? null,
    matchtype: a.matchtype ?? null,
    device: a.device ?? null,
    gbraid: a.gbraid ?? null,
    wbraid: a.wbraid ?? null,
    ttclid: a.ttclid ?? null,
    msclkid: a.msclkid ?? null,
    li_fat_id: a.li_fat_id ?? null,
  };
}

/** Coarse channel label, safe to send to analytics (never PII). */
export function channelOf(a: Attribution): string {
  if (a.gclid || a.utm_source === "google") return "google";
  if (a.fbclid || a.utm_source === "facebook" || a.utm_source === "meta") return "meta";
  if (a.utm_source) return a.utm_source;
  if (a.referrer_host) return "referral";
  return "direct";
}
