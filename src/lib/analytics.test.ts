import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  initAnalytics,
  trackPageView,
  sanitizeLeadCategory,
  trackGenerateLead,
  type LeadProductCategory,
} from "./analytics";

describe("analytics - privacy-safe lead categorization", () => {
  const ALLOWED: Set<LeadProductCategory> = new Set([
    "studio",
    "online_group",
    "private_online",
    "general",
  ]);

  it("normalizes known product inputs into the 4 allowlisted categories", () => {
    expect(sanitizeLeadCategory("studio")).toBe("studio");
    expect(sanitizeLeadCategory("Studio Classes")).toBe("studio");
    expect(sanitizeLeadCategory("Hai Duong Studios")).toBe("studio");

    expect(sanitizeLeadCategory("online_group")).toBe("online_group");
    expect(sanitizeLeadCategory("Live online group classes")).toBe("online_group");
    expect(sanitizeLeadCategory("Online Classes")).toBe("online_group");

    expect(sanitizeLeadCategory("private_online")).toBe("private_online");
    expect(sanitizeLeadCategory("Private 1-on-1 online yoga")).toBe("private_online");
    expect(sanitizeLeadCategory("Private Session")).toBe("private_online");
    expect(sanitizeLeadCategory("Personalized Wellness Yoga")).toBe("private_online");

    expect(sanitizeLeadCategory("general")).toBe("general");
    expect(sanitizeLeadCategory("Corporate Wellness")).toBe("general");
    expect(sanitizeLeadCategory("Not sure yet")).toBe("general");
    expect(sanitizeLeadCategory("")).toBe("general");
    expect(sanitizeLeadCategory(null)).toBe("general");
    expect(sanitizeLeadCategory(undefined)).toBe("general");
  });

  it("never echoes sensitive health-goal or medical text into analytics categories", () => {
    // Health goals from BookOnlineYogaForm or free text
    const healthInputs = [
      "Back, neck or posture support",
      "Stress and sleep",
      "Knee rehabilitation and joint pain",
      "Severe lower back stiffness",
      "Mental anxiety and breathlessness",
      "Thyroid and PCOD support",
    ];

    for (const input of healthInputs) {
      const sanitized = sanitizeLeadCategory(input);
      expect(ALLOWED.has(sanitized)).toBe(true);
      // None of the sensitive words should ever be emitted
      expect(sanitized).toBe("general");
    }
  });

  it("never echoes contact details or PII into analytics categories", () => {
    const piiInputs = [
      "+84 782046066",
      "user@example.com",
      "John Doe",
      "My name is Sarah, please call me on 0912345678",
    ];

    for (const input of piiInputs) {
      const sanitized = sanitizeLeadCategory(input);
      expect(ALLOWED.has(sanitized)).toBe(true);
      expect(sanitized).toBe("general");
    }
  });

  describe("trackGenerateLead dispatch", () => {
    let mockGtag: any;
    let mockFbq: any;

    beforeEach(() => {
      mockGtag = vi.fn();
      mockFbq = vi.fn();
      (globalThis as any).window = {
        location: { hostname: "www.yogjivan.com", pathname: "/test-path", search: "" },
        localStorage: {
          getItem: (key: string) => {
            if (key === "yj_cookie_consent_v2") {
              return JSON.stringify({ analytics: true, marketing: true });
            }
            return null;
          },
        },
        gtag: mockGtag,
        fbq: mockFbq,
      };
    });

    afterEach(() => {
      delete (globalThis as any).window;
    });

    it.each(["/auth", "/auth/callback", "/class-pass", "/class-pass/", "/CLASS-PASS/history"])(
      "keeps direct calls silent on %s even after consent",
      (path) => {
        window.location.pathname = path;
        initAnalytics();
        trackPageView();
        trackGenerateLead("online_group", "quick_enquiry", "example-id");
        expect(mockGtag).not.toHaveBeenCalled();
        expect(mockFbq).not.toHaveBeenCalled();
        window.location.pathname = "/online-yoga-classes";
        trackGenerateLead("online_group", "quick_enquiry", "example-id");
        expect(mockGtag).toHaveBeenCalledTimes(1);
        expect(mockFbq).toHaveBeenCalledTimes(1);
      },
    );

    it("emits strictly sanitized categories and leadEventId to GA4 and Meta", () => {
      const testEventId = "test-uuid-1234";

      trackGenerateLead("Live online group classes", "quick_enquiry", testEventId);

      expect(mockGtag).toHaveBeenCalledWith(
        "event",
        "generate_lead",
        expect.objectContaining({
          form_id: "quick_enquiry",
          service_category: "online_group",
          lead_event_id: testEventId,
          page_path: "/test-path",
        })
      );

      expect(mockFbq).toHaveBeenCalledWith(
        "track",
        "Lead",
        {},
        { eventID: testEventId }
      );
    });

    it("counts a receipt once while keeping the other service separate", () => {
      trackGenerateLead("online group", "group", "first", "online_group_inline");
      trackGenerateLead("online group", "group", "first", "online_group_inline");
      trackGenerateLead("private", "private", "second", "private_yoga_demo");
      expect(mockGtag.mock.calls.map((call: any[]) => call[2].lead_event_id)).toEqual(["first", "second"]);
      expect(mockFbq.mock.calls.map((call: any[]) => call[3].eventID)).toEqual(["first", "second"]);
    });

    it("keeps an accepted form successful when either or both tags fail", () => {
      mockGtag.mockImplementation(() => { throw new Error("GA blocked"); });
      expect(() => trackGenerateLead("private", "private", "id-a")).not.toThrow();
      expect(mockFbq).toHaveBeenCalledWith("track", "Lead", {}, { eventID: "id-a" });
      mockFbq.mockImplementation(() => { throw new Error("Meta blocked"); });
      expect(() => trackGenerateLead("private", "private", "id-b")).not.toThrow();
      expect(mockGtag).toHaveBeenCalledTimes(2);
    });

    it("suppresses raw health goal even if directly passed to trackGenerateLead", () => {
      trackGenerateLead("Back, neck or posture support", "book_online_yoga");

      expect(mockGtag).toHaveBeenCalledWith(
        "event",
        "generate_lead",
        expect.objectContaining({
          form_id: "book_online_yoga",
          service_category: "general",
        })
      );

      expect(mockFbq).toHaveBeenCalledWith(
        "track",
        "Lead",
        {}
      );
    });
  });

  describe("Meta Pixel compliance, host gating & consent lifecycle", () => {
    let mockGtag: any;
    let mockFbq: any;

    beforeEach(() => {
      mockGtag = vi.fn();
      mockFbq = vi.fn();
      (globalThis as any).document = {
        title: "Private Online Yoga",
        head: { appendChild: vi.fn() },
        querySelector: vi.fn(),
        createElement: vi.fn(() => ({ async: true, src: "" })),
        getElementsByTagName: vi.fn(() => [{ parentNode: { insertBefore: vi.fn() } }]),
      };
      (globalThis as any).window = {
        location: {
          pathname: "/private-online-yoga",
          search: "",
          href: "https://www.yogjivan.com/private-online-yoga",
          hostname: "www.yogjivan.com",
        },
        document: (globalThis as any).document,
        localStorage: {
          store: {} as Record<string, string>,
          getItem(k: string) { return this.store[k] ?? null; },
          setItem(k: string, v: string) { this.store[k] = v; },
        },
        dispatchEvent: vi.fn(),
        gtag: mockGtag,
        fbq: mockFbq,
      };
    });

    afterEach(() => {
      delete (globalThis as any).window;
      delete (globalThis as any).document;
    });

    it.each([
      ["private_online", "couples_yoga_enquiry", true],
      ["private_online", "family_yoga_enquiry", false],
      ["private_online", "parent_child_yoga_enquiry", false],
      ["private_online", "private_yoga_demo", true],
      ["private_online", "private_yoga_demo", false],
      ["online_group", "online_group_inline", true],
      ["online_group", "online_group_inline", false],
      ["online_group", "online_yoga_paid_landing", true],
      ["online_group", "online_yoga_paid_landing", false],
    ] as const)("tracks %s / %s with marketing consent %s", (category, funnel, marketing) => {
      window.localStorage.setItem("yj_cookie_consent_v2", JSON.stringify({ analytics: true, marketing }));
      const id = "test-" + funnel;
      trackGenerateLead(category, "quick_enquiry", id, funnel);
      expect(mockGtag).toHaveBeenCalledWith(
        "event", "generate_lead",
        expect.objectContaining({ funnel, service_category: category, lead_event_id: id }),
      );
      if (marketing) {
        expect(mockFbq).toHaveBeenCalledWith("track", "Lead", {}, { eventID: id });
      } else {
        expect(mockFbq).not.toHaveBeenCalled();
      }
    });

    it("omits unknown and mismatched funnels from GA4", () => {
      window.localStorage.setItem("yj_cookie_consent_v2", JSON.stringify({ analytics: true, marketing: false }));
      for (const value of ["family_yoga_enquiry", "free text", { name: "test" }]) {
        trackGenerateLead("online_group", "online_group_quick_enquiry", "test", value);
        const event = mockGtag.mock.calls.at(-1);
        expect(event?.[1]).toBe("generate_lead");
        expect(event?.[2]).not.toHaveProperty("funnel");
      }
      expect(mockFbq).not.toHaveBeenCalled();
    });

    it.each(["localhost", "127.0.0.1", "id-preview--x.lovable.app", "www.yogjivan.com.example.org"])(
      "keeps Google and Meta off %s even with an existing tag and consent",
      async (hostname) => {
        const analytics = await import("./analytics");
        analytics.resetMetaPageViewTracking();
        (window as any).location.hostname = hostname;
        expect(analytics.isPublicAnalyticsOrigin("https://" + hostname)).toBe(false);
        analytics.initAnalytics();
        analytics.applyConsent({ analytics: true, marketing: true });
        analytics.trackPageView();
        analytics.trackGenerateLead("online_group", "online_group_quick_enquiry", "test");
        expect(document.head.appendChild).not.toHaveBeenCalled();
        expect(mockGtag).not.toHaveBeenCalled();
        expect(mockFbq).not.toHaveBeenCalled();
      },
    );

    it("retains production GA with a single load and denied defaults", async () => {
      const analytics = await import("./analytics");
      analytics.resetMetaPageViewTracking();
      expect(analytics.isPublicAnalyticsOrigin("https://www.yogjivan.com")).toBe(true);
      expect(analytics.isPublicAnalyticsOrigin("null")).toBe(false);
      analytics.initAnalytics();
      analytics.initAnalytics();
      expect(document.head.appendChild).toHaveBeenCalledTimes(1);
      expect(mockGtag).toHaveBeenCalledWith("consent", "default", expect.objectContaining({ analytics_storage: "denied" }));
      analytics.trackPageView();
      expect(mockGtag).toHaveBeenCalledWith("event", "page_view", expect.any(Object));
    });

    it("verifies approved production hosts vs localhost/preview domains", async () => {
      const { isMetaAllowedHost } = await import("./analytics");
      expect(isMetaAllowedHost("yogjivan.com")).toBe(true);
      expect(isMetaAllowedHost("www.yogjivan.com")).toBe(true);
      expect(isMetaAllowedHost("yogjivan.in")).toBe(true);
      expect(isMetaAllowedHost("www.yogjivan.in")).toBe(true);

      // Dev and preview hosts strictly unapproved to stop real pixel beacons
      expect(isMetaAllowedHost("localhost")).toBe(false);
      expect(isMetaAllowedHost("127.0.0.1")).toBe(false);
      expect(isMetaAllowedHost("id-preview--fb15e133.lovable.app")).toBe(false);
      expect(isMetaAllowedHost("something.lovableproject.com")).toBe(false);
    });

    it("identifies sensitive health routes to protect against health-association flags", async () => {
      const { isSensitiveHealthPath } = await import("./analytics");
      expect(isSensitiveHealthPath("/yoga-for-back-pain")).toBe(true);
      expect(isSensitiveHealthPath("/yoga-for-pcod")).toBe(true);
      expect(isSensitiveHealthPath("/yoga-for-thyroid")).toBe(true);
      expect(isSensitiveHealthPath("/yoga-for-stress")).toBe(true);
      expect(isSensitiveHealthPath("/period-safe-yoga")).toBe(true);

      expect(isSensitiveHealthPath("/")).toBe(false);
      expect(isSensitiveHealthPath("/private-online-yoga")).toBe(false);
      expect(isSensitiveHealthPath("/online-yoga-classes")).toBe(false);
      expect(isSensitiveHealthPath("/contact")).toBe(false);
    });

    it.each(["/private-online-yoga", "/online-yoga-classes", "/book-online-yoga/", "/contact", "/", "/online-couples-yoga", "/online-family-yoga", "/vi/lop-yoga-online", "/vi/yoga-1-kem-1-online"])(
      "pairs ViewContent with the first permitted PageView on %s", async (route) => {
        const api = await import("./analytics");
        api.resetMetaPageViewTracking();
        window.location.pathname = route;
        api.trackPageView();
        expect(mockFbq).not.toHaveBeenCalled();
        const granted = { analytics: true, marketing: true };
        window.localStorage.setItem("yj_cookie_consent_v2", JSON.stringify(granted));
        api.applyConsent(granted);
        api.applyConsent(granted);
        const hits = mockFbq.mock.calls.filter((c: any[]) => c[0] === "track");
        expect(hits).toEqual([["track", "PageView"], ["track", "ViewContent", {}]]);
        expect(mockGtag.mock.calls.filter((c: any[]) => c[1] === "page_view")).toHaveLength(1);
      }
    );

    it("leaves editor QA out of both providers across SPA navigation", async () => {
      const api = await import("./analytics");
      api.resetMetaPageViewTracking();
      window.location.search = "?utm_source=yogjivan_qa";
      const granted = { analytics: true, marketing: true };
      window.localStorage.setItem("yj_cookie_consent_v2", JSON.stringify(granted));
      api.initAnalytics();
      api.applyConsent(granted);
      api.trackPageView();
      window.location.search = "";
      api.trackPageView();
      api.trackGenerateLead("private", "private", "qa");
      expect(document.head.appendChild).not.toHaveBeenCalled();
      expect(mockGtag).not.toHaveBeenCalled();
      expect(mockFbq).not.toHaveBeenCalled();
    });

    it("revokes an initialized pixel once and restores it only with permission", async () => {
      const api = await import("./analytics");
      api.resetMetaPageViewTracking();
      window.location.pathname = "/online-family-yoga";
      for (const marketing of [true, false, false, true]) {
        const choice = { analytics: true, marketing };
        window.localStorage.setItem("yj_cookie_consent_v2", JSON.stringify(choice));
        api.applyConsent(choice);
      }
      expect(mockFbq.mock.calls.filter((c: unknown[]) => c[0] === "consent")).toEqual([
        ["consent", "revoke"], ["consent", "grant"],
      ]);
    });

    it.each([
      ["book_online_yoga", "group"], ["online_group_quick_enquiry", "group"],
      ["shared_yoga_couples", "couples"], ["shared_yoga_family", "family"],
      ["shared_yoga_parent_child", "parent_child"], ["private_yoga_enquiry", "private"],
      ["other", undefined],
    ])("attributes a booking only by known form name %s", async (form, format) => {
      const api = await import("./analytics");
      window.location.pathname = "/programs";
      api.gaEvent("booking_form_start", { form_id: form! });
      expect(mockGtag.mock.calls.at(-1)?.[2].class_format).toBe(format);
    });

    it("does not add ViewContent on unrelated pages or reuse health-page traffic", async () => {
      const api = await import("./analytics");
      api.resetMetaPageViewTracking();
      window.localStorage.setItem("yj_cookie_consent_v2", JSON.stringify({ analytics: true, marketing: true }));
      window.location.pathname = "/about";
      api.trackPageView();
      window.location.pathname = "/yoga-for-thyroid";
      api.emitMetaPageView("/contact");
      expect(mockFbq.mock.calls.filter((c: any[]) => c[0] === "track")).toEqual([["track", "PageView"]]);
    });

    it("reproduces consent denied -> marketing granted: emits missed Meta PageView without duplicating GA", async () => {
      const { applyConsent, trackPageView, resetMetaPageViewTracking } = await import("./analytics");
      resetMetaPageViewTracking();

      // 1. Initial page load with consent denied
      window.localStorage.setItem("yj_cookie_consent_v2", JSON.stringify({ analytics: false, marketing: false }));
      trackPageView();

      // GA fired in restricted mode; Meta did NOT fire because marketing consent was false
      expect(mockGtag).toHaveBeenCalledWith("event", "page_view", expect.objectContaining({ page_path: "/private-online-yoga" }));
      expect(mockFbq).not.toHaveBeenCalled();

      mockGtag.mockClear();
      mockFbq.mockClear();

      // 2. User grants marketing consent on the same route
      window.localStorage.setItem("yj_cookie_consent_v2", JSON.stringify({ analytics: true, marketing: true }));
      applyConsent({ analytics: true, marketing: true });

      // Meta PageView is emitted for current route
      expect(mockFbq).toHaveBeenCalledWith("track", "PageView");
      // GA page_view is NOT duplicated
      expect(mockGtag).not.toHaveBeenCalledWith("event", "page_view", expect.anything());

      mockFbq.mockClear();

      // 3. Repeated consent saves on the same route do NOT emit duplicate Meta PageView
      applyConsent({ analytics: true, marketing: true });
      expect(mockFbq).not.toHaveBeenCalled();
    });

    it("suppresses Meta events on sensitive health routes even with marketing consent granted", async () => {
      const { metaEvent, resetMetaPageViewTracking } = await import("./analytics");
      resetMetaPageViewTracking();

      window.localStorage.setItem("yj_cookie_consent_v2", JSON.stringify({ analytics: true, marketing: true }));
      (window as any).location.pathname = "/yoga-for-back-pain";

      metaEvent("ViewContent", { content_name: "Back Pain" });
      expect(mockFbq).not.toHaveBeenCalled();
    });

    it("sets autoConfig=false before init exactly once (Manual Only mode)", async () => {
      const { applyConsent, trackPageView, resetMetaPageViewTracking } = await import("./analytics");
      resetMetaPageViewTracking();
      window.localStorage.setItem("yj_cookie_consent_v2", JSON.stringify({ analytics: true, marketing: true }));
      trackPageView();
      applyConsent({ analytics: true, marketing: true });
      (window as any).location.pathname = "/online-yoga-classes";
      trackPageView();
      const calls = mockFbq.mock.calls.map((c: unknown[]) => c.slice(0, 2).join(":"));
      const setIdx = calls.indexOf("set:autoConfig");
      const initIdx = calls.indexOf("init:1752860699056785");
      expect(mockFbq.mock.calls[setIdx]).toEqual(["set", "autoConfig", false, "1752860699056785"]);
      expect(setIdx).toBeGreaterThanOrEqual(0);
      expect(setIdx).toBeLessThan(initIdx);
      expect(calls.filter((c: string) => c === "set:autoConfig")).toHaveLength(1);
      expect(calls.filter((c: string) => c.startsWith("init:"))).toHaveLength(1);
    });

    it("does not set autoConfig or init without marketing consent or on preview host", async () => {
      const { trackPageView, resetMetaPageViewTracking } = await import("./analytics");
      resetMetaPageViewTracking();
      window.localStorage.setItem("yj_cookie_consent_v2", JSON.stringify({ analytics: true, marketing: false }));
      trackPageView();
      (window as any).location.hostname = "id-preview--x.lovable.app";
      window.localStorage.setItem("yj_cookie_consent_v2", JSON.stringify({ analytics: true, marketing: true }));
      trackPageView();
      expect(mockFbq).not.toHaveBeenCalled();
    });

    it("one Meta PageView per distinct pathname+search within a document; repeats and consent re-saves add none", async () => {
      const { trackPageView, applyConsent, resetMetaPageViewTracking } = await import("./analytics");
      resetMetaPageViewTracking();
      window.localStorage.setItem("yj_cookie_consent_v2", JSON.stringify({ analytics: true, marketing: true }));
      const loc = (window as any).location;
      trackPageView(); trackPageView();
      applyConsent({ analytics: true, marketing: true });
      loc.pathname = "/online-yoga-classes"; trackPageView(); trackPageView();
      loc.search = "?a=1"; trackPageView();
      const pv = mockFbq.mock.calls.filter((c: unknown[]) => c[0] === "track" && c[1] === "PageView");
      expect(pv).toHaveLength(3);
      expect(mockFbq.mock.calls.filter((c: unknown[]) => c[0] === "init")).toHaveLength(1);
    });

    it("must not bootstrap production Pixel on a sensitive first landing", async () => {
      const { initAnalytics, resetMetaPageViewTracking } = await import("./analytics");
      resetMetaPageViewTracking();
      const insertScript = vi.fn();
      (globalThis as any).document.getElementsByTagName = vi.fn(() => [{ parentNode: { insertBefore: insertScript } }]);
      (window as any).location.pathname = "/yoga-for-back-pain";
      window.localStorage.setItem("yj_cookie_consent_v2", JSON.stringify({ analytics: true, marketing: true }));
      delete (window as any).fbq;

      initAnalytics();
      expect(insertScript).not.toHaveBeenCalled();
    });

    it("must block dispatch on preview even if fbq already exists", async () => {
      const { metaEvent, resetMetaPageViewTracking } = await import("./analytics");
      resetMetaPageViewTracking();
      (window as any).location.hostname = "example.lovable.app";
      window.localStorage.setItem("yj_cookie_consent_v2", JSON.stringify({ analytics: true, marketing: true }));

      metaEvent("Lead", { content_category: "private_online" });
      expect(mockFbq).not.toHaveBeenCalled();
    });

    it("verifies complete GA/Meta lifecycle semantics across consent changes and SPA navigation", async () => {
      const { applyConsent, trackPageView, metaEvent, resetMetaPageViewTracking } = await import("./analytics");
      resetMetaPageViewTracking();

      // 1. First visit with denied consent
      window.localStorage.setItem("yj_cookie_consent_v2", JSON.stringify({ analytics: false, marketing: false }));
      (window as any).location.pathname = "/private-online-yoga";
      trackPageView();

      // GA fires cookieless modelled page_view; Meta does not fire
      expect(mockGtag).toHaveBeenCalledWith("event", "page_view", expect.objectContaining({ page_path: "/private-online-yoga" }));
      expect(mockFbq).not.toHaveBeenCalled();

      mockGtag.mockClear();
      mockFbq.mockClear();

      // 2. Grant on same route
      window.localStorage.setItem("yj_cookie_consent_v2", JSON.stringify({ analytics: true, marketing: true }));
      applyConsent({ analytics: true, marketing: true });

      expect(mockFbq).toHaveBeenCalledWith("track", "PageView");
      expect(mockGtag).not.toHaveBeenCalledWith("event", "page_view", expect.anything());

      mockFbq.mockClear();

      // 3. Repeated grant on same route is idempotent
      applyConsent({ analytics: true, marketing: true });
      expect(mockFbq).not.toHaveBeenCalled();

      // 4. Navigation to permitted route (/online-yoga-classes)
      (window as any).location.pathname = "/online-yoga-classes";
      trackPageView();
      expect(mockGtag).toHaveBeenCalledWith("event", "page_view", expect.objectContaining({ page_path: "/online-yoga-classes" }));
      expect(mockFbq).toHaveBeenCalledWith("track", "PageView");

      mockGtag.mockClear();
      mockFbq.mockClear();

      // 5. Navigation to sensitive route (/yoga-for-back-pain)
      (window as any).location.pathname = "/yoga-for-back-pain";
      trackPageView();
      expect(mockGtag).toHaveBeenCalledWith("event", "page_view", expect.objectContaining({ page_path: "/yoga-for-back-pain" }));
      // Meta PageView and metaEvent are strictly SUPPRESSED on sensitive route
      expect(mockFbq).not.toHaveBeenCalled();
      metaEvent("ViewContent", { content_name: "Back pain" });
      expect(mockFbq).not.toHaveBeenCalled();

      mockGtag.mockClear();
      mockFbq.mockClear();

      // 6. Navigation back to permitted route (/contact)
      (window as any).location.pathname = "/contact";
      trackPageView();
      expect(mockGtag).toHaveBeenCalledWith("event", "page_view", expect.objectContaining({ page_path: "/contact" }));
      expect(mockFbq).toHaveBeenCalledWith("track", "PageView");

      mockFbq.mockClear();

      // 7. Revoke consent
      window.localStorage.setItem("yj_cookie_consent_v2", JSON.stringify({ analytics: true, marketing: false }));
      applyConsent({ analytics: true, marketing: false });

      metaEvent("Lead", { content_category: "contact" });
      expect(mockFbq.mock.calls).toEqual([["consent", "revoke"]]);

      // 8. Regrant consent
      window.localStorage.setItem("yj_cookie_consent_v2", JSON.stringify({ analytics: true, marketing: true }));
      applyConsent({ analytics: true, marketing: true });
      expect(mockFbq).toHaveBeenCalledWith("track", "PageView");
    });
  });
});

