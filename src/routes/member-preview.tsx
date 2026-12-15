import { createFileRoute, notFound, useRouterState } from "@tanstack/react-router";
import { OwnerWorkspace } from "@/lib/member/owner-view";
import { sampleData } from "@/lib/member/member-preview-data";
import { MemberDashboard, TeacherDashboard } from "@/lib/member/portal-view";
import type { PortalSnapshot } from "@/lib/member/portal-model";

export const Route = createFileRoute("/member-preview")({
  ssr: false,
  beforeLoad: () => { if (!import.meta.env.DEV) throw notFound(); },
  head: () => ({ meta: [{ title: "Portal preview | Yog Jivan" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: Preview,
});

const now = Date.parse("2026-12-10T10:00:00Z");
const member: PortalSnapshot = {
  name: "Asha", code: "YJ-M-0102", role: "member", timezone: "Europe/London", teacher: "Sample Teacher",
  packages: [{ id: "sample", title: "12 private online sessions", total: 12, status: "paid", frozen: false,
    available: 3, completed: 7, reserved: 2, expiresAt: "2027-03-31T23:59:00Z" }],
  sessions: [
    { id: "sample-next", startsAt: "2026-12-11T10:30:00Z", duration: 60, status: "booked", kind: "pack_session", teacher: "Sample Teacher" },
    { id: "sample-next-2", startsAt: "2026-12-15T10:30:00Z", duration: 60, status: "booked", kind: "pack_session", teacher: "Sample Teacher" },
    { id: "sample-past", startsAt: "2026-12-06T10:30:00Z", duration: 60, status: "completed", kind: "pack_session", teacher: "Sample Teacher" },
  ],
};
const teacher: PortalSnapshot = {
  name: "Sample Teacher", code: "YJ-T-0101", role: "teacher", timezone: "Asia/Kolkata", teacher: null, packages: [],
  sessions: [
    ...member.sessions.map(s => ({ ...s, participant: "Asha Example" })),
    { id: "sample-other", startsAt: "2026-12-11T12:00:00Z", duration: 60, status: "booked", kind: "demo", teacher: "Sample Teacher", participant: "Sam Example" },
  ],
};
const training = { orientation: true, online_setup: true, practice_class: false };

function Preview() {
  const pathname = useRouterState({ select: state => state.location.pathname.replace(/\/+$/, "") });
  return <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
    <p className="mb-5 text-sm text-muted-foreground">Yog Jivan · Sample data · 10 Dec 2026</p>
    {pathname === "/member-preview/owner" ? <OwnerWorkspace name="Sample Owner" timezone="Asia/Ho_Chi_Minh" preview={sampleData} />
      : pathname === "/member-preview/teacher" ? <TeacherDashboard value={teacher} previewTraining={training} now={now} />
      : <MemberDashboard value={member} now={now} />}
  </main>;
}
