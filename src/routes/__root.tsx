import { LOCATIONS } from "@/lib/facts/locations";
import { CONTACT } from "@/lib/facts/contact";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { isNotFoundShell } from "@/lib/seo/not-found-robots";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { FloatingWhatsApp } from "@/components/site/FloatingWhatsApp";
import { MobileStickyCTA } from "@/components/site/MobileStickyCTA";
import { FloatingConsultationCTA } from "@/components/site/FloatingConsultationCTA";
import { LanguageSuggestionBanner } from "@/components/site/LanguageSuggestionBanner";
import { ExitIntentModal } from "@/components/site/ExitIntentModal";
import { CookieConsent } from "@/components/site/CookieConsent";
import { CareersStickyCTA } from "@/components/careers/CareersStickyCTA";
import {
  isAccountPath,
  whatsappClassFormat,
  planDestination,
  bookingDestination,
  initAnalytics,
  isPublicAnalyticsOrigin,
  PUBLIC_ANALYTICS_HOSTS,
  CONSENT_DEFAULTS,
  QA_SOURCE,
  trackPageView,
  trackCta,
  metaEvent,
} from "@/lib/analytics";
import { captureAttribution, onConsentAttributionSync } from "@/lib/attribution";
import { pageViewKey } from "@/lib/group-navigation";
import { LanguageProvider } from "@/lib/language";
import { PricingAsOfProvider } from "@/lib/pricing/phase";
import { isViPath } from "@/lib/locale-routes";
import { installWaClickHandler } from "@/lib/wa-click-client";
import { CAPTURE_SCRIPT, installPreHydrationReplay } from "@/lib/pre-hydration-input";

// Factual sitewide fallback metadata. Page-specific head() entries override
// title/description/og/twitter by name+property merge.
const ROOT_TITLE = "Yog Jivan | Yoga Studios in Hai Duong & Live Online Yoga";
const ROOT_DESC =
  "Authentic Indian yoga at two Yog Jivan studios serving Hai Duong, plus live small-group and private online yoga for beginners worldwide.";

const ORG_ID = "https://www.yogjivan.com/#organization";

