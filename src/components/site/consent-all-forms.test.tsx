// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MotionGlobalConfig } from "framer-motion";
import { GA_MEASUREMENT_ID, writeConsent } from "@/lib/analytics";
import { submitLead } from "@/lib/leads";
import { PrivateYogaEnquiryForm } from "./PrivateYogaEnquiryForm";
import { BookOnlineYogaForm } from "./BookOnlineYogaForm";
import { QuickEnquiryForm } from "./QuickEnquiryForm";
import { SharedYogaEnquiryForm } from "./SharedYogaEnquiryForm";
import { CorporateEnquiryForm } from "./CorporateEnquiryForm";
import { SchoolYogaEnquiryForm } from "./SchoolYogaEnquiryForm";
import { Route as ViPrivateRoute } from "@/routes/vi.yoga-1-kem-1-online";

MotionGlobalConfig.skipAnimations = true;

vi.mock("@tanstack/react-router", async () => {
  const actual = await vi.importActual<any>("@tanstack/react-router");
  return {
    ...actual,
    Link: ({ children, to, ...props }: any) => (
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

const CAMPAIGN_URL =
  "/vi/yoga-1-kem-1-online?utm_source=meta&utm_medium=cpc&utm_campaign=dec_uk&fbclid=fb_test_99&gclid=gc_test_99&campaign_id=cmp_99&adset_id=set_99&ad_id=ad_99";

async function fillAndSubmitForm(name: string) {
  let rendered: ReturnType<typeof render>;
  if (name === "private_demo") {
    rendered = render(<PrivateYogaEnquiryForm selectedIntent="demo" />);
    fireEvent.change(rendered.container.querySelector('input[name="pv-name"]')!, { target: { value: "Test User" } });
    fireEvent.change(rendered.container.querySelector('input[type="tel"]')!, { target: { value: "447700900123" } });
    fireEvent.change(rendered.container.querySelector('select[name="pv-level"]')!, { target: { value: "Complete Beginner" } });
    fireEvent.click(rendered.container.querySelector('button[type="submit"]')!);
  } else if (name === "book_online") {
    rendered = render(<BookOnlineYogaForm />);
    fireEvent.change(screen.getByPlaceholderText("Your full name"), { target: { value: "Test User" } });
    fireEvent.change(rendered.container.querySelector('input[type="tel"]')!, { target: { value: "447700900123" } });
    fireEvent.change(rendered.container.querySelector('select[name="goal"]')!, { target: { value: "Live group classes" } });
    fireEvent.click(rendered.container.querySelector('button[type="submit"]')!);
  } else if (name === "quick_enquiry") {
    rendered = render(<QuickEnquiryForm />);
    fireEvent.change(screen.getByPlaceholderText("Your full name"), { target: { value: "Test User" } });
    fireEvent.change(rendered.container.querySelector('input[type="tel"]')!, { target: { value: "447700900123" } });
    fireEvent.click(rendered.container.querySelector('button[type="submit"]')!);
  } else if (name === "shared_yoga") {
    rendered = render(<SharedYogaEnquiryForm initialFormat="couples" />);
    fireEvent.change(screen.getByLabelText(/adult booking contact name/i), { target: { value: "Test User" } });
    fireEvent.change(rendered.container.querySelector('input[type="tel"]')!, { target: { value: "447700900123" } });
    fireEvent.click(rendered.container.querySelector('button[type="submit"]')!);
  } else if (name === "corporate") {
    rendered = render(<CorporateEnquiryForm />);
    fireEvent.change(rendered.container.querySelector('#corp-field-1')!, { target: { value: "Acme Ltd" } });
    fireEvent.change(rendered.container.querySelector('#corp-field-2')!, { target: { value: "Test Organizer" } });
    fireEvent.change(rendered.container.querySelector('input[type="tel"]')!, { target: { value: "447700900123" } });
    fireEvent.change(rendered.container.querySelector('#corp-field-4')!, { target: { value: "London UK" } });
    fireEvent.click(rendered.container.querySelector('button[type="submit"]')!);
  } else {
    rendered = render(<SchoolYogaEnquiryForm />);
    fireEvent.change(rendered.container.querySelector('#school-field-1')!, { target: { value: "Primary Academy" } });
    fireEvent.change(rendered.container.querySelector('#school-field-2')!, { target: { value: "Test Staff" } });
    fireEvent.change(rendered.container.querySelector('input[type="tel"]')!, { target: { value: "84912345678" } });
    fireEvent.change(rendered.container.querySelector('#school-field-6')!, { target: { value: "Hai Duong" } });
    fireEvent.click(rendered.container.querySelector('button[type="submit"]')!);
  }
  await waitFor(() => expect(submitLead).toHaveBeenCalledTimes(1));
  const payload = vi.mocked(submitLead).mock.calls[0]?.[0];
  return { rendered, payload };
}

describe("All 6 forms consent enforcement, withdrawal, storage-blocked submit, and VI localization", () => {
  let mockGtag: ReturnType<typeof vi.fn>;
  let mockFbq: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(submitLead).mockReset();
    window.localStorage.clear();
    window.sessionStorage.clear();
    window.history.replaceState({}, "", CAMPAIGN_URL);
    // Represent the already loaded mock tag without fetching a real script.
    const stub = document.createElement("script");
    stub.type = "application/json";
    stub.id = "ga-test-stub";
    stub.src = "/gtag/js?id=" + GA_MEASUREMENT_ID;
    document.head.appendChild(stub);
    mockGtag = vi.fn();
    mockFbq = vi.fn();
    (window as any).gtag = mockGtag;
    (window as any).fbq = mockFbq;
    (window as any).location.hostname = "www.yogjivan.com";
  });

  afterEach(() => {
    document.getElementById("ga-test-stub")?.remove();
    cleanup();
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it("pre-consent across all 6 forms: stores zero attribution, null meta fields, and zero Meta Lead", async () => {
    const forms = ["private_demo", "book_online", "quick_enquiry", "shared_yoga", "corporate", "school"] as const;
    for (const formName of forms) {
      vi.clearAllMocks();
      window.localStorage.clear();
      vi.mocked(submitLead).mockResolvedValueOnce({ outcome: "accepted" });
      const { payload } = await fillAndSubmitForm(formName);
      expect(window.localStorage.getItem("yj.attribution.v1")).toBeNull();
      expect(payload?.meta?.utm_source).toBeNull();
      expect(payload?.meta?.fbclid).toBeNull();
      expect(payload?.meta?.gclid).toBeNull();
      expect(mockFbq).not.toHaveBeenCalled();
      cleanup();
    }
  });

  it("reject across all 6 forms: clears storage, sends null attribution fields, and zero Meta Lead", async () => {
    const forms = ["private_demo", "book_online", "quick_enquiry", "shared_yoga", "corporate", "school"] as const;
    for (const formName of forms) {
      vi.clearAllMocks();
      window.localStorage.clear();
      writeConsent({ analytics: false, marketing: false });
      vi.mocked(submitLead).mockResolvedValueOnce({ outcome: "accepted" });
      const { payload } = await fillAndSubmitForm(formName);
      expect(window.localStorage.getItem("yj.attribution.v1")).toBeNull();
      expect(payload?.meta?.utm_source).toBeNull();
      expect(payload?.meta?.fbclid).toBeNull();
      expect(mockFbq).not.toHaveBeenCalled();
      cleanup();
    }
  });

  it("analytics-only across all 6 forms: keeps UTMs, nulls ALL ad click/ad IDs, and zero Meta Lead", async () => {
    const forms = ["private_demo", "book_online", "quick_enquiry", "shared_yoga", "corporate", "school"] as const;
    for (const formName of forms) {
      vi.clearAllMocks();
      window.localStorage.clear();
      writeConsent({ analytics: true, marketing: false });
      vi.mocked(submitLead).mockResolvedValueOnce({ outcome: "accepted" });
      const { payload } = await fillAndSubmitForm(formName);
      expect(payload?.meta?.utm_source).toBe("meta");
      expect(payload?.meta?.utm_medium).toBe("cpc");
      expect(payload?.meta?.fbclid).toBeNull();
      expect(payload?.meta?.gclid).toBeNull();
      expect(payload?.meta?.campaign_id ?? null).toBeNull();
      expect(mockFbq).not.toHaveBeenCalled();
      cleanup();
    }
  });

  it("marketing consent ON across all 6 forms: permits click IDs and emits Lead with matching eventID on accepted submit", async () => {
    const forms = ["private_demo", "book_online", "quick_enquiry", "shared_yoga", "corporate", "school"] as const;
    for (const formName of forms) {
      vi.clearAllMocks();
      window.localStorage.clear();
      writeConsent({ analytics: true, marketing: true });
      vi.mocked(submitLead).mockResolvedValueOnce({ outcome: "accepted" });
      const { payload } = await fillAndSubmitForm(formName);
      expect(payload?.meta?.utm_source).toBe("meta");
      expect(payload?.meta?.fbclid).toBe("fb_test_99");
      expect(payload?.meta?.gclid).toBe("gc_test_99");
      expect(mockFbq).toHaveBeenCalledWith("track", "Lead", {}, { eventID: payload?.meta?.lead_event_id });
      cleanup();
    }
  });

  it("re-reads consent at submit time so stale React state cannot reintroduce revoked marketing or analytics IDs", async () => {
    writeConsent({ analytics: true, marketing: true });
    const { container } = render(<PrivateYogaEnquiryForm selectedIntent="demo" />);

    fireEvent.change(container.querySelector('input[name="pv-name"]')!, { target: { value: "Withdraw Tester" } });
    fireEvent.change(container.querySelector('input[type="tel"]')!, { target: { value: "447700900123" } });
    fireEvent.change(container.querySelector('select[name="pv-level"]')!, { target: { value: "Complete Beginner" } });

    // Simulate direct consent withdrawal in storage BEFORE submit runs without waiting for React state sync
    mockFbq.mockClear();
    window.localStorage.setItem("yj_cookie_consent_v2", JSON.stringify({ analytics: true, marketing: false }));

    vi.mocked(submitLead).mockResolvedValueOnce({ outcome: "accepted" });
    fireEvent.click(container.querySelector('button[type="submit"]')!);

    await waitFor(() => expect(submitLead).toHaveBeenCalledTimes(1));
    const payload = vi.mocked(submitLead).mock.calls[0]?.[0];
    expect(payload?.meta?.utm_source).toBe("meta");
    expect(payload?.meta?.fbclid).toBeNull();
    expect(payload?.meta?.gclid).toBeNull();
    expect(payload?.meta?.campaign_id).toBeNull();
    expect(mockFbq).not.toHaveBeenCalled();
  });

  it("suppressed duplicate and failed submits never fire Meta Lead", async () => {
    writeConsent({ analytics: true, marketing: true });
    mockFbq.mockClear();
    mockGtag.mockClear();
    vi.mocked(submitLead).mockResolvedValueOnce({ outcome: "duplicate" });
    const { rendered } = await fillAndSubmitForm("private_demo");
    expect(mockFbq).not.toHaveBeenCalled();
    expect(mockGtag).not.toHaveBeenCalled();
    rendered.unmount();

    vi.clearAllMocks();
    mockFbq.mockClear();
    mockGtag.mockClear();
    vi.mocked(submitLead).mockRejectedValueOnce(new Error("Network timeout"));
    const { container } = render(<QuickEnquiryForm />);
    fireEvent.change(screen.getByPlaceholderText("Your full name"), { target: { value: "Fail Tester" } });
    fireEvent.change(container.querySelector('input[type="tel"]')!, { target: { value: "84912345678" } });
    fireEvent.click(container.querySelector('button[type="submit"]')!);
    await waitFor(() => expect(submitLead).toHaveBeenCalledTimes(1));
    expect(mockFbq).not.toHaveBeenCalled();
    expect(mockGtag).not.toHaveBeenCalled();
  });

  it("allows all 6 forms to submit when window.localStorage and window.sessionStorage throw SecurityError", async () => {
    const origLocal = Object.getOwnPropertyDescriptor(window, "localStorage");
    const origSession = Object.getOwnPropertyDescriptor(window, "sessionStorage");
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get() {
        throw new DOMException("Blocked", "SecurityError");
      },
    });
    Object.defineProperty(window, "sessionStorage", {
      configurable: true,
      get() {
        throw new DOMException("Blocked", "SecurityError");
      },
    });
    try {
      for (const formName of ["private_demo", "book_online", "quick_enquiry", "shared_yoga", "corporate", "school"] as const) {
        vi.clearAllMocks();
        vi.mocked(submitLead).mockResolvedValueOnce({ outcome: "accepted" });
        const { payload } = await fillAndSubmitForm(formName);
        expect(payload?.meta?.utm_source).toBeNull();
        expect(payload?.meta?.fbclid).toBeNull();
        expect(mockFbq).not.toHaveBeenCalled();
        cleanup();
      }
    } finally {
      if (origLocal) Object.defineProperty(window, "localStorage", origLocal);
      if (origSession) Object.defineProperty(window, "sessionStorage", origSession);
    }
  });

  it("renders VI package demo CTA linking cleanly to #tu-van and localizes PrivateYogaEnquiryForm UI while preserving canonical stored option values", async () => {
    const ViPrivateComponent = (ViPrivateRoute as any).options.component as React.ComponentType;
    const { container: pageContainer } = render(<ViPrivateComponent />);

    // Verify US$99 / 99 USD total and absence of standalone US$25 public copy
    expect(pageContainer.textContent).toContain("99 USD");
    expect(pageContainer.textContent).not.toMatch(/(?:^|[^\d,.])(?:US\$|\$)\s*25\b|(?:^|[^\d,.])25\s*USD\b/i);

    // Click package card button -> switches form to package + 12-Session Plan
    const packLink = screen.getByRole("link", { name: /Tư vấn gói 12 buổi/i });
    fireEvent.click(packLink);
    const selectedIntent = () =>
      pageContainer.querySelector("fieldset button[aria-pressed='true']")?.textContent;
    const planSelect = pageContainer.querySelector('select[name="pv-plan"]') as HTMLSelectElement;
    expect(selectedIntent()).toBe("Gói tập riêng");
    expect(planSelect.value).toBe("12-Session Plan");
    expect(Array.from(planSelect.options).map((o) => o.value)).toEqual([
      "",
      "12-Session Plan",
      "20-Session Plan",
      "24-Session Plan",
      "Custom Sessions",
      "Not sure — help me choose",
    ]);
    expect(Array.from(planSelect.options).map((o) => o.text)).toContain("Gói 12 buổi");

    // Click package demo CTA inside #goi-tap -> resets to demo intent, points to #tu-van, hides plan dropdown
    const packageSection = pageContainer.querySelector("#goi-tap")!;
    const packageDemoCta = Array.from(packageSection.querySelectorAll("a")).find(
      (a) => a.getAttribute("href") === "#tu-van" && /Yêu cầu buổi trải nghiệm/i.test(a.textContent || ""),
    );
    expect(packageDemoCta).toBeDefined();
    fireEvent.click(packageDemoCta!);
    expect(selectedIntent()).toBe("Buổi trải nghiệm miễn phí");
    expect(pageContainer.querySelector('select[name="pv-plan"]')).toBeNull();

    // Trigger VI validation errors
    fireEvent.click(pageContainer.querySelector('button[type="submit"]')!);
    await waitFor(() => {
      expect(screen.getByText("Vui lòng nhập họ và tên của bạn")).toBeTruthy();
      expect(screen.getByText("Vui lòng nhập số WhatsApp hợp lệ")).toBeTruthy();
      expect(screen.getByText("Vui lòng chọn trình độ hiện tại của bạn")).toBeTruthy();
    });

    // Select localized option label, verify canonical English value is submitted, and check localized done state
    const levelSelect = pageContainer.querySelector('select[name="pv-level"]') as HTMLSelectElement;
    expect(Array.from(levelSelect.options).map((o) => o.value)).toEqual([
      "",
      "Complete Beginner",
      "Some Yoga Experience",
      "Regular or Advanced Practitioner",
    ]);
    expect(Array.from(levelSelect.options).map((o) => o.text)).toContain("Người mới bắt đầu hoàn toàn");

    fireEvent.change(pageContainer.querySelector('input[name="pv-name"]')!, { target: { value: "Minh Nguyen" } });
    fireEvent.change(pageContainer.querySelector('input[type="tel"]')!, { target: { value: "84912345678" } });
    fireEvent.change(levelSelect, { target: { value: "Complete Beginner" } });
    fireEvent.change(pageContainer.querySelector('select[name="pv-language"]')!, { target: { value: "Vietnamese" } });

    vi.mocked(submitLead).mockResolvedValueOnce({ outcome: "accepted" });
    fireEvent.click(pageContainer.querySelector('button[type="submit"]')!);

    await waitFor(() => expect(screen.getByText("Đã nhận yêu cầu.")).toBeTruthy());
    const submittedPayload = vi.mocked(submitLead).mock.calls[0]?.[0];
    expect(submittedPayload?.experience_level).toBe("Complete Beginner");
    expect(submittedPayload?.meta?.preferred_language).toBe("Vietnamese");
    expect(submittedPayload?.meta?.funnel).toBe("private_yoga_demo");
    expect(submittedPayload?.meta?.plan_sessions).toBeNull();

    // Post-submit VI copy + /vi/lop-yoga-online link
    expect(screen.getByText("Chúng tôi xem yêu cầu của bạn")).toBeTruthy();
    expect(screen.getByRole("link", { name: /Nhắn cho chúng tôi qua WhatsApp/i })).toBeTruthy();
    const compareLink = screen.getByRole("link", { name: /Xem các lớp nhóm trực tiếp/i });
    expect(compareLink.getAttribute("href")).toBe("/vi/lop-yoga-online");
  });
});
