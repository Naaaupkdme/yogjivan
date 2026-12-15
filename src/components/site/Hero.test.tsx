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
  it("draws the sunrise without photos, video or canvas", () => {
    const { container } = render(<Hero />);
    expect(container.querySelector("video,canvas,picture,img,svg image")).toBeNull();
    expect(container.querySelector(".yj-dawn")?.getAttribute("viewBox")).toBe("0 0 960 600");
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading").textContent).toContain("Live online yoga");
  });
  it("gives moving and stationary elements separate layers", () => {
    const { container } = render(<Hero />);
    expect(
      container.querySelectorAll(".yj-sun,.yj-halo,.yj-flight,.yj-reeds,.yj-shimmer"),
    ).toHaveLength(5);
    expect(container.querySelector(".yj-scene")?.getAttribute("aria-hidden")).toBe("true");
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
