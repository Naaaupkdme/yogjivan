// @vitest-environment happy-dom
import { describe, it, expect, vi, afterEach } from "vitest";
import React, { useState } from "react";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { PrivateYogaEnquiryForm } from "./PrivateYogaEnquiryForm";

vi.mock("@tanstack/react-router", async () => {
  const actual = await vi.importActual<any>("@tanstack/react-router");
  return { ...actual, Link: ({ children, to, ...p }: any) => <a href={to} {...p}>{children}</a> };
});
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

// Mirrors the page wiring: demo CTA sets demo + clears plan; plan card sets package + plan.
function Page() {
  const [intent, setIntent] = useState<"demo" | "package">("demo");
  const [plan, setPlan] = useState("");
  return (
    <>
      <button onClick={() => { setIntent("demo"); setPlan(""); }}>cta-demo</button>
      <button onClick={() => { setIntent("package"); setPlan("12-Session Plan"); }}>cta-12</button>
      <PrivateYogaEnquiryForm selectedIntent={intent} selectedPlan={plan} onSelectPlan={setPlan} onSelectIntent={setIntent} />
    </>
  );
}
const intentButton = (name: "Free demo" | "Paid packages") =>
  screen.getByRole("button", { name });
const planSelect = () => document.querySelector("select[name='pv-plan']") as HTMLSelectElement | null;

afterEach(cleanup);

describe("private enquiry: page CTAs re-apply after manual Request type change", () => {
  it("manual switch to package, then demo CTA → demo mode, no plan field", () => {
    render(<Page />);
    fireEvent.click(intentButton("Paid packages"));
    expect(intentButton("Paid packages").getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(screen.getByText("cta-demo"));
    expect(intentButton("Free demo").getAttribute("aria-pressed")).toBe("true");
    expect(planSelect()).toBeNull();
  });

  it("after plan click, manual switch to demo, then same plan again → package with exact plan", () => {
    render(<Page />);
    fireEvent.click(screen.getByText("cta-12"));
    expect(intentButton("Paid packages").getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(intentButton("Free demo"));
    expect(planSelect()).toBeNull();
    fireEvent.click(screen.getByText("cta-12"));
    expect(intentButton("Paid packages").getAttribute("aria-pressed")).toBe("true");
    expect(planSelect()?.value).toBe("12-Session Plan");
  });
});
