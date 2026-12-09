import { createFileRoute, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { OwnerWorkspace } from "@/lib/member/owner-view";
import { sampleData } from "@/lib/member/member-preview-data";
import { MemberDashboard, secondary } from "@/lib/member/portal-view";
import type { PortalSnapshot } from "@/lib/member/portal-model";

export const Route = createFileRoute("/member-preview")({
  beforeLoad: () => { if (!import.meta.env.DEV) throw notFound(); },
  head: () => ({ meta: [{ title: "Member portal preview | Yog Jivan" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: Preview,
});

const fixture: PortalSnapshot = {
  name: "Sample Member", code: "YJ-M-0101", role: "member", timezone: "Europe/London", teacher: "Yog Jivan Teacher",
  packages: [{ id: "sample", title: "12 private online sessions", total: 12, status: "paid", frozen: false,
    available: 3, completed: 8, reserved: 1, expiresAt: "2027-03-31T23:59:00Z" }],
  sessions: [
    { id: "next", startsAt: "2026-12-13T10:30:00Z", duration: 60, status: "booked", kind: "pack_session", teacher: "Yog Jivan Teacher" },
    { id: "past", startsAt: "2026-12-06T10:30:00Z", duration: 60, status: "completed", kind: "pack_session", teacher: "Yog Jivan Teacher" },
  ],
};

function Preview() {
  const [view, setView] = useState<"Member" | "Teacher" | "Owner">("Member");
  const value: PortalSnapshot = view === "Teacher"
    ? { ...fixture, role: "teacher", code: "YJ-T-0101", name: "Sample Teacher", teacher: null,
      packages: [], sessions: fixture.sessions.map(s => ({ ...s, participant: "Sample Member" })) }
    : fixture;
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Yog Jivan · Sample data</p>
        <nav aria-label="Preview role" className="flex flex-wrap gap-2">{(["Member", "Teacher", "Owner"] as const).map(role => <button key={role} type="button" className={secondary} aria-pressed={view === role} onClick={() => setView(role)}>{role}</button>)}</nav>
      </div>
      {view === "Owner" ? <OwnerWorkspace name="Sample Owner" timezone="Asia/Ho_Chi_Minh" preview={sampleData} />
        : <MemberDashboard value={value} now={Date.parse("2026-12-09T10:00:00Z")} />}
    </main>
  );
}
