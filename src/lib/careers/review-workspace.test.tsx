// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const { access, list, detail } = vi.hoisted(() => ({ access: vi.fn(), list: vi.fn(), detail: vi.fn() }));
vi.mock("@/lib/careers/admin.functions", () => ({
  getMyRecruitmentAccess: access, listApplications: list, getApplication: detail,
  addNote: vi.fn(), deleteApplication: vi.fn(), exportApplicationsCsv: vi.fn(),
  purgeExpiredApplications: vi.fn(), updateApplication: vi.fn(), updateRecruitmentSettings: vi.fn(),
}));

import { SCORE_FIELDS } from "@/lib/careers/scorecard";
import { Route } from "@/routes/admin.recruitment";

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe("recruitment review workspace", () => {
  it("lets a reviewer filter, open an application and check score progress without manager controls", async () => {
    const applicant = {
      id: "f0000000-0000-4000-8000-000000000001", reference: "YJT-AAAAA-BBBBB",
      full_name: "Synthetic Applicant", status: "interview", score_total: null, eligibility_flags: [],
      created_at: "2026-12-08T04:00:00Z", interview_at: "2026-12-09T07:00:00Z",
      email: "example@example.invalid", whatsapp: "+12025550148",
      answers: { step1: { qualificationLevel: "diploma", experience: "3_5", english: "advanced" }, step3: { days: ["mon"], setupReady: "ready" } },
      attribution: { utm_source: "test" }, receipt_status: "not_configured",
    };
    access.mockResolvedValue({ role: "reviewer" });
    list.mockResolvedValue({ rows: [applicant], pageSize: 20, total: 1, jobRole: { openings: 10, status: "open" } });
    detail.mockResolvedValue({ app: applicant, notes: [], events: [], staff: [] });

    const Page = Route.options.component!;
    render(<Page />);
    expect(await screen.findByText(/12:30 IST · .*14:00 ICT/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /^Interview$/ }));
    await waitFor(() => expect(list).toHaveBeenLastCalledWith({ data: expect.objectContaining({ status: "interview", page: 1 }) }));
    fireEvent.click(await screen.findByRole("button", { name: "Synthetic Applicant" }));
    expect(await screen.findByRole("heading", { name: "Applicant summary" })).toBeTruthy();
    expect(screen.getByText("Diploma in Yoga")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Open WhatsApp" }).getAttribute("href")).toBe("https://wa.me/12025550148");
    expect(screen.queryByText("Manager settings and exports")).toBeNull();
    expect(screen.getByText(/0 of 6 areas scored/)).toBeTruthy();
    for (const item of SCORE_FIELDS) fireEvent.change(screen.getByLabelText(`${item.label} / ${item.max}`), { target: { value: String(item.max) } });
    expect(screen.getByText(/6 of 6 areas scored · 100 \/ 100/)).toBeTruthy();
  });
});
