// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, cleanup, fireEvent, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { ExitIntentModal } from "./ExitIntentModal";
let path = "/";
vi.mock("@tanstack/react-router", () => ({
  useRouterState: () => path,
  Link: ({
    children,
    to,
    hash,
    onClick,
  }: {
    children: ReactNode;
    to: string;
    hash: string;
    onClick: () => void;
  }) => (
    <a href={to + "#" + hash} onClick={onClick}>
      {children}
    </a>
  ),
}));
const leave = () => fireEvent.mouseOut(document, { clientY: 0, relatedTarget: null });
const opened = () => !!document.querySelector("dialog[open]");
beforeEach(() => {
  path = "/";
  localStorage.clear();
  vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
  vi.spyOn(window, "scrollY", "get").mockReturnValue(300);
});
afterEach(() => {
  cleanup();
  document.body.classList.remove("consent-open");
  vi.restoreAllMocks();
  localStorage.clear();
});
describe("Small group invitation", () => {
  it.each(["/private-online-yoga", "/careers", "/auth", "/vi", "/contact", "/online-family-yoga"])(
    "keeps %s uninterrupted",
    (route) => {
      path = route;
      render(<ExitIntentModal />);
      leave();
      expect(document.querySelector(".yj-invite")).toBeNull();
    },
  );
  it("only opens after reading", () => {
    vi.spyOn(window, "scrollY", "get").mockReturnValue(0);
    render(<ExitIntentModal />);
    leave();
    expect(opened()).toBe(false);
  });
  it("respects a previous dismissal", () => {
    localStorage.setItem("yj_exit_intent_dismissed", "1");
    render(<ExitIntentModal />);
    leave();
    expect(opened()).toBe(false);
  });
  it("does not interrupt mobile scrolling", () => {
    vi.mocked(window.matchMedia).mockReturnValue({ matches: false } as MediaQueryList);
    render(<ExitIntentModal />);
    fireEvent.scroll(window);
    leave();
    expect(opened()).toBe(false);
  });
  it("does not compete with consent choices", () => {
    document.body.classList.add("consent-open");
    render(<ExitIntentModal />);
    leave();
    expect(opened()).toBe(false);
  });
  it("protects focused form fields", () => {
    render(
      <>
        <input aria-label="Phone" />
        <ExitIntentModal />
      </>,
    );
    screen.getByLabelText("Phone").focus();
    leave();
    expect(opened()).toBe(false);
  });
  it("offers the group schedule once and closes on request", () => {
    render(<ExitIntentModal />);
    leave();
    expect(opened()).toBe(true);
    expect(screen.getByRole("link").getAttribute("href")).toBe("/online-yoga-classes#schedule");
    fireEvent.click(screen.getByRole("button", { name: "Continue exploring" }));
    expect(opened()).toBe(false);
    leave();
    expect(opened()).toBe(false);
  });
});
