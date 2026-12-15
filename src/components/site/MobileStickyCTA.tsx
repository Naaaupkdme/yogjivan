import { Sparkles, MessageCircle, ArrowDown, Clock, Phone, CalendarDays } from "lucide-react";
import { Link, useRouterState } from "@tanstack/react-router";
import { CONTACT } from "@/lib/facts/contact";
import { ZaloIcon } from "@/components/icons/ZaloIcon";
import { VI_LABELS } from "@/lib/local-contact";
import { isViPath } from "@/lib/locale-routes";
import {
  PRIVATE_ROUTE,
  scrollToSection,
  useEnquiryInView,
  useMobileStickySuppressed,
} from "@/components/site/EnquiryScroll";
import { waHref, waIntentForPath } from "@/lib/wa";

const BTN =
  "inline-flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-xl bg-primary px-3 py-3 text-center text-sm font-bold leading-tight text-white max-[360px]:px-2 max-[360px]:text-[0.8125rem]";
const BTN_GHOST =
  "inline-flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-3 text-center text-sm font-bold leading-tight text-foreground max-[360px]:px-2 max-[360px]:text-[0.8125rem]";

const SHELL =
  "mx-3 mb-3 grid grid-cols-2 gap-2 rounded-2xl border border-[color:var(--gold)]/30 bg-card p-2 backdrop-blur-xl shadow-[0_18px_50px_-12px_rgba(0,0,0,0.6),0_0_24px_-8px_color-mix(in_oklab,var(--gold)_55%,transparent)]";

/** Vietnamese secondary action, contextual to the current VI route. */
function viSecondary(clean: string) {
  if (clean === "/vi/yoga-hai-duong")
    return {
      href: "#lich-lop",
      label: VI_LABELS.viewSchedule,
      Icon: CalendarDays,
      loc: "mobile_sticky_vi_schedule",
    };
  if (clean === "/vi/lop-yoga-online")
    return {
      href: "#hoc-phi",
      label: VI_LABELS.viewPricing,
      Icon: Clock,
      loc: "mobile_sticky_vi_pricing",
    };
  if (clean === "/vi/yoga-1-kem-1-online")
    return {
      href: "#tu-van",
      label: VI_LABELS.consult,
      Icon: ArrowDown,
      loc: "mobile_sticky_vi_consult",
    };
  if (clean === "/vi/yoga-doanh-nghiep")
    return {
      href: "#corporate-enquiry-form",
      label: "Đăng ký demo",
      Icon: ArrowDown,
      loc: "mobile_sticky_vi_corporate",
    };
  if (clean === "/vi/yoga-hoc-duong")
    return {
      href: "#school-yoga-enquiry-form",
      label: "Đăng ký học thử",
      Icon: ArrowDown,
      loc: "mobile_sticky_vi_school",
    };
  return {
    href: "/vi/yoga-hai-duong",
    label: VI_LABELS.haiDuongClasses,
    Icon: CalendarDays,
    loc: "mobile_sticky_vi_local",
  };
}

const PAGE_PRIMARY_CTA: Record<string, { targetId: string; label: string }> = {
  "/online-yoga-classes": { targetId: "start-live-online-yoga", label: "Ask Class Times" },
  "/private-online-yoga": { targetId: "private-enquiry", label: "Enquire Now" },
  "/online-couples-yoga": { targetId: "shared-enquiry-form", label: "Enquire for Two" },
  "/online-family-yoga": { targetId: "plan-session", label: "Plan Family Session" },
  "/corporate": { targetId: "corporate-enquiry-form", label: "Request Demo" },
  "/school-yoga": { targetId: "school-yoga-enquiry-form", label: "Request Demo" },
};

export function MobileStickyCTA() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const clean = pathname.replace(/\/+$/, "") || "/";
  const isVi = isViPath(clean);
  const isHome = clean === "/";
  const suppressed = useMobileStickySuppressed(clean);

  // Step aside whenever any inline enquiry/consultation form is on screen, a
  // form field has focus, or the mobile soft keyboard reduces viewport height.
  if (suppressed) return null;

  if (isVi) {
    const sec = viSecondary(clean);
    return (
      <div
        role="navigation"
        className="fixed inset-x-0 bottom-0 z-40 md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom,0px)" }}
        data-floating-cta
        aria-label="Liên hệ nhanh"
      >
        <div className="pointer-events-none absolute inset-x-0 -top-10 h-10 bg-gradient-to-t from-background to-transparent" />
        <div className={SHELL}>
          <a
            href={CONTACT.zalo}
            target="_blank"
            rel="noopener noreferrer"
            data-cta-location="mobile_sticky_zalo"
            aria-label="Nhắn tin cho đội ngũ Yog Jivan qua Zalo"
            className={BTN}
          >
            <ZaloIcon className="h-3.5 w-3.5 shrink-0" /> {VI_LABELS.chat}
          </a>
          <a
            href={sec.href}
            onClick={(e) => {
              if (!sec.href.startsWith("#")) return;
              const targetId = sec.href.slice(1);
              if (!document.getElementById(targetId)) return;
              e.preventDefault();
              scrollToSection(targetId, sec.href);
            }}
            data-cta-location={sec.loc}
            className={BTN_GHOST}
          >
            <sec.Icon className="h-3.5 w-3.5 shrink-0 text-[color:var(--gold)]" /> {sec.label}
          </a>
        </div>
      </div>
    );
  }

  return (
    <div
      role="navigation"
      className="fixed inset-x-0 bottom-0 z-40 md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom,0px)" }}
      data-floating-cta
      aria-label="Quick booking"
    >
      <div className="pointer-events-none absolute inset-x-0 -top-10 h-10 bg-gradient-to-t from-background to-transparent" />
      <div className={SHELL}>
        {PAGE_PRIMARY_CTA[clean] ? (
          <button
            type="button"
            onClick={() => {
              const el = document.getElementById(PAGE_PRIMARY_CTA[clean].targetId);
              if (el) {
                el.scrollIntoView({ behavior: "smooth", block: "start" });
                const target =
                  el.querySelector<HTMLElement>(
                    ':is(input:not([type="hidden"]), select, textarea, button):not(:disabled):not([tabindex="-1"]):not([aria-hidden="true"] *)',
                  ) ?? el;
                window.setTimeout(() => target.focus({ preventScroll: true }), 350);
              }
            }}
            data-cta-location="mobile_page_enquiry"
            aria-label={`Go to ${PAGE_PRIMARY_CTA[clean].label} section`}
            className={BTN}
          >
            <ArrowDown className="h-3.5 w-3.5 shrink-0" /> {PAGE_PRIMARY_CTA[clean].label}
          </button>
        ) : (
          <Link
            to={isHome ? PRIVATE_ROUTE : "/contact"}
            hash={isHome ? "private-enquiry" : "consultation"}
            data-cta-location={isHome ? "home_mobile_private_demo" : "mobile_consultation"}
            aria-label={
              isHome ? "Request a free private yoga demo" : "Book a free trial yoga session"
            }
            className={BTN}
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />{" "}
            {isHome ? "Free Private Demo" : "Book Free Trial"}
          </Link>
        )}
        <a
          href={waHref(waIntentForPath(clean))}
          target="_blank"
          rel="noopener noreferrer"
          data-cta-location="mobile_sticky_whatsapp"
          aria-label="Open WhatsApp chat with Yog Jivan"
          className={BTN_GHOST}
        >
          <MessageCircle className="h-3.5 w-3.5 shrink-0 text-[#25D366]" /> WhatsApp
        </a>
      </div>
    </div>
  );
}
