export type PortalRole = "member" | "teacher" | "staff" | "admin";

export interface PortalPackage {
  id: string;
  title: string;
  total: number;
  status: string;
  expiresAt: string | null;
  frozen: boolean;
  available: number;
  completed: number;
  reserved: number;
}

export interface PortalSession {
  id: string;
  startsAt: string;
  duration: number;
  status: string;
  kind: "demo" | "pack_session";
  teacher: string | null;
  participant?: string | null;
  meetUrl?: string | null;
  canCancel?: boolean;
  freeCancelUntil?: string | null;
}

export interface PortalSnapshot {
  name: string;
  code: string;
  role: PortalRole;
  timezone: string;
  teacher: string | null;
  packages: PortalPackage[];
  sessions: PortalSession[];
}

export interface StaffRoster {
  members: { id: string; name: string; code: string; teacherId: string | null }[];
  teachers: { id: string; name: string }[];
}

export interface StaffMember {
  packages: { id: string; title: string; available: number; duration: number; expiresAt: string | null }[];
  sessions: PortalSession[];
}

export function safeMeetUrl(url: string | null | undefined) {
  return url && /^https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/.test(url) ? url : null;
}

export function packageState(pack: PortalPackage, now: number) {
  if (pack.frozen || pack.status !== "paid") return "inactive";
  if (pack.expiresAt && Date.parse(pack.expiresAt) <= now) return "expired";
  if (pack.available === 0) return "empty";
  if (pack.available <= 3) return "low";
  if (pack.available <= 5) return "running-low";
  return "active";
}

export function sortSessions(sessions: PortalSession[], now: number) {
  const next: PortalSession[] = [];
  const history: PortalSession[] = [];
  for (const session of sessions) {
    if (session.status === "booked" && Date.parse(session.startsAt) + session.duration * 60_000 >= now) next.push(session);
    else history.push(session);
  }
  return {
    next: next.sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt)),
    history: history.sort((a, b) => Date.parse(b.startsAt) - Date.parse(a.startsAt)),
  };
}

export function sessionDate(iso: string, timezone: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone, weekday: "short", day: "numeric", month: "short", year: "numeric",
    hour: "numeric", minute: "2-digit", timeZoneName: "short",
  }).format(new Date(iso));
}

export const trainingSteps = [
  ["orientation", "Yog Jivan orientation"],
  ["online_setup", "Camera, audio and teaching space"],
  ["practice_class", "Observed practice class"],
] as const;

export type TrainingStep = (typeof trainingSteps)[number][0];
export type DirectoryQuery = { search: string; offset: number; teacher: string | null };

export interface OwnerDirectory {
  memberCount: number;
  matching: number;
  upcomingCount: number;
  members: { id: string; code: string; name: string; timezone: string; teacher: string | null; email: string | null }[];
  teachers: { id: string; name: string; timezone: string; members: number; training: Record<TrainingStep, boolean> }[];
  upcoming: (PortalSession & { memberId: string })[];
}

export const workspaceByRole = {
  member: "practice", teacher: "teaching", admin: "owner", staff: "staff",
} as const;

export const workspaceLabels = {
  practice: "Member dashboard", teaching: "Teacher dashboard", owner: "Owner dashboard", staff: "Staff workspace",
} as const;

export interface SessionRequest {
  id: string;
  startsAt: string;
  status: "pending" | "confirmed" | "withdrawn" | "declined";
  memberId: string | null;
  member: string | null;
  teacher: string;
}
