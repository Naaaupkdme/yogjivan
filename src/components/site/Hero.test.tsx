// @vitest-environment happy-dom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { Hero } from "./Hero";
import type { ReactNode } from "react";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, hash }: { children: ReactNode; to: string; hash?: string }) => (
    <a href={to + (hash ? "#" + hash : "")}>{children}</a>
  ),
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Homepage live class preview", () => {
  it("shows a single sized, high-priority illustration with no autoplay or canvas", () => {
    const { container } = render(<Hero />);
    expect(container.querySelector("video,canvas,picture")).toBeNull();
    const img = container.querySelector("img");
    expect(img?.getAttribute("src")).toBe("/morning.svg");
    expect(img?.getAttribute("width")).toBe("960");
    expect(img?.getAttribute("height")).toBe("600");
    expect(img?.getAttribute("fetchpriority")).toBe("high");
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });
  it("keeps private demo and group trial separate", () => {
    render(<Hero />);
    expect(screen.getByText(/free group class/i).getAttribute("href")).toBe(
      "/online-yoga-classes#schedule",
    );
    expect(screen.getByText(/free private demo/i).getAttribute("href")).toBe(
      "/private-online-yoga#private-enquiry",
    );
    expect(screen.getByText(/compare all formats/i).getAttribute("href")).toBe("#online-formats");
  });
  it("leaves touch screens still", () => {
    const { container } = render(<Hero />);
    const scene = container.querySelector<HTMLElement>(".yj-scene")!;
    fireEvent.pointerMove(scene, { pointerType: "touch", clientX: 42 });
    expect(scene.style.getPropertyValue("--turn")).toBe("");
  });
});
