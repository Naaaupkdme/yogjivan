import type { OwnerDirectory } from "./portal-model";

export const sampleData: OwnerDirectory = {
  memberCount: 3, matching: 3, upcomingCount: 2,
  members: [
    { id: "a", name: "Sample Member", email: "sample.member@example.test", code: "YJ-M-0101", timezone: "Europe/London", teacher: "Sample Teacher" },
    { id: "b", name: "Asha Example", email: "asha@example.test", code: "YJ-M-0102", timezone: "Asia/Kolkata", teacher: "Sample Teacher" },
    { id: "c", name: "Mai Example", email: "mai@example.test", code: "YJ-M-0103", timezone: "Asia/Ho_Chi_Minh", teacher: "Linh Example" },
  ],
  teachers: [
    { id: "t1", name: "Sample Teacher", timezone: "Asia/Kolkata", members: 2, training: { orientation: true, online_setup: true, practice_class: false } },
    { id: "t2", name: "Linh Example", timezone: "Asia/Ho_Chi_Minh", members: 1, training: { orientation: true, online_setup: true, practice_class: true } },
  ],
  upcoming: [
    { id: "s1", memberId: "a", startsAt: "2026-12-13T10:30:00Z", duration: 60, status: "booked", kind: "pack_session", teacher: "Sample Teacher", participant: "Sample Member" },
    { id: "s2", memberId: "c", startsAt: "2026-12-13T12:00:00Z", duration: 60, status: "booked", kind: "demo", teacher: "Linh Example", participant: "Mai Example" },
  ],
};
