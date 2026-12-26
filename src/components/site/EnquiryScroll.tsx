import { useEffect, useState } from "react";
import type { ReactNode } from "react";

/**
 * Shared smooth-scroll helpers for the private-yoga enquiry form.
 *
 * The address bar must stay clean: these helpers never touch
 * location.hash or window.history, they only scroll and move focus.
 */

export const PRIVATE_ROUTE = "/private-online-yoga";
export const ENQUIRY_ID = "private-enquiry";
const VI_ENQUIRY_ID = "tu-van";

const STICKY_FORM_SELECTOR = [
  ".yj-studio",
  ".yj-sunrise",
  "#start-live-online-yoga #schedule",
  "#start-live-online-yoga #pricing",
  "#progress-sample",
  "#private-enquiry",
  "#tu-van",
  "#consultation",
  "#shared-enquiry-form",
  "#corporate-enquiry-form",
  "#corporate-yoga-enquiry-form",
  "#school-yoga-enquiry-form",
  "#school-enquiry-form",
  "#book-online-yoga-form",
  "form[data-cta-location]",
  "main form",
].join(", ");

function isEditableElement(el: Element | null): boolean {
  if (!el || typeof HTMLElement === "undefined" || !(el instanceof HTMLElement)) return false;
  if (el.isContentEditable) return true;
  if (el.getAttribute("role") === "combobox") return true;
  const tag = el.tagName;
  if (tag === "TEXTAREA" || tag === "SELECT") return true;
  if (tag === "INPUT") {
    const type = (el as HTMLInputElement).type?.toLowerCase() || "text";
    return !["hidden", "button", "submit", "reset", "image"].includes(type);
  }
  return false;
}

function getViewportHeight(): number {
  if (typeof window === "undefined") return 0;
  return window.visualViewport?.height || window.innerHeight || document.documentElement.clientHeight || 0;
}

function anyRectIntersectingViewport(targets: HTMLElement[]): boolean {
  const vh = getViewportHeight();
  if (vh <= 0) return false;
  return targets.some((el) => {
    const rect = el.getBoundingClientRect();
    return rect.height > 0 && rect.top < vh && rect.bottom > 48;
  });
}

function getStickySuppressionTargets(): HTMLElement[] {
  if (typeof document === "undefined") return [];
  const candidates = Array.from(document.querySelectorAll<HTMLElement>(STICKY_FORM_SELECTOR));
  return candidates.filter((el) => !el.closest("footer") && !el.closest("[data-sticky-allow]"));
}

function targetsEqual(a: HTMLElement[], b: HTMLElement[]): boolean {
  return a.length === b.length && a.every((el, idx) => el === b[idx]);
}

export function scrollToEnquiry() {
  if (typeof document === "undefined") return;
  const el = document.getElementById(ENQUIRY_ID);
  if (!el) return;
  const reduce =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  // Accessibility: move focus into the section so keyboard users follow the jump.
  const target = el.querySelector<HTMLElement>("input, select, textarea, button") ?? el;
  window.setTimeout(() => target.focus({ preventScroll: true }), reduce ? 0 : 420);
}

/** Button that scrolls to the inline enquiry form without changing the URL. */
export function EnquiryButton({
  children,
  className = "btn-gold",
  ctaLocation,
}: {
  children: ReactNode;
  className?: string;
  ctaLocation?: string;
}) {
  return (
    <button
      type="button"
      onClick={scrollToEnquiry}
      data-cta-location={ctaLocation}
      className={className}
    >
      {children}
    </button>
  );
}

