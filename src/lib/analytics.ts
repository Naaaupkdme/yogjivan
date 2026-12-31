/**
 * Yog Jivan — analytics core.
 *
 * Google Advanced Consent Mode v2:
 *   - consent defaults (analytics_storage / ad_storage / ad_user_data /
 *     ad_personalization) are set to "denied" BEFORE gtag.js loads,
 *   - the Google tag then loads in restricted (cookieless) mode,
 *   - a consent "update" is pushed the moment the visitor decides.
 *
 * Meta Pixel is NOT covered by Google Consent Mode, so it is only injected
 * after marketing consent is granted, and every fbq() call is gated too.
 *
 * NEVER pass PII (name, phone, email, health notes, message body) to either
 * platform — only page context and generic category labels.
 */

import { pageViewKey } from "./group-navigation";
import { pruneStoredAttribution } from "@/lib/consent-attribution";

export const GA_MEASUREMENT_ID = "G-LFV05NVEJZ";
export const META_PIXEL_ID = "1752860699056785";

// Use only in a fresh, dedicated QA tab. This never changes a CRM record,
// consent choice, submission outcome or server-side validation.
export const QA_SOURCE = "yogjivan_qa";
const qaWindows = new WeakSet<Window>();
function isQaVisit(win: Window): boolean {
  if (qaWindows.has(win)) return true;
  if (new URLSearchParams(win.location?.search).get("utm_source") !== QA_SOURCE) return false;
  qaWindows.add(win);
  return true;
}

const STORAGE_KEY = "yj_cookie_consent_v2";
const LEGACY_KEY = "yj_cookie_consent";
export const CONSENT_EVENT = "yj:consent-changed";
export const OPEN_SETTINGS_EVENT = "yj:open-cookie-settings";

export type Consent = { analytics: boolean; marketing: boolean };
export type StoredConsent = Consent & { decided: boolean };

export const DENIED: Consent = { analytics: false, marketing: false };

type Gtag = (...args: unknown[]) => void;
type W = Window & {
  yjConsentDefaults?: boolean;
  dataLayer?: unknown[];
  gtag?: Gtag;
  fbq?: ((...args: unknown[]) => void) & { callMethod?: unknown; queue?: unknown[] };
  _fbq?: unknown;
};

function w(): W | null {
  return typeof window === "undefined" ? null : (window as unknown as W);
}

/* ------------------------------------------------------------------ consent */

export function readConsent(): StoredConsent {
  const win = w();
  if (!win) return { ...DENIED, decided: false };
  try {
    const raw = win.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Consent>;
      return {
        analytics: parsed.analytics === true,
        marketing: parsed.marketing === true,
        decided: true,
      };
    }
    // Migrate the old single accepted/rejected flag.
    const legacy = win.localStorage.getItem(LEGACY_KEY);
    if (legacy === "accepted") return { analytics: true, marketing: true, decided: true };
    if (legacy === "rejected") return { ...DENIED, decided: true };
  } catch {
    /* storage disabled — treat as undecided */
  }
  return { ...DENIED, decided: false };
}

export function writeConsent(next: Consent) {
  const win = w();
  if (!win) return;
  try {
    win.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    win.localStorage.setItem(LEGACY_KEY, next.analytics || next.marketing ? "accepted" : "rejected");
  } catch {
    /* storage disabled — the choice simply won't persist */
  }
  pruneStoredAttribution(
    () => win.localStorage,
    () => win.sessionStorage,
    { ...next, decided: true },
  );
  applyConsent(next);
  win.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: next }));
}

/** Backwards-compatible helper used by older components. */
export function getConsent(): "accepted" | "rejected" | null {
  const c = readConsent();
  if (!c.decided) return null;
  return c.analytics || c.marketing ? "accepted" : "rejected";
}

/* ------------------------------------------------------------------- google */

export const PUBLIC_ANALYTICS_HOSTS = new Set([
  "yogjivan.com",
  "www.yogjivan.com",
  "yogjivan.in",
  "www.yogjivan.in",
]);

export function isPublicAnalyticsHost(hostname: string): boolean {
  if (!hostname) return false;
  return PUBLIC_ANALYTICS_HOSTS.has(hostname.toLowerCase());
}

export function isPublicAnalyticsOrigin(origin: string): boolean {
  try {
    return isPublicAnalyticsHost(new URL(origin).hostname);
  } catch {
    return false;
  }
}

function ensureGtag(): Gtag {
  const win = w()!;
  win.dataLayer = win.dataLayer || [];
  if (!win.gtag) {
    win.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      win.dataLayer!.push(arguments);
    } as unknown as Gtag;
  }
  return win.gtag!;
}