// Google Tag Manager container ID — infrastructure only. The existing GA4
// (Measurement ID G-LFV05NVEJZ) and Meta Pixel (ID 1752860699056785) remain
// direct-code implementations via src/lib/analytics.ts and MUST NOT also be
// configured inside GTM unless a deliberate future migration/dedup plan is approved.
const GTM_ID = "GTM-WPKJ5BWP";
// Establish consent before the container can process its first event.
// bootGoogle also covers routes where this bootstrap is deliberately absent.
const GTM_HEAD_SCRIPT = `(function(w,d){
  if(new URLSearchParams(w.location.search).get("utm_source")===${JSON.stringify(QA_SOURCE)})return;
  if(!${JSON.stringify([...PUBLIC_ANALYTICS_HOSTS])}.includes(w.location.hostname))return;
  w.dataLayer=w.dataLayer||[];
  if(!w.yjConsentDefaults){
    (function(){w.dataLayer.push(arguments)})("consent","default",${JSON.stringify(CONSENT_DEFAULTS)});
    w.yjConsentDefaults=true;
  }
  w.dataLayer.push({"gtm.start":Date.now(),event:"gtm.js"});
  var j=d.createElement("script");
  j.async=true;
  j.src="https://www.googletagmanager.com/gtm.js?id=${GTM_ID}";
  d.head.appendChild(j);
})(window,document);`;

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-lg text-center">
        <p className="eyebrow justify-center">404</p>
        <h1 className="mt-4 text-5xl">Page not found</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          This path drifted beyond the sanctuary. Try one of these instead.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/" className="btn-gold">
            Go home
          </Link>
          <Link to="/programs" className="btn-ghost-gold">
            Programs
          </Link>
          <Link to="/online-yoga-classes" className="btn-ghost-gold">
            Online classes
          </Link>
          <Link to="/contact" className="btn-ghost-gold">
            Contact
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-3xl">Something paused mid-breath</h1>
        <p className="mt-3 text-sm text-muted-foreground">Try refreshing or return home.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="btn-gold"
          >
            Try again
          </button>
          <a href="/" className="btn-ghost-gold">
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: ({ match, matches }) => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "facebook-domain-verification", content: "nhl1jnk6j21j9y2fbbcxd0eo4frsn6" },
      // Global search-preview permissions; the unmatched-URL 404 shell gets a
      // single noindex directive instead (no conflicting index tag).
      {
        name: "robots",
        content: isNotFoundShell(match, matches)
          ? "noindex, follow"
          : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
      },
      { title: ROOT_TITLE },
      { name: "description", content: ROOT_DESC },
      { name: "author", content: "Yog Jivan" },
      { property: "og:site_name", content: "Yog Jivan" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "theme-color", content: "#fffaf0" },
      { property: "og:title", content: ROOT_TITLE },
      { name: "twitter:title", content: ROOT_TITLE },
      { property: "og:description", content: ROOT_DESC },
      { name: "twitter:description", content: ROOT_DESC },
      { property: "og:image", content: "https://www.yogjivan.com/og-yog-jivan.jpg" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:image", content: "https://www.yogjivan.com/og-yog-jivan.jpg" },
    ],

    links: [
      { rel: "stylesheet", href: appCss },
      {
        rel: "preload",
        href: "/fonts/co3bmX5slCNuHLi8bLeY9MK7whWMhyjYqXtKky2F7g.woff2",
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
      {
        rel: "preload",
        href: "/fonts/xn7gYHE41ni1AdIRggexSvfedN4.woff2",
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
      { rel: "preconnect", href: "https://www.googletagmanager.com" },
      { rel: "preconnect", href: "https://connect.facebook.net" },
    ],
    scripts: [
      { children: CAPTURE_SCRIPT },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebSite",
          "@id": "https://www.yogjivan.com/#website",
          name: "Yog Jivan",
          alternateName: ["Yog Jivan Sanctuary", "Yog Jivan Yoga Studio"],
          url: "https://www.yogjivan.com/",
          publisher: { "@id": ORG_ID },
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Organization",
          "@id": ORG_ID,
          name: "Yog Jivan",
          url: "https://www.yogjivan.com",
          logo: "https://www.yogjivan.com/favicon.ico",
          description:
            "Yoga studios serving the Hai Duong urban area of Hai Phong, Vietnam, plus live small-group and private online yoga classes taught by the Yog Jivan teaching team, founded and led by Master Anil Choudhary — Hatha, Ashtanga, pranayama, meditation and beginner yoga.",
          founder: { "@id": "https://www.yogjivan.com/#master-anil-choudhary" },

          telephone: "+84782046066",
          email: "hello@yogjivan.com",
          sameAs: [
            CONTACT.social.facebook,
            "https://www.instagram.com/yogjivan.yoga/",
            "https://youtube.com/@yogjivanvietnam",
            "https://zalo.me/84782046066",
          ],
          location: [
            {
              "@type": "LocalBusiness",
              "@id": "https://www.yogjivan.com/#studio-sanctuary",
              parentOrganization: { "@id": ORG_ID },
              name: "Yog Jivan Sanctuary",

              image: "https://www.yogjivan.com/og-studio-1.jpg",
              url: "https://www.yogjivan.com",
              telephone: "+84782046066",
              address: {
                "@type": "PostalAddress",
                streetAddress: "Tầng 1 Nhà Thi Đấu Số 1, Bùi Thị Xuân",
                addressLocality: "Phường Lê Thanh Nghị",
                addressRegion: "Hai Phong",
                postalCode: "170000",
                addressCountry: "VN",
              },
              geo: {
                "@type": "GeoCoordinates",
                latitude: LOCATIONS.studio1.lat,
                longitude: LOCATIONS.studio1.lng,
              },
              openingHoursSpecification: [
                {
                  "@type": "OpeningHoursSpecification",
                  dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
                  opens: "05:00",
                  closes: "21:00",
                },
              ],
              sameAs: [
                CONTACT.social.facebook,
                "https://www.instagram.com/yogjivan.yoga/",
                "https://youtube.com/@yogjivanvietnam",
                "https://zalo.me/84782046066",
                "https://maps.app.goo.gl/9GymWfE5M164VfDE8",
              ],
            },
            {
              "@type": "LocalBusiness",
              "@id": "https://www.yogjivan.com/#studio-wellness",
              parentOrganization: { "@id": ORG_ID },
              name: "Yog Jivan Yoga Studio",

              image: "https://www.yogjivan.com/og-studio-2.jpg",
              url: "https://www.yogjivan.com",
              telephone: "+84782046066",
              address: {
                "@type": "PostalAddress",
                streetAddress: "Tầng 3, Nhà Văn Hóa Lao Động, Ngô Quyền",
                addressLocality: "Phường Thành Đông",
                addressRegion: "Hai Phong",
                postalCode: "170000",
                addressCountry: "VN",
              },
              geo: {
                "@type": "GeoCoordinates",
                latitude: LOCATIONS.studio2.lat,
                longitude: LOCATIONS.studio2.lng,
              },
              openingHoursSpecification: [
                {
                  "@type": "OpeningHoursSpecification",
                  dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
                  opens: "05:00",
                  closes: "21:00",
                },
              ],
              sameAs: [
                CONTACT.social.facebook,
                "https://www.instagram.com/yogjivan.yoga/",
                "https://youtube.com/@yogjivanvietnam",
                "https://zalo.me/84782046066",
                "https://maps.app.goo.gl/dRBFCrbmcX4yhEt9A",
              ],
            },
          ],
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Person",
          "@id": "https://www.yogjivan.com/#master-anil-choudhary",
          name: "Master Anil Choudhary",
          jobTitle: "Founder & Lead Yoga Teacher",
          worksFor: { "@id": ORG_ID },
          description:
            "Founder & Lead Yoga Teacher at Yog Jivan, with 12+ years of teaching in the classical Indian tradition — Hatha, Ashtanga, pranayama and meditation. Studios in the Hai Duong urban area of Hai Phong, Vietnam, and live online classes worldwide.",
          image: "https://www.yogjivan.com/og-master-anil.jpg",
          url: "https://www.yogjivan.com/about",
          nationality: "Indian",
          knowsAbout: [
            "Hatha Yoga",
            "Ashtanga Yoga",
            "Pranayama",
            "Meditation",
            "Beginner Yoga",
            "Live Online Yoga",
            "Private Yoga",
            "Yoga for Mobility",
            "Stress Support",
          ],

          knowsLanguage: ["English", "Hindi", "Vietnamese"],
          sameAs: [
            CONTACT.social.facebook,
            "https://www.instagram.com/yogjivan.yoga/",
            "https://youtube.com/@yogjivanvietnam",
          ],
        }),
      },
      // NOTE: Google tag loads client-side in RootComponent with Advanced
      // Consent Mode v2 (denied defaults); Meta Pixel loads only after
      // marketing consent. Do not add either script tag here.
    ],
  }),
  // Single pricing as-of stamp (server time on SSR) — see src/lib/pricing/phase.tsx.
  loader: () => ({ pricingAsOf: Date.now() }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  // Language is determined by the URL, never by client state or geo-IP:
  // /vi/* serves Vietnamese, everything else English.
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const publicOrigin = isPublicAnalyticsOrigin(useRouter().origin);
  const isRecruitment = /^\/(careers|admin)(\/|$)/.test(pathname);
  const isMember = isAccountPath(pathname);
  return (
    <html data-theme="ivory" lang={isViPath(pathname) ? "vi" : "en"}>
      <head>
        {/* Google Tag Manager — container infrastructure only. */}
        {!isMember && !isRecruitment && (
          <script dangerouslySetInnerHTML={{ __html: GTM_HEAD_SCRIPT }} />
        )}
        <HeadContent />
      </head>
      <body>
        {/* Google Tag Manager (noscript) */}
        {publicOrigin && !isMember && !isRecruitment && (
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
              height="0"
              width="0"
              style={{ display: "none", visibility: "hidden" }}
              title="Google Tag Manager"
            />
          </noscript>
        )}
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const { pricingAsOf } = Route.useLoaderData();
  const router = useRouter();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const isMember = isAccountPath(pathname);
  // Google Advanced Consent Mode v2: denied defaults are set before gtag.js
  // loads (cookieless measurement), Meta Pixel stays blocked until marketing
  // consent. See src/lib/analytics.ts.
  useEffect(() => {
    if (isMember) return;
    initAnalytics();
    captureAttribution();
    let lastKey = "";
    const sendPageView = () => {
      if (isAccountPath(window.location.pathname)) return;
      captureAttribution();
      const key = pageViewKey(window.location);
      if (key === lastKey) return; // ignore hash-only / repeat resolutions
      lastKey = key;
      trackPageView();
    };
    // Initial load (gtag config runs with send_page_view:false).
    sendPageView();
    // Capture/purge attribution immediately when user accepts, rejects, or withdraws consent.
    const unsubConsent = onConsentAttributionSync(() => {});
    // A consent change never re-sends page_view — the current page was already
    // measured once (cookielessly while denied), so no duplicates are produced.
    const unsub = router.subscribe("onResolved", sendPageView);
    return () => {
      unsub();
      unsubConsent();
    };
  }, [router, isMember]);

  // Global hash-scroll: after any navigation or on initial load, if the URL has
  // a #hash, smoothly scroll that element into view once it exists in the DOM.
  // Accounts for the fixed header height and any async section rendering.
  useEffect(() => {
    const HEADER_OFFSET = 96;
    const scrollToHash = (hash: string) => {
      if (!hash) return;
      const id = hash.replace(/^#/, "");
      if (!id) return;
      const start = Date.now();
      const tryScroll = () => {
        const el = document.getElementById(id);
        if (el) {
          const y = el.getBoundingClientRect().top + window.pageYOffset - HEADER_OFFSET;
          window.scrollTo({ top: y, behavior: "smooth" });
          return true;
        }
        return false;
      };
      // Retry for up to ~2.5s while lazy sections mount.
      const tick = () => {
        if (tryScroll()) return;
        if (Date.now() - start > 2500) return;
        requestAnimationFrame(() => setTimeout(tick, 80));
      };
      tick();
    };

    // Initial load
    if (window.location.hash) {
      setTimeout(() => scrollToHash(window.location.hash), 60);
    }
    // Subsequent client-side navigations
    const unsub = router.subscribe("onResolved", ({ toLocation }) => {
      // A group selection keeps the existing anchor without pulling the visitor back to it.
      if (toLocation.state.__hashScrollIntoViewOptions === false) return;
      if (window.location.hash) {
        setTimeout(() => scrollToHash(window.location.hash), 60);
      }
    });
    // In-page hash changes (same route)
    const onHash = () => scrollToHash(window.location.hash);
    window.addEventListener("hashchange", onHash);
    return () => {
      unsub();
      window.removeEventListener("hashchange", onHash);
    };
  }, [router]);

  // Unified CTA tracking (GA4 + Meta Contact). No PII: only page path,
  // CTA location and destination type are sent. Meta "Lead" is NOT fired here —
  // it only fires after a confirmed lead insert (see SmartConsultation).
  useEffect(() => {
    if (isMember) return;
    const WHATSAPP_RE = /wa\.me|api\.whatsapp\.com|whatsapp\.com\/send|\/go\/whatsapp/i;
    const TRIAL_RE =
      /(book\s+(a\s+)?free\s+trial|free\s+trial|book\s+trial|personal\s+consultation|personalize\s+my\s+recommendation)/i;
    let lastKey = "";
    let lastAt = 0;
    const deduped = (key: string) => {
      const now = Date.now();
      if (key === lastKey && now - lastAt < 800) return true;
      lastKey = key;
      lastAt = now;
      return false;
    };
    const locationOf = (el: HTMLElement): string => {
      const explicit = el.closest("[data-cta-location]")?.getAttribute("data-cta-location");
      if (explicit) return explicit;
      const section = el.closest("section[id],div[id]");
      const id = section?.getAttribute("id");
      if (id) return id;
      if (el.closest("header")) return "header";
      if (el.closest("footer")) return "footer";
      return "body";
    };
    const onClick = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (!target) return;
      const el = target.closest("a,button") as HTMLElement | null;
      if (!el) return;
      // Recruitment links track their own aggregate event and never reach Meta.
      if (el.closest("[data-recruitment]") || /^\/careers(?:\/|$)/i.test(window.location.pathname))
        return;
      const href = (el as HTMLAnchorElement).href || el.getAttribute("href") || "";
      const aria = el.getAttribute("aria-label") || "";
      const label = `${aria} ${el.textContent || ""}`.trim();
      const where = locationOf(el);

      if (WHATSAPP_RE.test(href) || /whatsapp/i.test(aria)) {
        if (deduped(`wa:${href}`)) return;
        // device_type + language_preference are added inside trackCta.
        const format = whatsappClassFormat(href, window.location.origin);
        trackCta("whatsapp_click", where, {
          ...(format ? { class_format: format } : {}),
          contact_method: "whatsapp",
          page_group: window.location.pathname.startsWith("/private-online-yoga")
            ? "private_online_yoga"
            : "site",
        });
        metaEvent("Contact");
        return;
      }
      if (/zalo\.me|zalo/i.test(href)) {
        if (deduped(`zalo:${href}`)) return;
        trackCta("zalo_click", where);
        metaEvent("Contact");
        return;
      }
      if (href.startsWith("tel:")) {
        if (deduped(`tel:${href}`)) return;
        trackCta("phone_click", where);
        metaEvent("Contact");
        return;
      }
      if (href.startsWith("mailto:")) {
        if (deduped(`mail:${href}`)) return;
        trackCta("email_click", where);
        metaEvent("Contact");
        return;
      }
      // Submitting an enquiry is not a second CTA click. Schedule changes
      // are interactions, not new leads or new pages.
      if (el instanceof HTMLButtonElement && el.form) return;
      if (el instanceof HTMLAnchorElement || where === "mobile_page_enquiry") {
        const destinationUrl = new URL(window.location.href);
        if (el instanceof HTMLAnchorElement) {
          if (!el.href) return;
          try {
            destinationUrl.href = el.href;
          } catch {
            return;
          }
        } else {
          const id = el.getAttribute("aria-controls");
          destinationUrl.hash = id === "start-live-online-yoga" ? "schedule" : id || "";
        }
        const plan = planDestination(destinationUrl, window.location.origin);
        if (plan) {
          if (!deduped("plan:" + plan)) trackCta("class_plan_click", where, { class_format: plan });
          return;
        }
        const destination = bookingDestination(destinationUrl, window.location.origin);
        if (destination) {
          if (deduped("booking:" + destinationUrl.href)) return;
          const action = destination.form_id.startsWith("shared_yoga_")
            ? "shared_enquiry_click"
            : "book_trial_click";
          trackCta(action, where, destination);
          return;
        }
      }
      if (TRIAL_RE.test(label) || /#consultation$/.test(href)) {
        if (deduped(`trial:${label || href}`)) return;
        trackCta("book_trial_click", where, {
          destination_type: /#consultation$/.test(href)
            ? "form_anchor"
            : href
              ? "internal_link"
              : "in_page",
        });
      }
    };
    document.addEventListener("click", onClick, true);
    const uninstallWa = installWaClickHandler();
    const uninstallReplay = installPreHydrationReplay();
    return () => {
      document.removeEventListener("click", onClick, true);
      uninstallWa();
      uninstallReplay();
    };
  }, [isMember]);

  // Paid-traffic landing pages run without site navigation, footer or floating
  // widgets so the page has exactly one conversion path.
  const isBareLanding = pathname.replace(/\/+$/, "") === "/book-online-yoga";
  // Careers and recruitment admin replace student widgets with a role-aware CTA.
  const isCareersPublic =
    /^\/careers(\/|$)/.test(pathname) && !/^\/careers\/(apply|application-received)/.test(pathname);
  const publicOrigin = isPublicAnalyticsOrigin(useRouter().origin);
  const isRecruitment = /^\/(careers|admin)(\/|$)/.test(pathname);

  if (pathname.replace(/\/+$/, "") === "/class-pass")
    return (
      <QueryClientProvider client={queryClient}>
        <Outlet />
      </QueryClientProvider>
    );
  if (isBareLanding) {
    return (
      <QueryClientProvider client={queryClient}>
        <LanguageProvider>
          <PricingAsOfProvider asOf={pricingAsOf}>
            <div className="relative min-h-screen overflow-x-hidden bg-background text-foreground">
              <Outlet />
              <CookieConsent />
            </div>
          </PricingAsOfProvider>
        </LanguageProvider>
      </QueryClientProvider>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <PricingAsOfProvider asOf={pricingAsOf}>
          <div className="relative min-h-screen overflow-x-hidden bg-background text-foreground">
            <SiteHeader />
            <main>
              <Outlet />
            </main>
            <SiteFooter />
            {pathname === "/auth" ? null : isRecruitment ? (
              isCareersPublic ? (
                <CareersStickyCTA />
              ) : null
            ) : (
              <>
                <FloatingWhatsApp />
                <nav aria-label={isViPath(pathname) ? "Tư vấn" : "Consultation"}>
                  <FloatingConsultationCTA />
                </nav>
                <LanguageSuggestionBanner />
                <ExitIntentModal />
                <MobileStickyCTA />
              </>
            )}
            <CookieConsent />
          </div>
        </PricingAsOfProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
}
