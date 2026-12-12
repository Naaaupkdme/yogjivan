// @vitest-environment happy-dom
import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Hero } from "./Hero";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, hash }: { children: ReactNode; to: string; hash?: string }) => (
    <a href={hash ? `${to}#${hash}` : to}>{children}</a>
  ),
}));

afterEach(cleanup);

describe("homepage hero", () => {
  it("states what the classes offer and links to the private demo and all online formats", () => {
    render(<Hero />);

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Live Online Yoga With a Teacher");
    expect(screen.getByRole("link", { name: "Request a Free 60-Minute Demo" }).getAttribute("href"))
      .toBe("/private-online-yoga#private-enquiry");
    expect(screen.getByRole("link", { name: "Explore Online Classes" }).getAttribute("href"))
      .toBe("#online-formats");
    expect(screen.getByText(/contact you to confirm/i)).toBeTruthy();
  });

  it("keeps the review hero free of photos and autoplay media", () => {
    const { container } = render(<Hero />);
    expect(container.querySelector("img, picture, video, canvas")).toBeNull();
  });
});
