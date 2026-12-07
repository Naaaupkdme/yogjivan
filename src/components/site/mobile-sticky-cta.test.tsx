// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import React from "react";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";

let currentPathname = "/vi/yoga-1-kem-1-online";

vi.mock("@tanstack/react-router", async () => {
  const actual = await vi.importActual<any>("@tanstack/react-router");
  return {
    ...actual,
    Link: ({ children, to, hash, ...props }: any) => (
      <a href={hash ? `${to}#${hash}` : to} {...props}>
        {children}
      </a>
    ),
    useRouterState: ({ select }: any = {}) => {
      const state = { location: { pathname: currentPathname } };
      return select ? select(state) : state;
    },
  };
});

import { MobileStickyCTA } from "./MobileStickyCTA";
import { PrivateYogaEnquiryForm } from "./PrivateYogaEnquiryForm";

type ObserverInstance = {
  callback: IntersectionObserverCallback;
  targets: Set<Element>;
};

let observers: ObserverInstance[] = [];

class MockIntersectionObserver implements IntersectionObserver {
  readonly root = null;
  readonly rootMargin = "0px";
  readonly thresholds = [0];
  readonly scrollMargin = "0px";
  private instance: ObserverInstance;

  constructor(callback: IntersectionObserverCallback) {
    this.instance = { callback, targets: new Set() };
    observers.push(this.instance);
  }
  observe(target: Element) {
    this.instance.targets.add(target);
  }
  unobserve(target: Element) {
    this.instance.targets.delete(target);
  }
  disconnect() {
    this.instance.targets.clear();
  }
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}

function triggerIntersection(target: Element, isIntersecting: boolean) {
  act(() => {
    for (const obs of observers) {
      if (obs.targets.has(target)) {
        obs.callback(
          [
            {
              target,
              isIntersecting,
              intersectionRatio: isIntersecting ? 1 : 0,
              boundingClientRect: target.getBoundingClientRect(),
              intersectionRect: target.getBoundingClientRect(),
              rootBounds: null,
              time: Date.now(),
            } as IntersectionObserverEntry,
          ],
          {} as IntersectionObserver,
        );
      }
    }
  });
}