export const CONSENT_DEFAULTS = {
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
  analytics_storage: "denied",
  functionality_storage: "granted",
  security_storage: "granted",
  wait_for_update: 500,
} as const;

// Guard direct calls as well as router effects during account transitions.
export function isAccountPath(path: string) {
  return /^\/(?:auth|class-pass)(?:[/?#]|$)/i.test(path);
}

let googleBooted = false;

/** Sets denied defaults, then loads gtag.js in restricted consent mode. */
export function bootGoogle() {
  const win = w();
  if (!win || isQaVisit(win) || isAccountPath(win.location?.pathname) || googleBooted || !isPublicAnalyticsHost(win.location?.hostname)) return;
  googleBooted = true;

  const gtag = ensureGtag();
  const stored = readConsent();

  // 1. Defaults — must be pushed BEFORE any config/event command.
  if (!win.yjConsentDefaults) {
    gtag("consent", "default", { ...CONSENT_DEFAULTS });
    win.yjConsentDefaults = true;
  }
  gtag("set", "ads_data_redaction", true);
  gtag("set", "url_passthrough", true);

  // 2. If the visitor already decided in a previous session, apply it now.
  if (stored.decided) pushConsentUpdate(stored);

  // 3. Load the Google tag (cookieless while denied).
  if (!document.querySelector(`script[src*="gtag/js?id=${GA_MEASUREMENT_ID}"]`)) {
    const s = document.createElement("script");
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
    document.head.appendChild(s);
  }

  gtag("js", new Date());
  // Route changes are tracked manually — never let the tag auto-send page_view.
  gtag("config", GA_MEASUREMENT_ID, { send_page_view: false, anonymize_ip: true });
}

function pushConsentUpdate(c: Consent) {
  const win = w();
  if (!win || isQaVisit(win) || !isPublicAnalyticsHost(win.location?.hostname ?? "")) return;
  const gtag = ensureGtag();
  gtag("consent", "update", {
    analytics_storage: c.analytics ? "granted" : "denied",
    ad_storage: c.marketing ? "granted" : "denied",
    ad_user_data: c.marketing ? "granted" : "denied",
    ad_personalization: c.marketing ? "granted" : "denied",
  });
}

/* --------------------------------------------------------------- meta pixel */

export const APPROVED_META_HOSTS = PUBLIC_ANALYTICS_HOSTS;
export const isMetaAllowedHost = isPublicAnalyticsHost;

// Also covers the teacher application, receipt and admin screens so candidate
// journeys never reach Meta.
export const SENSITIVE_HEALTH_PATH_RE =
  /^\/(yoga-for-(back-pain|pcod|thyroid|stress|weight-loss)|period-safe-yoga|careers(?:[/?#]|$)|admin(?:[/?#]|$))/i;

export function isSensitiveHealthPath(path: string): boolean {
  return isAccountPath(path) || SENSITIVE_HEALTH_PATH_RE.test(path);
}

let metaBooted = false;
let metaRevoked = false;
let lastMetaPageViewPath: string | null = null;

export function resetMetaPageViewTracking() {
  lastMetaPageViewPath = null;
  metaBooted = false;
  metaRevoked = false;
  googleBooted = false;
}

function bootMeta() {
  const win = w();
  if (!win || isQaVisit(win) || metaBooted) return;
  const host = win.location?.hostname || "";
  if (!isMetaAllowedHost(host)) {
    // Suppress real Meta network injection on non-approved hosts (localhost, preview domains).
    return;
  }
  if (!readConsent().marketing) {
    // Consent gate: do not inject script until marketing consent is granted.
    return;
  }
  const currentPath = pagePath();
  if (isSensitiveHealthPath(currentPath)) {
    // Suppress script injection on sensitive health landing routes.
    return;
  }
  metaBooted = true;
  /* eslint-disable */
  (function (f: any, b: any, e: string, v: string) {
    if (f.fbq) return;
    const n: any = (f.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
    });
    if (!f._fbq) f._fbq = n;
    n.push = n; n.loaded = true; n.version = "2.0"; n.queue = [];
    const t = b.createElement(e); t.async = true; t.src = v;
    const s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
  })(win, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
  /* eslint-enable */
  // Manual Only mode (documented Meta Pixel option): disable automatic
  // configuration (auto button-click / page-metadata collection). MUST run
  // before init. Data minimisation only; not a category workaround.
  win.fbq!("set", "autoConfig", false, META_PIXEL_ID);
  win.fbq!("init", META_PIXEL_ID);
}

const CONTENT_ROUTES = new Set([
  "/", "/online-yoga-classes", "/private-online-yoga", "/contact", "/book-online-yoga",
  "/online-couples-yoga", "/online-family-yoga", "/vi/lop-yoga-online", "/vi/yoga-1-kem-1-online",
]);

export function emitMetaPageView(pathOverride?: string) {
  const win = w();
  if (!win || isQaVisit(win)) return;
  const host = win.location?.hostname || "";
  if (!isMetaAllowedHost(host)) return;
  if (!readConsent().marketing) return;
  const path = pathOverride ?? pagePath();
  if (isSensitiveHealthPath(path) || isSensitiveHealthPath(pagePath())) return;
  if (!metaBooted) {
    bootMeta();
  }
  if (typeof win.fbq !== "function") return;
  if (metaRevoked) {
    win.fbq("consent", "grant");
    metaRevoked = false;
  }
  if (lastMetaPageViewPath === path) return;
  win.fbq("track", "PageView");
  lastMetaPageViewPath = path;
  // One path for an initial grant and an already-consented route change.
  const route = win.location.pathname.replace(/\/+$/, "") || "/";
  if (CONTENT_ROUTES.has(route)) metaEvent("ViewContent");
}

/** Applies a consent decision to both platforms. */
export function applyConsent(c: Consent) {
  const win = w();
  if (!win) return;
  bootGoogle();
  pushConsentUpdate(c);
  if (c.marketing) {
    const currentPath = pagePath();
    if (!isSensitiveHealthPath(currentPath)) {
      bootMeta();
      if (lastMetaPageViewPath !== currentPath) {
        emitMetaPageView(currentPath);
      }
    }
  } else {
    if (metaBooted && !metaRevoked && typeof win.fbq === "function") {
      win.fbq("consent", "revoke");
      metaRevoked = true;
    }
    lastMetaPageViewPath = null;
  }
}

/** Initialises measurement on first client render. */
export function initAnalytics() {
  const win = w();
  if (!win) return;
  bootGoogle();
  const stored = readConsent();
  if (stored.marketing) {
    const currentPath = pagePath();
    if (!isSensitiveHealthPath(currentPath)) {
      bootMeta();
    }
  }
}

/* ------------------------------------------------------------------- events */

export function pagePath(): string {
  if (typeof window === "undefined") return "/";
  // Internal navigation identity only. GA event paths are stripped below.
  return pageViewKey(window.location);
}

// Align plan clicks, starts and accepted requests without using form answers.
const FORM_FORMATS = new Map<string, string>([
  ["online_group_quick_enquiry", "group"],
  ["book_online_yoga", "group"],
  ["private_yoga_enquiry", "private"],
  ["shared_yoga_couples", "couples"],
  ["shared_yoga_family", "family"],
  ["shared_yoga_parent_child", "parent_child"],
]);

/** GA4 event. Safe while consent is denied (cookieless / modelled). */
export function gaEvent(name: string, params: Record<string, string | number | boolean> = {}) {
  const win = w();
  if (!win || isQaVisit(win) || !isPublicAnalyticsHost(win.location?.hostname) || typeof win.gtag !== "function") return;
  const pathname = win.location.pathname;
  if (isAccountPath(pathname) || /^\/admin(?:\/|$)/i.test(pathname)) return;
  if (/^\/careers(?:\/|$)/i.test(pathname) && !readConsent().analytics) return;
  // Never forward URL queries, OAuth fragments or referrer paths as event dimensions.
  let referrer = "";
  try {
    if (typeof document !== "undefined" && document.referrer) referrer = new URL(document.referrer).origin;
  } catch { /* A non-URL referrer is intentionally omitted. */ }
  const format = typeof params.form_id === "string" ? FORM_FORMATS.get(params.form_id) : undefined;
  win.gtag("event", name, {
    ...params,
    ...(format ? { class_format: format } : {}),
    page_path: pathname,
    page_location: (win.location.origin || "") + pathname,
    page_referrer: referrer,
  });
}

/**
 * Central Meta event configuration. The dataset category is set by the owner
 * in Meta Events Manager (currently None); this code never sets or relies on it.
 * Data minimisation: NO custom parameters are ever sent — no service labels,
 * categories, content names or free text. Only the event name, plus an
 * optional eventID in the fbq options argument for future deduplication.
 * Listing an event here does NOT mean Meta allows it; Meta's final event
 * eligibility for this dataset is still pending owner review.
 */
export const META_EVENTS = ["PageView", "ViewContent", "Contact", "Lead"] as const;
export type MetaEventName = (typeof META_EVENTS)[number];

/** Meta event — only fires on approved host, when marketing consent is granted, and on non-sensitive paths. */
export function metaEvent(
  name: MetaEventName,
  /** Ignored by design (kept for call-site compatibility); never sent to Meta. */
  _params?: Record<string, string | number>,
  /** Deduplication key, sent only in the fbq options argument. */
  eventId?: string,
) {
  const win = w();
  if (!win || isQaVisit(win)) return;
  if (!(META_EVENTS as readonly string[]).includes(name)) return;
  const host = win.location?.hostname || "";
  if (!isMetaAllowedHost(host)) return;
  if (!readConsent().marketing) return;
  const path = pagePath();
  if (isSensitiveHealthPath(path)) return;
  if (typeof win.fbq !== "function") return;
  if (eventId) win.fbq("track", name, {}, { eventID: eventId });
  else win.fbq("track", name, {});
}

export function trackPageView() {
  const win = w();
  if (!win) return;
  gaEvent("page_view", {
    page_title: typeof document !== "undefined" ? document.title : "",
  });
  if (readConsent().marketing) {
    const path = pagePath();
    if (!isSensitiveHealthPath(path)) {
      emitMetaPageView(path);
    }
  }
}

export type CtaEvent =
  | "class_plan_click"
  | "book_trial_click"
  | "shared_enquiry_click"
  | "whatsapp_click"
  | "zalo_click"
  | "phone_click"
  | "email_click";

/** Coarse device bucket — no fingerprinting, no PII. */
export function deviceType(): "mobile" | "tablet" | "desktop" {
  const win = w();
  if (!win) return "desktop";
  const ua = win.navigator?.userAgent || "";
  if (/iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua)) return "tablet";
  if (/Mobi|Android|iPhone|iPod|Windows Phone/i.test(ua)) return "mobile";
  return win.innerWidth < 768 ? "mobile" : win.innerWidth < 1024 ? "tablet" : "desktop";
}

/** Site UI language preference (EN/VI toggle), falling back to browser locale. */
export function languagePreference(): string {
  const win = w();
  if (!win) return "unknown";
  try {
    const saved = win.localStorage.getItem("yj_lang");
    if (saved === "EN" || saved === "VI") return saved.toLowerCase();
  } catch {
    /* storage disabled */
  }
  const nav = (win.navigator?.language || "").slice(0, 2).toLowerCase();
  return nav || "unknown";
}

// Only classify an explicit, local class CTA. Never forward the link or chat text.
const WHATSAPP_FORMATS = new Set(["private", "group", "couples", "family"]);
export function whatsappClassFormat(href: string, origin: string) {
  try {
    const url = new URL(href, origin);
    const choices = url.searchParams.getAll("i");
    if (url.origin === origin && url.pathname === "/go/whatsapp" &&
        choices.length === 1 && WHATSAPP_FORMATS.has(choices[0])) return choices[0];
  } catch { /* Keep unrecognized destinations unclassified. */ }
  return undefined;
}

export function trackCta(
  name: CtaEvent,
  ctaLocation: string,
  extra: Record<string, string> = {},
) {
  // Price comparisons, like booking-field interactions, require analytics opt-in.
  if (name === "class_plan_click" && !readConsent().analytics) return;
  gaEvent(name, {
    cta_location: ctaLocation,
    device_type: deviceType(),
    language_preference: languagePreference(),
    ...extra,
  });
}

/** Reusable for the future online-pricing page. */
export function trackPricingView(planGroup = "online") {
  gaEvent("pricing_view", { plan_group: planGroup });
}

const formStarted = new Set<string>();
const bookingForms = {
  private_online: "private_yoga_enquiry",
  online_group: "online_group_quick_enquiry",
} as const;

// A price comparison is interest only. Use fixed service names and discard URL data.
export function planDestination(url: URL, origin: string) {
  if (url.origin !== origin) return;
  const path = url.pathname.replace(/\/+$/, "") + url.hash;
  switch (path) {
    case "/private-online-yoga#private-plans": return "private";
    case "/online-couples-yoga#couples-plans": return "couples";
    case "/online-family-yoga#family-plans": return "family";
    case "/online-yoga-classes#pricing": return "group";
  }
}

export function bookingDestination(url: URL, origin: string) {
  if (url.origin !== origin) return;
  const path = url.pathname.replace(/\/+$/, "");
  if (path === "/online-couples-yoga" && url.hash === "#book-session") {
    return { form_id: "shared_yoga_couples", service_category: "private_online", destination_type: "form_anchor" };
  }
  if (path === "/online-family-yoga" && url.hash === "#plan-session") {
    return { form_id: "shared_yoga_family", service_category: "private_online", destination_type: "form_anchor" };
  }
  const category = path === "/private-online-yoga" && url.hash === "#private-enquiry"
    ? "private_online"
    : path === "/online-yoga-classes" && ["#schedule", "#group-request"].includes(url.hash)
      ? "online_group"
      : undefined;
  if (!category) return;
  return {
    form_id: bookingForms[category],
    service_category: category,
    destination_type: url.hash === "#schedule" ? "schedule" : "form_anchor",
  };
}

export function trackFormStart(formId: string) {
  const service = formId === "book_online_yoga"
    ? "online_group"
    : ["shared_yoga_couples", "shared_yoga_family", "shared_yoga_parent_child"].includes(formId)
      ? "private_online"
      : Object.entries(bookingForms).find(([, id]) => id === formId)?.[0];
  // GA4 Enhanced Measurement owns form_start. Our event counts changes to
  // booking fields separately from the focus-only legacy forms.
  if (!readConsent().analytics || typeof w()?.gtag !== "function") return;
  if (formStarted.has(formId)) return;
  if (service) {
    gaEvent("booking_form_start", { form_id: formId, service_category: service });
  } else if (formId === "smart_consultation") {
    gaEvent("enquiry_form_focus", { form_id: formId });
  } else {
    return;
  }
  formStarted.add(formId);
}

export type LeadProductCategory = "studio" | "online_group" | "private_online" | "general";

const ALLOWED_CATEGORIES: Set<LeadProductCategory> = new Set([
  "studio",
  "online_group",
  "private_online",
  "general",
]);

/**
 * Normalizes any category string into one of the four allowed, non-health
 * product categories before dispatching to analytics.
 * Protects against forwarding raw health goals, medical notes, or unreviewed text.
 */
export function sanitizeLeadCategory(category?: string | null): LeadProductCategory {
  if (!category) return "general";
  const normalized = category.trim().toLowerCase();
  if (ALLOWED_CATEGORIES.has(normalized as LeadProductCategory)) {
    return normalized as LeadProductCategory;
  }
  if (normalized.includes("studio") || normalized.includes("hai duong")) {
    return "studio";
  }
  if (
    normalized.includes("online group") ||
    normalized.includes("group") ||
    normalized.includes("online-yoga") ||
    normalized.includes("online class") ||
    normalized.includes("online classes") ||
    normalized.includes("live online")
  ) {
    return "online_group";
  }
  if (
    normalized.includes("private") ||
    normalized.includes("1-on-1") ||
    normalized.includes("personal")
  ) {
    return "private_online";
  }
  return "general";
}

const leadEvents = new WeakMap<Window, Set<string>>();

/**
 * Only ever call after a confirmed successful lead insert (result.outcome === 'accepted') + success state.
 * Emits ONLY an allowlisted LeadProductCategory to analytics.
 * `eventId` is a per-submission UUID stored with the lead so browser and future
 * server event deduplication can match on eventID.
 */
export function trackGenerateLead(serviceCategory: string, formId: string, eventId?: string, funnel?: unknown) {
  const safeCategory = sanitizeLeadCategory(serviceCategory);
  // Only named lead flows. Never forward notes, participants or language to GA4.
  const flow =
    formId === "smart_consultation" && funnel === "smart_consultation" ? "smart_consultation" :
    safeCategory === "private_online" &&
    (funnel === "private_yoga_demo" || funnel === "private_yoga_organic" ||
      funnel === "couples_yoga_enquiry" || funnel === "family_yoga_enquiry" ||
      funnel === "parent_child_yoga_enquiry")
      ? funnel
      : safeCategory === "online_group" &&
          (funnel === "online_group_inline" || funnel === "online_yoga_paid_landing")
        ? funnel
        : undefined;
  const win = w();
  if (!win || isQaVisit(win) || !isPublicAnalyticsHost(win.location?.hostname)) return;
  if (isAccountPath(win.location.pathname)) return;
  if (eventId) {
    const ids = leadEvents.get(win) ?? new Set<string>();
    if (ids.has(eventId)) return;
    ids.add(eventId);
    if (ids.size > 128) ids.delete(ids.values().next().value!);
    leadEvents.set(win, ids);
  }
  // A provider error must not turn an accepted enquiry into a failed form,
  // or suppress the other independently consented platform.
  try {
    gaEvent("generate_lead", {
      ...(flow ? { funnel: flow } : {}),
      form_id: formId,
      service_category: safeCategory,
      ...(eventId ? { lead_event_id: eventId } : {}),
    });
  } catch { /* Tracking cannot undo a successful submission. */ }
  try {
    metaEvent("Lead", undefined, eventId);
  } catch { /* Do not prompt the visitor to submit the same enquiry again. */ }
}


