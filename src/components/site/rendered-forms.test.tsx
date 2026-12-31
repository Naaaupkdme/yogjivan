// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import { MotionGlobalConfig } from "framer-motion";
import { QuickEnquiryForm } from "./QuickEnquiryForm";
import { PrivateYogaEnquiryForm } from "./PrivateYogaEnquiryForm";
import { BookOnlineYogaForm } from "./BookOnlineYogaForm";
import { SmartConsultation } from "./SmartConsultation";
import { submitLead } from "@/lib/leads";

MotionGlobalConfig.skipAnimations = true;

vi.mock("@tanstack/react-router", async () => {
  const actual =
    await vi.importActual<typeof import("@tanstack/react-router")>("@tanstack/react-router");
  return {
    ...actual,
    Link: ({ children, to, ...props }: React.ComponentProps<"a"> & { to?: string }) => (
      <a href={to} {...props}>
        {children}
      </a>
    ),
  };
});

vi.mock("sonner", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

vi.mock("@/lib/leads", async () => {
  const actual = await vi.importActual<typeof import("@/lib/leads")>("@/lib/leads");
  return {
    ...actual,
    submitLead: vi.fn(),
  };
});

describe("Rendered forms — actual component validation, submission wiring, outcome gating, retry & mutex", () => {
  let mockGtag: ReturnType<typeof vi.fn>;
  let mockFbq: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockGtag = vi.fn();
    mockFbq = vi.fn();
    Object.assign(window, { gtag: mockGtag, fbq: mockFbq });
    window.location.hostname = "www.yogjivan.com";
    window.localStorage.setItem(
      "yj_cookie_consent_v2",
      JSON.stringify({ analytics: true, marketing: true }),
    );
  });

  afterEach(() => {
    cleanup();
    window.localStorage.clear();
  });

  /* ---------------------------------------------------------------- QuickEnquiryForm */
  describe("1. QuickEnquiryForm (/online-yoga-classes)", () => {
    it("invalid data: displays errors in DOM and sends zero intake/analytics calls", async () => {
      render(<QuickEnquiryForm />);

      const submitBtn = screen.getByRole("button", { name: /Free Trial/i });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(screen.getByText("Please share your full name")).toBeTruthy();
        expect(screen.getByText("Please share a valid WhatsApp number")).toBeTruthy();
      });

      expect(submitLead).not.toHaveBeenCalled();
      expect(mockGtag).not.toHaveBeenCalled();
      expect(mockFbq).not.toHaveBeenCalled();
    });

    it("accepted response: displays success screen, resets fields, fires analytics with zero PII", async () => {
      (submitLead as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        outcome: "accepted",
      });

      const { container } = render(<QuickEnquiryForm />);
      const nameInput = screen.getByPlaceholderText("Your full name") as HTMLInputElement;
      const phoneInput = container.querySelector('input[type="tel"]') as HTMLInputElement;

      fireEvent.change(nameInput, { target: { value: "Bob Martin" } });
      fireEvent.change(phoneInput, { target: { value: "7911123456" } });

      const submitBtn = screen.getByRole("button", { name: /Free Trial/i });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(screen.getByText("Request received.")).toBeTruthy();
      });

      // Verify real component payload wiring
      expect(submitLead).toHaveBeenCalledTimes(1);
      const payload = (submitLead as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0];
      expect(payload.name).toBe("Bob Martin");
      expect(payload.whatsapp).toContain("7911123456");
      expect(payload.source).toBe("website");
      expect(payload.preferred_experience).toBe("Live online group classes");
      expect(payload.status).toBe("submitted");
      expect(payload.meta.funnel).toBe("online_group_inline");
      expect(payload.meta.landing_page).toBe("/online-yoga-classes");
      const eventId = payload.meta.lead_event_id;
      expect(typeof eventId).toBe("string");

      // Verify GA4 generate_lead dispatch with correct component form_id
      expect(mockGtag).toHaveBeenCalledWith(
        "event",
        "generate_lead",
        expect.objectContaining({
          form_id: "online_group_quick_enquiry",
          service_category: "online_group",
          lead_event_id: eventId,
        }),
      );

      // Verify ZERO PII in analytics
      const gaJson = JSON.stringify(mockGtag.mock.calls);
      expect(gaJson).not.toContain("Bob Martin");
      expect(gaJson).not.toContain("7911123456");
    });

    it("rejected response: preserves user inputs in DOM and allows retry", async () => {
      (submitLead as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
        new Error("Network connection failed"),
      );

      // The retry fixture uses the Vietnam input format explicitly.
      const languages = vi.spyOn(window.navigator, "languages", "get").mockReturnValue(["vi-VN"]);
      const { container } = render(<QuickEnquiryForm />);
      languages.mockRestore();
      const nameInput = screen.getByPlaceholderText("Your full name") as HTMLInputElement;
      const phoneInput = container.querySelector('input[type="tel"]') as HTMLInputElement;

      fireEvent.change(nameInput, { target: { value: "Elena Rostova" } });
      fireEvent.change(phoneInput, { target: { value: "84782046066" } });

      const submitBtn = screen.getByRole("button", { name: /Free Trial/i });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(nameInput.value).toBe("Elena Rostova");
      });

      expect(phoneInput.value).toContain("84782046066");
      expect(mockGtag).not.toHaveBeenCalled();

      // Retry unchanged: reuses same lead_event_id
      (submitLead as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        outcome: "accepted",
      });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(screen.getByText("Request received.")).toBeTruthy();
      });

      const id1 = (submitLead as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0].meta
        .lead_event_id;
      const id2 = (submitLead as unknown as ReturnType<typeof vi.fn>).mock.calls[1][0].meta
        .lead_event_id;
      expect(id2).toBe(id1);
    });

    it("two immediate submissions while pending: produce exactly one intake request", async () => {
      let resolvePromise: (v: unknown) => void;
      const delayed = new Promise((resolve) => {
        resolvePromise = resolve;
      });
      (submitLead as unknown as ReturnType<typeof vi.fn>).mockReturnValueOnce(delayed);

      const { container } = render(<QuickEnquiryForm />);
      const nameInput = screen.getByPlaceholderText("Your full name") as HTMLInputElement;
      const phoneInput = container.querySelector('input[type="tel"]') as HTMLInputElement;

      fireEvent.change(nameInput, { target: { value: "Speedy Submitter" } });
      fireEvent.change(phoneInput, { target: { value: "84782046066" } });

      const submitBtn = screen.getByRole("button", { name: /Free Trial/i });
      fireEvent.click(submitBtn);
      fireEvent.click(submitBtn);

      expect(submitLead).toHaveBeenCalledTimes(1);

      resolvePromise!({ outcome: "accepted" });
      await waitFor(() => {
        expect(screen.getByText("Request received.")).toBeTruthy();
      });

      expect(submitLead).toHaveBeenCalledTimes(1);
    });

    it("duplicate outcome: offers a direct update but emits ZERO analytics conversion", async () => {
      (submitLead as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        outcome: "duplicate",
      });

      const { container } = render(<QuickEnquiryForm />);
      const nameInput = screen.getByPlaceholderText("Your full name") as HTMLInputElement;
      const phoneInput = container.querySelector('input[type="tel"]') as HTMLInputElement;

      fireEvent.change(nameInput, { target: { value: "Duplicate User" } });
      fireEvent.change(phoneInput, { target: { value: "84782046066" } });

      fireEvent.click(screen.getByRole("button", { name: /Free Trial/i }));

      await waitFor(() => {
        expect(screen.getByText("No new request was added.")).toBeTruthy();
        expect(screen.getByText("Update your request on WhatsApp").getAttribute("href")).toBe("/go/whatsapp?i=group");
      });

      expect(mockGtag).not.toHaveBeenCalled();
      expect(mockFbq).not.toHaveBeenCalled();
    });
  });

  /* ---------------------------------------------------------------- PrivateYogaEnquiryForm */
  describe("2. PrivateYogaEnquiryForm (/private-online-yoga)", () => {
    it("keeps optional fields collapsed and reopens them for an invalid email", () => {
      const { container } = render(<PrivateYogaEnquiryForm selectedIntent="demo" />);
      const extras = container.querySelector("details.yj-demo-extras") as HTMLDetailsElement;
      expect(extras.open).toBe(false);
      expect(extras.querySelectorAll("select, input")).toHaveLength(4);
      extras.open = true;
      const email = extras.querySelector("#pv-email") as HTMLInputElement;
      fireEvent.change(email, { target: { value: "invalid" } });
      extras.open = false;
      fireEvent.click(screen.getByRole("button", { name: "Request free demo" }));
      expect(extras.open).toBe(true);
      expect(email.getAttribute("aria-invalid")).toBe("true");
      expect(submitLead).not.toHaveBeenCalled();
    });

    it("switches to a package and back without sending or clearing the name", () => {
      const { container } = render(<PrivateYogaEnquiryForm selectedIntent="demo" />);
      const name = screen.getByPlaceholderText("Your full name") as HTMLInputElement;
      fireEvent.change(name, { target: { value: "Example User" } });
      fireEvent.click(screen.getByRole("button", { name: "Paid packages" }));
      expect(container.querySelector('select[name="pv-plan"]')).toBeTruthy();
      fireEvent.click(screen.getByRole("button", { name: "Free demo" }));
      expect(container.querySelector('select[name="pv-plan"]')).toBeNull();
      expect(name.value).toBe("Example User");
      expect(submitLead).not.toHaveBeenCalled();
    });

    it("demo uses the existing mocked intake with distinct intent and no paid plan", async () => {
      vi.mocked(submitLead).mockResolvedValueOnce({ outcome: "accepted" });
      const { container } = render(
        <PrivateYogaEnquiryForm selectedIntent="demo" selectedPlan="12-Session Plan" />,
      );
      fireEvent.change(screen.getByPlaceholderText("Your full name"), {
        target: { value: "Demo Test" },
      });
      const phone = container.querySelector('input[type="tel"]');
      const level = container.querySelector('select[name="pv-level"]');
      if (!phone || !level) throw new Error("Missing required controls");
      fireEvent.change(phone, { target: { value: "12025550123" } });
      fireEvent.change(level, { target: { value: "Complete Beginner" } });
      fireEvent.click(screen.getByRole("button", { name: "Request free demo" }));
      await waitFor(() => expect(submitLead).toHaveBeenCalledTimes(1));
      const payload = vi.mocked(submitLead).mock.calls[0]?.[0];
      expect(payload?.meta?.["funnel"]).toBe("private_yoga_demo");
      expect(payload?.meta?.["plan_sessions"]).toBeNull();
      expect(payload?.preferred_experience).toBe("Free 60-minute private online yoga demo request");
      expect(payload?.status).toBe("submitted");
      expect(JSON.stringify(mockGtag.mock.calls)).not.toContain("Demo Test");
    });

    it("invalid data: displays errors in DOM and sends zero intake/analytics calls", async () => {
      render(<PrivateYogaEnquiryForm />);

      const submitBtn = screen.getByRole("button", { name: /Enquire About Private/i });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(screen.getByText("Please share your full name")).toBeTruthy();
        expect(screen.getByText("Please share a valid WhatsApp number")).toBeTruthy();
        expect(screen.getByText("Please choose your current level")).toBeTruthy();
      });

      expect(submitLead).not.toHaveBeenCalled();
      expect(mockGtag).not.toHaveBeenCalled();
    });

    it("duplicate private request gives an update path without a conversion", async () => {
      (submitLead as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        outcome: "duplicate",
      });

      const { container } = render(<PrivateYogaEnquiryForm />);
      const nameInput = screen.getByPlaceholderText("Your full name") as HTMLInputElement;
      const phoneInput = container.querySelector('input[type="tel"]') as HTMLInputElement;
      const levelSelect = container.querySelector('select[name="pv-level"]') as HTMLSelectElement;

      fireEvent.change(nameInput, { target: { value: "Charlie Brown" } });
      fireEvent.change(phoneInput, { target: { value: "12025550123" } });
      fireEvent.change(levelSelect, { target: { value: "Complete Beginner" } });

      const submitBtn = screen.getByRole("button", { name: /Enquire About Private/i });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(screen.getByText("No new request was added.")).toBeTruthy();
      });

      expect(screen.getByText("Update your request on WhatsApp").getAttribute("href")).toBe("/go/whatsapp?i=private");
      expect(mockGtag).not.toHaveBeenCalled();
      expect(mockFbq).not.toHaveBeenCalled();
    });

    it("accepted response: displays success screen, wires private_online category, resets fields", async () => {
      (submitLead as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        outcome: "accepted",
      });

      const { container } = render(<PrivateYogaEnquiryForm />);
      const nameInput = screen.getByPlaceholderText("Your full name") as HTMLInputElement;
      const phoneInput = container.querySelector('input[type="tel"]') as HTMLInputElement;
      const levelSelect = container.querySelector('select[name="pv-level"]') as HTMLSelectElement;

      fireEvent.change(nameInput, { target: { value: "Charlie Brown" } });
      fireEvent.change(phoneInput, { target: { value: "12025550123" } });
      fireEvent.change(levelSelect, { target: { value: "Complete Beginner" } });

      const submitBtn = screen.getByRole("button", { name: /Enquire About Private/i });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(screen.getByText("Request received.")).toBeTruthy();
      });

      expect(submitLead).toHaveBeenCalledTimes(1);
      const payload = (submitLead as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0];
      expect(payload.name).toBe("Charlie Brown");
      expect(payload.source).toBe("website");
      expect(payload.preferred_experience).toBe("Private 1-on-1 online yoga");
      expect(payload.experience_level).toBe("Complete Beginner");
      expect(payload.meta.funnel).toBe("private_yoga_organic");
      expect(payload.meta.landing_page).toBe("/private-online-yoga");

      const eventId = payload.meta.lead_event_id;
      expect(mockGtag).toHaveBeenCalledWith(
        "event",
        "generate_lead",
        expect.objectContaining({
          form_id: "private_yoga_enquiry",
          service_category: "private_online",
          lead_event_id: eventId,
        }),
      );
      expect(JSON.stringify(mockGtag.mock.calls)).not.toContain("Charlie Brown");
    });

    it("rejected response: preserves inputs in DOM and reuses lead_event_id on unchanged retry", async () => {
      (submitLead as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
        new Error("Server error"),
      );

      const { container } = render(<PrivateYogaEnquiryForm />);
      const nameInput = screen.getByPlaceholderText("Your full name") as HTMLInputElement;
      const phoneInput = container.querySelector('input[type="tel"]') as HTMLInputElement;
      const levelSelect = container.querySelector('select[name="pv-level"]') as HTMLSelectElement;

      fireEvent.change(nameInput, { target: { value: "Diana Prince" } });
      fireEvent.change(phoneInput, { target: { value: "12025550123" } });
      fireEvent.change(levelSelect, { target: { value: "Some Yoga Experience" } });

      const submitBtn = screen.getByRole("button", { name: /Enquire About Private/i });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(nameInput.value).toBe("Diana Prince");
      });

      expect(levelSelect.value).toBe("Some Yoga Experience");
      expect(mockGtag).not.toHaveBeenCalled();

      // Retry unchanged
      (submitLead as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        outcome: "accepted",
      });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(screen.getByText("Request received.")).toBeTruthy();
      });

      const id1 = (submitLead as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0].meta
        .lead_event_id;
      const id2 = (submitLead as unknown as ReturnType<typeof vi.fn>).mock.calls[1][0].meta
        .lead_event_id;
      expect(id2).toBe(id1);
    });

    it("two immediate submissions while pending: produce exactly one intake request", async () => {
      let resolvePromise: (v: unknown) => void;
      const delayed = new Promise((resolve) => {
        resolvePromise = resolve;
      });
      (submitLead as unknown as ReturnType<typeof vi.fn>).mockReturnValueOnce(delayed);

      const { container } = render(<PrivateYogaEnquiryForm />);
      const nameInput = screen.getByPlaceholderText("Your full name") as HTMLInputElement;
      const phoneInput = container.querySelector('input[type="tel"]') as HTMLInputElement;
      const levelSelect = container.querySelector('select[name="pv-level"]') as HTMLSelectElement;

      fireEvent.change(nameInput, { target: { value: "Fast Clicker" } });
      fireEvent.change(phoneInput, { target: { value: "12025550123" } });
      fireEvent.change(levelSelect, { target: { value: "Some Yoga Experience" } });

      const submitBtn = screen.getByRole("button", { name: /Enquire About Private/i });
      fireEvent.click(submitBtn);
      fireEvent.click(submitBtn);

      expect(submitLead).toHaveBeenCalledTimes(1);
      resolvePromise!({ outcome: "accepted" });

      await waitFor(() => {
        expect(screen.getByText("Request received.")).toBeTruthy();
      });
      expect(submitLead).toHaveBeenCalledTimes(1);
    });

    it("submits selectedPlan prop and language preference into preferred_experience and meta", async () => {
      (submitLead as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        outcome: "accepted",
      });

      const onSelectPlan = vi.fn();
      const { container } = render(
        <PrivateYogaEnquiryForm selectedPlan="12-Session Plan" onSelectPlan={onSelectPlan} />,
      );

      const nameInput = screen.getByPlaceholderText("Your full name") as HTMLInputElement;
      const phoneInput = container.querySelector('input[type="tel"]') as HTMLInputElement;
      const levelSelect = container.querySelector('select[name="pv-level"]') as HTMLSelectElement;
      const planSelect = container.querySelector('select[name="pv-plan"]') as HTMLSelectElement;
      const langSelect = container.querySelector('select[name="pv-language"]') as HTMLSelectElement;

      expect(planSelect.value).toBe("12-Session Plan");

      fireEvent.change(nameInput, { target: { value: "Elena Rostova" } });
      fireEvent.change(phoneInput, { target: { value: "84782046066" } });
      fireEvent.change(levelSelect, { target: { value: "Regular or Advanced Practitioner" } });
      fireEvent.change(langSelect, { target: { value: "Vietnamese" } });

      const submitBtn = screen.getByRole("button", { name: /Enquire About Private/i });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(screen.getByText("Request received.")).toBeTruthy();
      });

      expect(submitLead).toHaveBeenCalledTimes(1);
      const payload = (submitLead as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0];
      expect(payload.preferred_experience).toBe(
        "Private 1-on-1 online yoga (12-Session Plan · Language: Vietnamese)",
      );
      expect(payload.meta.plan_sessions).toBe("12-Session Plan");
      expect(payload.meta.preferred_language).toBe("Vietnamese");
      expect(payload.meta.funnel).toBe("private_yoga_organic");
      expect(payload.meta.landing_page).toBe("/private-online-yoga");

      // Verify privacy - no PII or health in analytics
      expect(mockGtag).toHaveBeenCalledWith(
        "event",
        "generate_lead",
        expect.objectContaining({
          form_id: "private_yoga_enquiry",
          service_category: "private_online",
        }),
      );
      expect(JSON.stringify(mockGtag.mock.calls)).not.toContain("Elena Rostova");
    });

    it("empty plan and language selections: submit cleanly with default experience and null meta fields", async () => {
      (submitLead as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        outcome: "accepted",
      });

      const { container } = render(<PrivateYogaEnquiryForm />);

      const nameInput = screen.getByPlaceholderText("Your full name") as HTMLInputElement;
      const phoneInput = container.querySelector('input[type="tel"]') as HTMLInputElement;
      const levelSelect = container.querySelector('select[name="pv-level"]') as HTMLSelectElement;

      fireEvent.change(nameInput, { target: { value: "Maya Lin" } });
      fireEvent.change(phoneInput, { target: { value: "84782046066" } });
      fireEvent.change(levelSelect, { target: { value: "Some Yoga Experience" } });

      const submitBtn = screen.getByRole("button", { name: /Enquire About Private/i });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(screen.getByText("Request received.")).toBeTruthy();
      });

      expect(submitLead).toHaveBeenCalledTimes(1);
      const payload = (submitLead as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0];
      expect(payload.preferred_experience).toBe("Private 1-on-1 online yoga");
      expect(payload.meta.plan_sessions).toBeNull();
      expect(payload.meta.preferred_language).toBeNull();
    });

    it("rejected unexpected values: blocks submission and renders validation errors in DOM", async () => {
      const { container } = render(<PrivateYogaEnquiryForm />);

      const nameInput = screen.getByPlaceholderText("Your full name") as HTMLInputElement;
      const phoneInput = container.querySelector('input[type="tel"]') as HTMLInputElement;
      const levelSelect = container.querySelector('select[name="pv-level"]') as HTMLSelectElement;
      const planSelect = container.querySelector('select[name="pv-plan"]') as HTMLSelectElement;
      const langSelect = container.querySelector('select[name="pv-language"]') as HTMLSelectElement;

      fireEvent.change(nameInput, { target: { value: "Hacker User" } });
      fireEvent.change(phoneInput, { target: { value: "84782046066" } });
      fireEvent.change(levelSelect, { target: { value: "Some Yoga Experience" } });

      // Append unexpected option elements to test boundary rejection
      const invalidPlanOpt = document.createElement("option");
      invalidPlanOpt.value = "99-Session Unlimited Hack";
      planSelect.appendChild(invalidPlanOpt);

      const invalidLangOpt = document.createElement("option");
      invalidLangOpt.value = "Klingon";
      langSelect.appendChild(invalidLangOpt);

      fireEvent.change(planSelect, { target: { value: "99-Session Unlimited Hack" } });
      fireEvent.change(langSelect, { target: { value: "Klingon" } });

      const submitBtn = screen.getByRole("button", { name: /Enquire About Private/i });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(screen.getByText("Please select a valid session plan")).toBeTruthy();
        expect(screen.getByText("Please select a valid language preference")).toBeTruthy();
      });

      expect(submitLead).not.toHaveBeenCalled();
    });

    it("PRIVATE_PLANS defines 12, 20, 24-session and Custom packages with proposed launch prices, neutral badges, and conditional continuity", async () => {
      const { PRIVATE_PLANS: BASE, privatePlansFor } = await import("@/routes/private-online-yoga");
      const PRIVATE_PLANS = privatePlansFor("regular");
      expect(BASE.map((p) => p.planValue)).toEqual(PRIVATE_PLANS.map((p) => p.planValue));
      const DEC = privatePlansFor("december2026");
      expect(DEC.map((p) => p.pricing)).toEqual([
        "US$99 total",
        "US$159 total",
        "US$185 total",
        "Request a custom plan",
      ]);
      expect(DEC.map((p) => p.effective).slice(0, 3)).toEqual([
        "US$8.25 / session",
        "US$7.95 / session",
        "US$7.71 / session",
      ]);
      expect(JSON.stringify(DEC.slice(0, 3))).not.toMatch(/save|Compared/i);
      expect(PRIVATE_PLANS.length).toBe(4);
      const sessionCounts = PRIVATE_PLANS.map((p) => p.sessions);
      expect(sessionCounts).toEqual([12, 20, 24, 0]);

      // Strictly neutral badges - no unsupported "Most Popular"
      expect(JSON.stringify(PRIVATE_PLANS)).not.toContain("Most Popular");

      // File 16 launch pricing menu
      expect(PRIVATE_PLANS[0].pricing).toBe("US$149 total");
      expect(PRIVATE_PLANS[1].pricing).toBe("US$239 total");
      expect(PRIVATE_PLANS[2].pricing).toBe("US$279 total");
      expect(PRIVATE_PLANS[3].pricing).toBe("Request a custom plan");

      PRIVATE_PLANS.forEach((plan) => {
        expect(plan.points.some((pt) => pt.includes("60 min") || pt.includes("60-minute"))).toBe(
          true,
        );
        // Conditional and consistent teacher continuity wording
        expect(
          plan.points.some(
            (pt) =>
              pt.toLowerCase().includes("same matched teacher") &&
              pt.toLowerCase().includes("agreed"),
          ),
        ).toBe(true);
      });

      const customPlan = PRIVATE_PLANS.find((p) => p.id === "plan-custom");
      expect(customPlan).toBeDefined();
      expect(customPlan?.planValue).toBe("Custom Sessions");
    });

    it("dropdown exposes canonical form options only, excluding legacy Custom / Undecided", () => {
      const { container } = render(<PrivateYogaEnquiryForm />);
      const planSelect = container.querySelector('select[name="pv-plan"]') as HTMLSelectElement;
      const optionValues = Array.from(planSelect.options).map((o) => o.value);

      expect(optionValues).toEqual([
        "",
        "12-Session Plan",
        "20-Session Plan",
        "24-Session Plan",
        "Custom Sessions",
        "Not sure — help me choose",
      ]);
      expect(optionValues).not.toContain("Custom / Undecided");
    });

    it("accepts legacy Custom / Undecided value for stored readers and validation compatibility", async () => {
      (submitLead as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        outcome: "accepted",
      });

      const { container } = render(<PrivateYogaEnquiryForm />);
      const nameInput = screen.getByPlaceholderText("Your full name") as HTMLInputElement;
      const phoneInput = container.querySelector('input[type="tel"]') as HTMLInputElement;
      const levelSelect = container.querySelector('select[name="pv-level"]') as HTMLSelectElement;
      const planSelect = container.querySelector('select[name="pv-plan"]') as HTMLSelectElement;

      // Programmatically add legacy option to simulate reading or injecting stored choice
      const legacyOpt = document.createElement("option");
      legacyOpt.value = "Custom / Undecided";
      legacyOpt.text = "Custom / Undecided";
      planSelect.appendChild(legacyOpt);

      fireEvent.change(nameInput, { target: { value: "Legacy Student" } });
      fireEvent.change(phoneInput, { target: { value: "84782046066" } });
      fireEvent.change(levelSelect, { target: { value: "Some Yoga Experience" } });
      fireEvent.change(planSelect, { target: { value: "Custom / Undecided" } });

      const submitBtn = screen.getByRole("button", { name: /Enquire About Private/i });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(screen.getByText("Request received.")).toBeTruthy();
      });

      expect(submitLead).toHaveBeenCalledTimes(1);
      const payload = (submitLead as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0];
      expect(payload.meta.plan_sessions).toBe("Custom / Undecided");
      expect(payload.preferred_experience).toBe("Private 1-on-1 online yoga");
    });
  });

  /* ---------------------------------------------------------------- BookOnlineYogaForm */
  describe("3. BookOnlineYogaForm (/book-online-yoga)", () => {
    it("invalid data: displays errors in DOM and sends zero intake/analytics calls", async () => {
      render(<BookOnlineYogaForm />);

      const submitBtn = screen.getByRole("button", { name: /Start my free trial/i });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(screen.getByText("Please share your full name")).toBeTruthy();
        expect(screen.getByText("Please share a valid WhatsApp number")).toBeTruthy();
        expect(screen.getByText("Please choose one option")).toBeTruthy();
      });

      expect(submitLead).not.toHaveBeenCalled();
      expect(mockGtag).not.toHaveBeenCalled();
    });

    it("counts an edit once without treating focus as a booking start", () => {
      render(<BookOnlineYogaForm />);
      const name = screen.getByPlaceholderText("Your full name");
      fireEvent.focus(name);
      expect(mockGtag).not.toHaveBeenCalled();
      fireEvent.change(name, { target: { value: "Test Reader" } });
      fireEvent.change(name, { target: { value: "Test Reader Two" } });
      expect(mockGtag).toHaveBeenCalledTimes(1);
      expect(mockGtag).toHaveBeenCalledWith("event", "booking_form_start",
        expect.objectContaining({ form_id: "book_online_yoga", service_category: "online_group" }));
      expect(JSON.stringify(mockGtag.mock.calls)).not.toContain("Test Reader");
      expect(submitLead).not.toHaveBeenCalled();
    });

    it("accepted response: maps health goal without leaking goal text to analytics", async () => {
      (submitLead as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        outcome: "accepted",
      });

      const { container } = render(<BookOnlineYogaForm />);
      const nameInput = screen.getByPlaceholderText("Your full name") as HTMLInputElement;
      const phoneInput = container.querySelector('input[type="tel"]') as HTMLInputElement;
      const goalSelect = container.querySelector('select[name="goal"]') as HTMLSelectElement;

      fireEvent.change(nameInput, { target: { value: "Alice Walker" } });
      fireEvent.change(phoneInput, { target: { value: "84782046066" } });
      fireEvent.change(goalSelect, { target: { value: "Back, neck or posture support" } });

      const submitBtn = screen.getByRole("button", { name: /Start my free trial/i });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(screen.getByText(/Request received — you're on the list/i)).toBeTruthy();
      });

      expect(submitLead).toHaveBeenCalledTimes(1);
      const payload = (submitLead as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0];
      expect(payload.source).toBe("website_paid_online_yoga");
      expect(payload.preferred_experience).toBe("Back, neck or posture support");
      expect(payload.meta.funnel).toBe("online_yoga_paid_landing");

      const eventId = payload.meta.lead_event_id;
      expect(mockGtag).toHaveBeenCalledWith(
        "event",
        "generate_lead",
        expect.objectContaining({
          form_id: "book_online_yoga",
          funnel: "online_yoga_paid_landing",
          service_category: "online_group",
          lead_event_id: eventId,
        }),
      );

      // Verify ZERO health goal text leaks into GA4 event payload
      const gaJson = JSON.stringify(mockGtag.mock.calls);
      expect(gaJson).not.toContain("Back");
      expect(gaJson).not.toContain("neck");
      expect(gaJson).not.toContain("posture");
      expect(gaJson).not.toContain("Alice");
    });

    it("two immediate submissions while pending: produce exactly one intake request", async () => {
      let resolvePromise: (v: unknown) => void;
      const delayed = new Promise((resolve) => {
        resolvePromise = resolve;
      });
      (submitLead as unknown as ReturnType<typeof vi.fn>).mockReturnValueOnce(delayed);

      const { container } = render(<BookOnlineYogaForm />);
      const nameInput = screen.getByPlaceholderText("Your full name") as HTMLInputElement;
      const phoneInput = container.querySelector('input[type="tel"]') as HTMLInputElement;
      const goalSelect = container.querySelector('select[name="goal"]') as HTMLSelectElement;

      fireEvent.change(nameInput, { target: { value: "Fast Clicker Book" } });
      fireEvent.change(phoneInput, { target: { value: "84782046066" } });
      fireEvent.change(goalSelect, { target: { value: "Live group classes" } });

      const submitBtn = screen.getByRole("button", { name: /Start my free trial/i });
      fireEvent.click(submitBtn);
      fireEvent.click(submitBtn);

      expect(submitLead).toHaveBeenCalledTimes(1);
      resolvePromise!({ outcome: "accepted" });

      await waitFor(() => {
        expect(screen.getByText(/Request received — you're on the list/i)).toBeTruthy();
      });
      expect(submitLead).toHaveBeenCalledTimes(1);
    });
  });

  /* ---------------------------------------------------------------- SmartConsultation */
  describe("4. SmartConsultation (/contact)", () => {
    it("invalid data: displays errors in DOM and sends zero intake/analytics calls", async () => {
      render(<SmartConsultation />);

      const submitBtn = screen.getByRole("button", { name: /Request my free consultation/i });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(screen.getByText("Please share your full name")).toBeTruthy();
        expect(screen.getByText("Please share a valid WhatsApp number")).toBeTruthy();
        expect(screen.getByText("Please choose one option")).toBeTruthy();
      });

      const first = screen.getByPlaceholderText("Your full name");
      expect(document.activeElement).toBe(first);
      expect(first.getAttribute("aria-invalid")).toBe("true");
      expect(document.getElementById(first.getAttribute("aria-describedby")!)?.textContent).toContain("full name");
      expect(screen.getByRole("combobox").getAttribute("aria-invalid")).toBe("true");
      expect(submitLead).not.toHaveBeenCalled();
      expect(mockGtag).not.toHaveBeenCalled();
    });

    it("accepted response: displays success screen, maps service category, resets fields, allows sending another message", async () => {
      (submitLead as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        outcome: "accepted",
      });

      const { container } = render(<SmartConsultation />);
      const nameInput = screen.getByPlaceholderText("Your full name") as HTMLInputElement;
      const phoneInput = container.querySelector('input[type="tel"]') as HTMLInputElement;
      const serviceSelect = container.querySelector("select") as HTMLSelectElement;
      const messageTextarea = container.querySelector("textarea") as HTMLTextAreaElement;

      fireEvent.change(nameInput, { target: { value: "David Kim" } });
      fireEvent.change(phoneInput, { target: { value: "84782046066" } });
      fireEvent.change(serviceSelect, { target: { value: "Personalized Wellness Yoga" } });
      fireEvent.change(messageTextarea, { target: { value: "Lower back tension and stress" } });

      const submitBtn = screen.getByRole("button", { name: /Request my free consultation/i });
      fireEvent.click(submitBtn);

      await waitFor(
        () => {
          expect(screen.getByText("Thanks — we've received your request.")).toBeTruthy();
        },
        { timeout: 3000 },
      );

      expect(submitLead).toHaveBeenCalledTimes(1);
      const payload = (submitLead as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0];
      expect(payload.name).toBe("David Kim");
      expect(payload.preferred_experience).toBe("Personalized Wellness Yoga");
      expect(payload.health_notes).toBe("Lower back tension and stress");

      const eventId = payload.meta.lead_event_id;
      expect(mockGtag).toHaveBeenCalledWith(
        "event",
        "generate_lead",
        expect.objectContaining({
          form_id: "smart_consultation",
          service_category: "private_online",
          lead_event_id: eventId,
        }),
      );

      // Verify ZERO health notes or customer messages in analytics
      const gaJson = JSON.stringify(mockGtag.mock.calls);
      expect(gaJson).not.toContain("David");
      expect(gaJson).not.toContain("tension");
      expect(gaJson).not.toContain("stress");

      // Verify "Send another message" resets form state
      const anotherBtn = screen.getByRole("button", { name: /Send another message/i });
      fireEvent.click(anotherBtn);

      await waitFor(() => {
        expect(screen.getByPlaceholderText("Your full name")).toBeTruthy();
      });
      const newNameInput = screen.getByPlaceholderText("Your full name") as HTMLInputElement;
      expect(newNameInput.value).toBe("");
    });

    it("rejected response: preserves inputs in DOM and reuses lead_event_id on unchanged retry", async () => {
      (submitLead as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
        new Error("Intake timeout"),
      );

      const { container } = render(<SmartConsultation />);
      const nameInput = screen.getByPlaceholderText("Your full name") as HTMLInputElement;
      const phoneInput = container.querySelector('input[type="tel"]') as HTMLInputElement;
      const serviceSelect = container.querySelector("select") as HTMLSelectElement;

      fireEvent.change(nameInput, { target: { value: "Retry Tester" } });
      fireEvent.change(phoneInput, { target: { value: "84782046066" } });
      fireEvent.change(serviceSelect, { target: { value: "Studio Classes" } });

      const submitBtn = screen.getByRole("button", { name: /Request my free consultation/i });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(nameInput.value).toBe("Retry Tester");
      });
      expect(serviceSelect.value).toBe("Studio Classes");
      expect(mockGtag).not.toHaveBeenCalled();

      // Retry unchanged
      (submitLead as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        outcome: "accepted",
      });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(screen.getByText("Thanks — we've received your request.")).toBeTruthy();
      });

      const id1 = (submitLead as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0].meta
        .lead_event_id;
      const id2 = (submitLead as unknown as ReturnType<typeof vi.fn>).mock.calls[1][0].meta
        .lead_event_id;
      expect(id2).toBe(id1);
    });

    it("two immediate submissions while pending: produce exactly one intake request", async () => {
      let resolvePromise: (v: unknown) => void;
      const delayed = new Promise((resolve) => {
        resolvePromise = resolve;
      });
      (submitLead as unknown as ReturnType<typeof vi.fn>).mockReturnValueOnce(delayed);

      const { container } = render(<SmartConsultation />);
      const nameInput = screen.getByPlaceholderText("Your full name") as HTMLInputElement;
      const phoneInput = container.querySelector('input[type="tel"]') as HTMLInputElement;
      const serviceSelect = container.querySelector("select") as HTMLSelectElement;

      fireEvent.change(nameInput, { target: { value: "Rapid Smart" } });
      fireEvent.change(phoneInput, { target: { value: "84782046066" } });
      fireEvent.change(serviceSelect, { target: { value: "Online Classes" } });

      const submitBtn = screen.getByRole("button", { name: /Request my free consultation/i });
      fireEvent.click(submitBtn);
      fireEvent.click(submitBtn);

      expect(submitLead).toHaveBeenCalledTimes(1);
      resolvePromise!({ outcome: "accepted" });

      await waitFor(() => {
        expect(screen.getByText("Thanks — we've received your request.")).toBeTruthy();
      });
      expect(submitLead).toHaveBeenCalledTimes(1);
    });
  });
});