describe("MobileStickyCTA non-overlap & 320px/keyboard suppression", () => {
  const origIO = globalThis.IntersectionObserver;
  const origVV = window.visualViewport;
  const origRAF = window.requestAnimationFrame;

  beforeEach(() => {
    observers = [];
    currentPathname = "/vi/yoga-1-kem-1-online";
    (globalThis as any).IntersectionObserver = MockIntersectionObserver;
    window.requestAnimationFrame = ((cb: FrameRequestCallback) => {
      cb(0);
      return 0;
    }) as any;
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
    (globalThis as any).IntersectionObserver = origIO;
    Object.defineProperty(window, "visualViewport", {
      configurable: true,
      writable: true,
      value: origVV,
    });
    window.requestAnimationFrame = origRAF;
  });

  it("renders sticky bar outside #tu-van on VI page, hides when #tu-van intersects, and restores when scrolled away", () => {
    const { container } = render(
      <div>
        <div id="tu-van">
          <PrivateYogaEnquiryForm lang="VI" />
        </div>
        <MobileStickyCTA />
      </div>,
    );

    const stickyBefore = container.querySelector('[data-floating-cta][aria-label="Liên hệ nhanh"]');
    expect(stickyBefore).not.toBeNull();
    expect(stickyBefore?.querySelector("a[href='#tu-van']")).not.toBeNull();
    expect(stickyBefore?.querySelector("a[href='#tu-van']")?.className).toContain("min-w-0");

    const tuVanEl = container.querySelector("#tu-van")!;
    const scrollSpy = vi.fn();
    tuVanEl.scrollIntoView = scrollSpy;
    fireEvent.click(stickyBefore!.querySelector("a[href='#tu-van']")!);
    expect(scrollSpy).toHaveBeenCalledWith({ behavior: "smooth", block: "start" });

    triggerIntersection(tuVanEl, true);
    expect(container.querySelector('[data-floating-cta]')).toBeNull();

    triggerIntersection(tuVanEl, false);
    expect(container.querySelector('[data-floating-cta][aria-label="Liên hệ nhanh"]')).not.toBeNull();
  });

  it("hides sticky bar while a form control is focused (mobile keyboard active) and restores on blur", () => {
    vi.useFakeTimers();
    const { container } = render(
      <div>
        <div id="tu-van">
          <PrivateYogaEnquiryForm lang="VI" />
        </div>
        <MobileStickyCTA />
      </div>,
    );

    expect(container.querySelector('[data-floating-cta]')).not.toBeNull();
    const nameInput = container.querySelector('#pv-name') as HTMLInputElement;
    act(() => {
      nameInput.focus();
      fireEvent.focusIn(nameInput);
    });
    expect(container.querySelector('[data-floating-cta]')).toBeNull();

    act(() => {
      nameInput.blur();
      fireEvent.focusOut(nameInput);
      vi.advanceTimersByTime(100);
    });
    expect(container.querySelector('[data-floating-cta]')).not.toBeNull();
  });

  it("hides sticky bar when visualViewport shrinks by virtual keyboard height (< 85% baseline)", () => {
    const listeners = new Map<string, Set<EventListener>>();
    const mockVV = {
      width: 320,
      height: 568,
      addEventListener: (type: string, fn: EventListener) => {
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type)!.add(fn);
      },
      removeEventListener: (type: string, fn: EventListener) => {
        listeners.get(type)?.delete(fn);
      },
    };
    Object.defineProperty(window, "visualViewport", {
      configurable: true,
      writable: true,
      value: mockVV,
    });

    const { container } = render(
      <div>
        <div id="tu-van">
          <PrivateYogaEnquiryForm lang="VI" />
        </div>
        <MobileStickyCTA />
      </div>,
    );

    expect(container.querySelector('[data-floating-cta]')).not.toBeNull();

    act(() => {
      mockVV.height = 310;
      listeners.get("resize")?.forEach((fn) => fn(new Event("resize")));
    });
    expect(container.querySelector('[data-floating-cta]')).toBeNull();

    act(() => {
      mockVV.height = 568;
      listeners.get("resize")?.forEach((fn) => fn(new Event("resize")));
    });
    expect(container.querySelector('[data-floating-cta]')).not.toBeNull();
  });

  it("re-attaches observer across route navigation from / to /private-online-yoga", () => {
    currentPathname = "/";
    const { container, rerender } = render(
      <div>
        <MobileStickyCTA />
      </div>,
    );
    expect(container.querySelector('[data-floating-cta]')).not.toBeNull();

    currentPathname = "/private-online-yoga";
    rerender(
      <div>
        <section id="private-enquiry">
          <PrivateYogaEnquiryForm lang="EN" />
        </section>
        <MobileStickyCTA />
      </div>,
    );

    const enSection = container.querySelector("#private-enquiry")!;
    triggerIntersection(enSection, true);
    expect(container.querySelector('[data-floating-cta]')).toBeNull();
  });

  it("focuses first invalid VI field after failed submit while hiding sticky bar", async () => {
    const { container, getByText } = render(
      <div>
        <div id="tu-van">
          <PrivateYogaEnquiryForm lang="VI" />
        </div>
        <MobileStickyCTA />
      </div>,
    );

    fireEvent.click(container.querySelector('button[type="submit"]')!);
    await waitFor(() => {
      expect(getByText("Vui lòng nhập họ và tên của bạn")).toBeTruthy();
      expect(document.activeElement).toBe(container.querySelector("#pv-name"));
      expect(container.querySelector('[data-floating-cta]')).toBeNull();
    });
  });
});