describe("Meta data minimisation", () => {
  afterEach(() => { delete (globalThis as any).window; });
  it("ViewContent and Lead send no custom parameters even if passed", async () => {
    const fbq = vi.fn();
    const store: Record<string, string> = { yj_cookie_consent_v2: JSON.stringify({ analytics: true, marketing: true }) };
    (globalThis as any).window = {
      location: { pathname: "/private-online-yoga", search: "", href: "https://www.yogjivan.com/private-online-yoga", hostname: "www.yogjivan.com" },
      localStorage: { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; } },
      dispatchEvent: vi.fn(), fbq,
    };
    const { metaEvent } = await import("./analytics");
    metaEvent("ViewContent", { content_name: "Private Online Yoga", content_category: "Private Sessions" });
    metaEvent("Lead", { content_category: "private_online" }, "evt-1");
    expect(fbq).toHaveBeenCalledTimes(2);
    expect(fbq.mock.calls[0]).toEqual(["track", "ViewContent", {}]);
    expect(fbq.mock.calls[1]).toEqual(["track", "Lead", {}, { eventID: "evt-1" }]);
  });
  it("only configured event names exist", async () => {
    const { META_EVENTS } = await import("./analytics");
    expect([...META_EVENTS]).toEqual(["PageView", "ViewContent", "Contact", "Lead"]);
  });
});