function useTargetsIntersectingView(resolveTargets: () => HTMLElement[], watchKey?: string): boolean {
  const [inView, setInView] = useState(false);

  useEffect(() => {
    if (typeof document === "undefined" || typeof window === "undefined") return;
    let io: IntersectionObserver | null = null;
    let mo: MutationObserver | null = null;
    let observedEls: HTMLElement[] = [];
    const entriesMap = new Map<Element, boolean>();

    const syncState = () => {
      const anyObserved = Array.from(entriesMap.values()).some(Boolean);
      const anyRect = anyRectIntersectingViewport(observedEls);
      setInView(anyObserved || anyRect);
    };

    const attach = (force = false) => {
      const nextEls = resolveTargets();
      if (!force && targetsEqual(observedEls, nextEls)) return;
      io?.disconnect();
      entriesMap.clear();
      observedEls = nextEls;
      if (!observedEls.length) {
        setInView(false);
        return;
      }
      if (typeof IntersectionObserver !== "undefined") {
        io = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) entriesMap.set(entry.target, entry.isIntersecting);
            syncState();
          },
          { rootMargin: "0px" },
        );
        for (const el of observedEls) io.observe(el);
      }
      syncState();
    };

    attach(true);
    if (typeof MutationObserver !== "undefined" && document.body) {
      mo = new MutationObserver(() => attach(false));
      mo.observe(document.body, { childList: true, subtree: true });
    }
    window.addEventListener("scroll", syncState, { passive: true });
    window.addEventListener("resize", syncState, { passive: true });
    window.visualViewport?.addEventListener("resize", syncState);
    window.visualViewport?.addEventListener("scroll", syncState);

    return () => {
      io?.disconnect();
      mo?.disconnect();
      window.removeEventListener("scroll", syncState);
      window.removeEventListener("resize", syncState);
      window.visualViewport?.removeEventListener("resize", syncState);
      window.visualViewport?.removeEventListener("scroll", syncState);
    };
  }, [watchKey]);

  return inView;
}

function getPrivateEnquiryTargets(): HTMLElement[] {
  if (typeof document === "undefined") return [];
  return [document.getElementById(ENQUIRY_ID), document.getElementById(VI_ENQUIRY_ID), document.querySelector<HTMLElement>(".yj-studio")].filter(
    (el): el is HTMLElement => Boolean(el),
  );
}

/** Scrolls smoothly to an inline section/form by ID even if its hash is already active. */
export function scrollToSection(id: string, hash = `#${id}`) {
  if (typeof document === "undefined") return;
  const el = document.getElementById(id);
  if (!el) return;
  if (typeof el.scrollIntoView === "function") {
    el.scrollIntoView({ behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }
  if (typeof window !== "undefined" && window.history?.replaceState) {
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}${hash}`);
  }
}

/** True while the inline enquiry form is on screen (used to hide sticky CTAs). */
export function useEnquiryInView(pathname?: string) {
  return useTargetsIntersectingView(getPrivateEnquiryTargets, pathname);
}

/** True while any inline form is on screen, a form control is focused, or the mobile keyboard is open. */
export function useMobileStickySuppressed(pathname: string) {
  const formInView = useTargetsIntersectingView(getStickySuppressionTargets, pathname);
  const [inputFocused, setInputFocused] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    if (typeof document === "undefined" || typeof window === "undefined") return;
    let blurTimer: number | undefined;
    let baselineWidth = window.visualViewport?.width || window.innerWidth || 0;
    let baselineHeight = window.visualViewport?.height || window.innerHeight || 0;

    const checkFocus = () => {
      if (blurTimer !== undefined) {
        window.clearTimeout(blurTimer);
        blurTimer = undefined;
      }
      setInputFocused(isEditableElement(document.activeElement));
    };

    const handleFocusOut = () => {
      if (blurTimer !== undefined) window.clearTimeout(blurTimer);
      blurTimer = window.setTimeout(() => {
        setInputFocused(isEditableElement(document.activeElement));
      }, 60);
    };

    const checkViewport = () => {
      const vv = window.visualViewport;
      const w = vv?.width || window.innerWidth || 0;
      const h = vv?.height || window.innerHeight || 0;
      if (!baselineWidth || Math.abs(w - baselineWidth) > 4) {
        baselineWidth = w;
        baselineHeight = h;
        setKeyboardOpen(false);
        return;
      }
      if (h > baselineHeight) baselineHeight = h;
      setKeyboardOpen(baselineHeight > 0 && h < baselineHeight * 0.85);
    };

    checkFocus();
    checkViewport();
    document.addEventListener("focusin", checkFocus);
    document.addEventListener("focusout", handleFocusOut);
    window.visualViewport?.addEventListener("resize", checkViewport);
    window.addEventListener("resize", checkViewport, { passive: true });

    return () => {
      if (blurTimer !== undefined) window.clearTimeout(blurTimer);
      document.removeEventListener("focusin", checkFocus);
      document.removeEventListener("focusout", handleFocusOut);
      window.visualViewport?.removeEventListener("resize", checkViewport);
      window.removeEventListener("resize", checkViewport);
    };
  }, [pathname]);

  return formInView || inputFocused || keyboardOpen;
}
