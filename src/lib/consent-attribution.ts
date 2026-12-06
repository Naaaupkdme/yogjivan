export const ATTRIBUTION_STORAGE_KEY = "yj.attribution.v1";
export const LEGACY_ATTRIBUTION_SESSION_KEY = "yj.attribution.session.v1";

export type AttributionConsent = {
  analytics: boolean;
  marketing: boolean;
  decided?: boolean;
};

export const ANALYTICS_URL_PARAMS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "utm_id",
  "placement",
  "keyword",
  "matchtype",
  "device",
  "market",
] as const;

export const MARKETING_URL_PARAMS = [
  "campaign_id",
  "adset_id",
  "ad_id",
  "gclid",
  "gbraid",
  "wbraid",
  "fbclid",
  "ttclid",
  "msclkid",
  "li_fat_id",
] as const;

export const ANALYTICS_ATTRIBUTION_KEYS = [
  ...ANALYTICS_URL_PARAMS,
  "referrer_host",
  "landing_path",
] as const;

export const MARKETING_ATTRIBUTION_KEYS = MARKETING_URL_PARAMS;

/**
 * Keeps only attribution fields permitted by the current consent decision.
 * Analytics params require analytics consent; advertising click & ad IDs require marketing consent.
 */
export function filterAttributionByConsent<T extends Record<string, unknown>>(
  raw: T | null | undefined,
  consent: AttributionConsent,
): Partial<T> {
  if (!raw || typeof raw !== "object") return {};
  const decided = consent.decided !== false;
  if (!decided || (!consent.analytics && !consent.marketing)) return {};

  const out: Record<string, unknown> = {};
  if (consent.analytics) {
    for (const k of ANALYTICS_ATTRIBUTION_KEYS) {
      if (typeof raw[k] === "string" && raw[k]) out[k] = raw[k];
    }
  }
  if (consent.marketing) {
    for (const k of MARKETING_ATTRIBUTION_KEYS) {
      if (typeof raw[k] === "string" && raw[k]) out[k] = raw[k];
    }
  }
  if (Object.keys(out).length === 0) return {};
  if (typeof raw.captured_at === "string" && raw.captured_at) {
    out.captured_at = raw.captured_at;
  }
  return out as Partial<T>;
}

export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;
export type RemoveStorageLike = Pick<Storage, "removeItem">;

export function safeLocalStorage(): StorageLike | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

export function safeSessionStorage(): RemoveStorageLike | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    return window.sessionStorage;
  } catch {
    return undefined;
  }
}

/** Immediately purges or strips unconsented identifiers from persisted storage. */
export function pruneStoredAttribution(
  localOrGetter: StorageLike | (() => StorageLike | undefined) | undefined,
  sessionOrGetter: RemoveStorageLike | (() => RemoveStorageLike | undefined) | undefined,
  consent: AttributionConsent,
) {
  try {
    const session = typeof sessionOrGetter === "function" ? sessionOrGetter() : sessionOrGetter;
    session?.removeItem?.(LEGACY_ATTRIBUTION_SESSION_KEY);
  } catch {
    /* ignore */
  }
  let local: StorageLike | undefined;
  try {
    local = typeof localOrGetter === "function" ? localOrGetter() : localOrGetter;
  } catch {
    return;
  }
  if (!local) return;
  const decided = consent.decided !== false;
  if (!decided || (!consent.analytics && !consent.marketing)) {
    try {
      local.removeItem?.(ATTRIBUTION_STORAGE_KEY);
    } catch {
      /* ignore */
    }
    return;
  }
  try {
    const raw = local.getItem(ATTRIBUTION_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const filtered = filterAttributionByConsent(parsed, { ...consent, decided: true });
    if (Object.keys(filtered).length === 0) {
      local.removeItem?.(ATTRIBUTION_STORAGE_KEY);
    } else {
      local.setItem(ATTRIBUTION_STORAGE_KEY, JSON.stringify(filtered));
    }
  } catch {
    try {
      local.removeItem?.(ATTRIBUTION_STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }
}
