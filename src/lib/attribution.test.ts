// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { writeConsent } from "./analytics";
import {
  SENSITIVE_HEALTH_LANDING_MASK,
  captureAttribution,
  leadAttributionMeta,
  onConsentAttributionSync,
  readAttribution,
} from "./attribution";

const FULL_CAMPAIGN_QUERY =
  "utm_source=meta&utm_medium=cpc&utm_campaign=yj_dec_audit&utm_content=reel1&fbclid=fb_123&gclid=gc_123&gbraid=gb_123&wbraid=wb_123&ttclid=tt_123&msclkid=ms_123&li_fat_id=li_123&campaign_id=cmp_1&adset_id=set_1&ad_id=ad_1";

describe("attribution strictly separates analytics params from marketing click IDs", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    window.history.replaceState({}, "", "/");
  });

  it("stores zero campaign identifiers pre-consent, then captures both classes on Accept All and preserves VI->EN first-touch", () => {
    window.history.replaceState({}, "", `/vi/yoga-1-kem-1-online?${FULL_CAMPAIGN_QUERY}`);

    expect(captureAttribution()).toEqual({});
    expect(window.localStorage.getItem("yj.attribution.v1")).toBeNull();
    expect(window.sessionStorage.getItem("yj.attribution.session.v1")).toBeNull();
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
    expect(readAttribution()).toEqual({});
    expect(leadAttributionMeta({ utm_source: "stale", fbclid: "fb_stale" }, true)).toEqual(
      expect.objectContaining({ utm_source: null, fbclid: null, gclid: null, landing_first_touch: null }),
    );

    const synced: ReturnType<typeof readAttribution>[] = [];
    const unsubscribe = onConsentAttributionSync((next) => synced.push(next));

    writeConsent({ analytics: true, marketing: true });
    const accepted = captureAttribution();
    expect(accepted.landing_path).toBe("/vi/yoga-1-kem-1-online");
    expect(accepted.utm_source).toBe("meta");
    expect(accepted.fbclid).toBe("fb_123");
    expect(accepted.gclid).toBe("gc_123");
    expect(accepted.campaign_id).toBe("cmp_1");
    expect(synced.at(-1)?.fbclid).toBe("fb_123");

    // Switching VI -> EN keeps first-touch analytics & marketing identifiers
    window.history.replaceState({}, "", "/private-online-yoga?utm_source=google&gclid=gc_new");
    const afterSwitch = captureAttribution();
    expect(afterSwitch.landing_path).toBe("/vi/yoga-1-kem-1-online");
    expect(afterSwitch.utm_source).toBe("meta");
    expect(afterSwitch.gclid).toBe("gc_123");

    unsubscribe();
  });

  it("analytics-only stores UTMs and blocks ALL advertising click & ad IDs across reload", () => {
    window.history.replaceState({}, "", `/vi/yoga-1-kem-1-online?${FULL_CAMPAIGN_QUERY}`);
    writeConsent({ analytics: true, marketing: false });

    const attr = captureAttribution();
    expect(attr.utm_source).toBe("meta");
    expect(attr.utm_campaign).toBe("yj_dec_audit");
    expect(attr.landing_path).toBe("/vi/yoga-1-kem-1-online");

    const stored = JSON.parse(window.localStorage.getItem("yj.attribution.v1") || "{}");
    for (const adKey of ["fbclid", "gclid", "gbraid", "wbraid", "ttclid", "msclkid", "li_fat_id", "campaign_id", "adset_id", "ad_id"] as const) {
      expect(attr[adKey]).toBeUndefined();
      expect(stored[adKey]).toBeUndefined();
    }

    const meta = leadAttributionMeta(attr, true);
    expect(meta.utm_source).toBe("meta");
    expect(meta.fbclid).toBeNull();
    expect(meta.gclid).toBeNull();
    expect(meta.campaign_id).toBeNull();

    // Reload on same URL must continue blocking click IDs
    expect(captureAttribution().fbclid).toBeUndefined();
    expect(readAttribution().gclid).toBeUndefined();
  });

  it("marketing-only stores advertising click IDs and blocks analytics UTMs, landing_path, and referrer_host", () => {
    window.history.replaceState({}, "", `/vi/yoga-1-kem-1-online?${FULL_CAMPAIGN_QUERY}`);
    writeConsent({ analytics: false, marketing: true });

    const attr = captureAttribution();
    expect(attr.fbclid).toBe("fb_123");
    expect(attr.gclid).toBe("gc_123");
    expect(attr.gbraid).toBe("gb_123");
    expect(attr.campaign_id).toBe("cmp_1");

    const stored = JSON.parse(window.localStorage.getItem("yj.attribution.v1") || "{}");
    for (const analyticsKey of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "landing_path", "referrer_host"] as const) {
      expect(attr[analyticsKey]).toBeUndefined();
      expect(stored[analyticsKey]).toBeUndefined();
    }

    const meta = leadAttributionMeta(attr, true);
    expect(meta.fbclid).toBe("fb_123");
    expect(meta.gclid).toBe("gc_123");
    expect(meta.utm_source).toBeNull();
    expect(meta.landing_first_touch).toBeNull();
  });

  it("partial withdrawal and re-reading at submit prevent stale state from reintroducing disallowed fields", () => {
    window.history.replaceState({}, "", `/vi/yoga-1-kem-1-online?${FULL_CAMPAIGN_QUERY}`);
    writeConsent({ analytics: true, marketing: true });
    const initialAccepted = captureAttribution();
    expect(initialAccepted.fbclid).toBe("fb_123");

    const synced: ReturnType<typeof readAttribution>[] = [];
    const unsubscribe = onConsentAttributionSync((next) => synced.push(next));

    try {
      // Withdraw marketing only while keeping analytics enabled
      writeConsent({ analytics: true, marketing: false });

      const storedAfterWithdraw = JSON.parse(window.localStorage.getItem("yj.attribution.v1") || "{}");
      expect(storedAfterWithdraw.utm_source).toBe("meta");
      expect(storedAfterWithdraw.landing_path).toBe("/vi/yoga-1-kem-1-online");
      expect(storedAfterWithdraw.fbclid).toBeUndefined();
      expect(storedAfterWithdraw.gclid).toBeUndefined();
      expect(storedAfterWithdraw.campaign_id).toBeUndefined();
      expect(synced.at(-1)?.utm_source).toBe("meta");
      expect(synced.at(-1)?.fbclid).toBeUndefined();

      // Even if a component passes stale initialAccepted state, submit-time consent re-read strips marketing IDs
      const staleAfterMarketingOff = leadAttributionMeta(initialAccepted, true);
      expect(staleAfterMarketingOff.utm_source).toBe("meta");
      expect(staleAfterMarketingOff.fbclid).toBeNull();
      expect(staleAfterMarketingOff.gclid).toBeNull();
      expect(staleAfterMarketingOff.campaign_id).toBeNull();

      // Direct storage consent withdrawal without waiting for React state sync strips all fields at submit time
      window.localStorage.setItem("yj_cookie_consent_v2", JSON.stringify({ analytics: false, marketing: false }));
      const staleAfterFullRevoke = leadAttributionMeta(initialAccepted, true);
      expect(staleAfterFullRevoke.utm_source).toBeNull();
      expect(staleAfterFullRevoke.fbclid).toBeNull();
      expect(staleAfterFullRevoke.landing_first_touch).toBeNull();

      // Reload on URL still bearing click IDs after marketing withdrawal must NOT re-capture any advertising ID
      writeConsent({ analytics: true, marketing: false });
      expect(captureAttribution().gclid).toBeUndefined();
      expect(readAttribution().fbclid).toBeUndefined();

      // Turning analytics OFF while turning marketing ON drops UTMs and captures only marketing IDs
      writeConsent({ analytics: false, marketing: true });
      const storedMarketing = JSON.parse(window.localStorage.getItem("yj.attribution.v1") || "{}");
      expect(storedMarketing.utm_source).toBeUndefined();
      expect(storedMarketing.landing_path).toBeUndefined();
      expect(storedMarketing.referrer_host).toBeUndefined();
      expect(storedMarketing.fbclid).toBe("fb_123");
      const freshAfterToggle = captureAttribution();
      expect(freshAfterToggle.utm_source).toBeUndefined();
      expect(freshAfterToggle.fbclid).toBe("fb_123");
      const staleAnalyticsNowRejected = leadAttributionMeta(initialAccepted, true);
      expect(staleAnalyticsNowRejected.utm_source).toBeNull();
      expect(staleAnalyticsNowRejected.fbclid).toBe("fb_123");
    } finally {
      unsubscribe();
    }

    // Without active capture listener, pruning UTMs leaves zero stale storage shell when no marketing keys existed
    window.localStorage.clear();
    window.history.replaceState({}, "", "/vi/yoga-1-kem-1-online?utm_source=meta");
    writeConsent({ analytics: true, marketing: false });
    expect(captureAttribution().utm_source).toBe("meta");
    writeConsent({ analytics: false, marketing: true });
    expect(window.localStorage.getItem("yj.attribution.v1")).toBeNull();
  });

  it("reject and full withdrawal remove storage completely and block future capture", () => {
    window.history.replaceState({}, "", `/vi/yoga-1-kem-1-online?${FULL_CAMPAIGN_QUERY}`);
    captureAttribution();
    writeConsent({ analytics: false, marketing: false });

    expect(window.localStorage.getItem("yj.attribution.v1")).toBeNull();
    expect(window.sessionStorage.getItem("yj.attribution.session.v1")).toBeNull();
    expect(readAttribution()).toEqual({});

    window.history.replaceState({}, "", "/private-online-yoga?utm_source=google&gclid=gc_after");
    expect(captureAttribution()).toEqual({});
    expect(readAttribution()).toEqual({});
  });

  it("masks sensitive health paths instead of storing condition URLs when analytics is enabled", () => {
    writeConsent({ analytics: true, marketing: false });
    window.history.replaceState({}, "", "/yoga-for-back-pain?utm_source=google&gclid=gc_health");
    const attr = captureAttribution();
    expect(attr.landing_path).toBe(SENSITIVE_HEALTH_LANDING_MASK);
    expect(attr.gclid).toBeUndefined();
  });

  it("never throws when window.localStorage and window.sessionStorage getters throw SecurityError", async () => {
    const origLocal = Object.getOwnPropertyDescriptor(window, "localStorage");
    const origSession = Object.getOwnPropertyDescriptor(window, "sessionStorage");
    const { getSessionId, saveState, clearState, emptyLeadState } = await import("./leads");
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get() {
        throw new DOMException("Blocked", "SecurityError");
      },
    });
    Object.defineProperty(window, "sessionStorage", {
      configurable: true,
      get() {
        throw new DOMException("Blocked", "SecurityError");
      },
    });
    try {
      window.history.replaceState({}, "", `/vi/yoga-1-kem-1-online?${FULL_CAMPAIGN_QUERY}`);
      expect(captureAttribution()).toEqual({});
      expect(readAttribution()).toEqual({});
      expect(leadAttributionMeta({ utm_source: "meta", fbclid: "fb_123" }, true)).toEqual(
        expect.objectContaining({ utm_source: null, fbclid: null }),
      );
      expect(() => writeConsent({ analytics: false, marketing: false })).not.toThrow();
      expect(() => writeConsent({ analytics: true, marketing: true })).not.toThrow();
      expect(typeof getSessionId()).toBe("string");
      expect(() => saveState(emptyLeadState)).not.toThrow();
      expect(() => clearState()).not.toThrow();
    } finally {
      if (origLocal) Object.defineProperty(window, "localStorage", origLocal);
      if (origSession) Object.defineProperty(window, "sessionStorage", origSession);
    }
  });
});
