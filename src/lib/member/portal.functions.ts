import { createServerFn } from "@tanstack/react-start";
import { setResponseHeaders } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { OwnerDirectory, PortalSnapshot, SessionRequest, StaffMember, StaffRoster, TrainingStep } from "./portal-model";

const uuid = z.string().uuid();
const stamp = z.string().datetime({ offset: true });
const meet = z.string().regex(/^https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/);

const commandSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("roster") }).strict(),
  z.object({ action: z.literal("member"), member: uuid }).strict(),
  z.object({
    action: z.literal("link"), email: z.string().trim().email().max(254), name: z.string().trim().min(1).max(120),
    timezone: z.string().trim().min(1).max(64), teacher: uuid,
  }).strict(),
  z.object({
    action: z.literal("package"), member: uuid, title: z.string().trim().min(1).max(120),
    count: z.number().int().min(1).max(100), minutes: z.number().int().min(15).max(180),
    amount: z.number().int().positive().max(1_000_000_000), currency: z.enum(["USD", "GBP", "EUR", "VND", "INR"]),
    receipt: z.string().trim().regex(/^[A-Za-z0-9][A-Za-z0-9._:/-]{3,79}$/), expires: stamp.nullable(),
  }).strict(),
  z.object({
    action: z.literal("schedule"), member: uuid, order: uuid.nullable(), start: stamp, meet, request: uuid,
  }).strict(),
  z.object({ action: z.literal("settle"), booking: uuid, outcome: z.enum(["completed", "cancelled"]) }).strict(),
]);

type Command = z.infer<typeof commandSchema>;
type Rpc = { rpc(name: string, params?: Record<string, unknown>): PromiseLike<{ data: unknown; error: { code?: string } | null }> };
type StaffResult = { kind: "roster"; data: StaffRoster } | { kind: "member"; data: StaffMember } | { kind: "saved" };

function noStore() {
  setResponseHeaders(new Headers({
    "Cache-Control": "private, no-store",
    "X-Robots-Tag": "noindex, nofollow",
  }));
}

async function request<T>(supabase: unknown, name: string, parameters?: Record<string, unknown>): Promise<T> {
  noStore();
  const { data, error } = await (supabase as Rpc).rpc(name, parameters);
  if (error?.code === "42501") throw new Error("Member team access requires two-step verification.");
  if (error) throw new Error("Unable to complete the request. Check access and entries, then try again.");
  return data as T;
}

export const getMemberPortal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(({ context }) => request<PortalSnapshot | null>(context.supabase, "member_portal_snapshot"));

export const runMemberStaffCommand = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => commandSchema.parse(input))
  .handler(async ({ data, context }): Promise<StaffResult> => {
    const rpc = <T,>(name: string, parameters?: Record<string, unknown>) =>
      request<T>(context.supabase, "member_portal_" + name, parameters);
    switch (data.action) {
      case "roster": return { kind: "roster", data: await rpc("staff_roster") };
      case "member": return { kind: "member", data: await rpc("staff_member", { p_member: data.member }) };
      case "link":
        await rpc("link_member", { p_email: data.email, p_name: data.name, p_timezone: data.timezone, p_teacher: data.teacher });
        break;
      case "package":
        await rpc("record_package", {
          p_member: data.member, p_title: data.title, p_count: data.count, p_minutes: data.minutes, p_amount: data.amount,
          p_currency: data.currency, p_receipt: data.receipt, p_expires: data.expires,
        });
        break;
      case "schedule":
        await rpc("schedule", { p_member: data.member, p_order: data.order, p_start: data.start, p_meet: data.meet, p_request: data.request });
        break;
      case "settle":
        await rpc("settle_session", { p_booking: data.booking, p_outcome: data.outcome });
    }
    return { kind: "saved" };
  });

export type { Command };

export const getOwnerDirectory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ search: z.string().trim().max(100), offset: z.number().int().nonnegative().max(1_000_000), teacher: uuid.nullable() }).strict())
  .handler(({ data, context }) => request<OwnerDirectory>(context.supabase, "member_portal_owner_directory", {
    p_search: data.search, p_offset: data.offset, p_teacher: data.teacher,
  }));

export const updateTeacherTraining = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ teacher: uuid, step: z.enum(["orientation", "online_setup", "practice_class"]), done: z.boolean() }).strict())
  .handler(async ({ data, context }) => {
    await request<null>(context.supabase, "member_portal_owner_training", {
      p_teacher: data.teacher, p_step: data.step, p_done: data.done,
    });
  });

export const getTeacherTraining = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(({ context }) => request<Record<TrainingStep, boolean> | null>(context.supabase, "member_portal_teacher_training"));

export const getSessionRequests = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(({ context }) => request<SessionRequest[]>(context.supabase, "member_portal_requests"));

export const requestMemberSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ starts: stamp }).strict())
  .handler(({ data, context }) => request<string>(context.supabase, "member_portal_request_session", { p_starts: data.starts }));

export const manageSessionRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.discriminatedUnion("action", [
    z.object({ request: uuid, action: z.enum(["withdraw", "decline"]) }).strict(),
    z.object({ request: uuid, action: z.literal("confirm"), order: uuid.nullable(), meet }).strict(),
  ]))
  .handler(({ data, context }) => request<null>(context.supabase, "member_portal_manage_request", {
    p_request: data.request, p_action: data.action,
    p_order: data.action === "confirm" ? data.order : null,
    p_meet: data.action === "confirm" ? data.meet : null,
  }));

export const cancelOwnBooking = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ booking: uuid, acceptLate: z.boolean() }).strict())
  .handler(({ data, context }) => request<string>(context.supabase, "member_portal_cancel_own_booking", {
    p_booking: data.booking, p_accept_late: data.acceptLate,
  }));

export const provisionTeacher = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ email: z.string().trim().email().max(254), name: z.string().trim().min(1).max(120), timezone: z.string().trim().min(1).max(64) }).strict())
  .handler(({ data, context }) => request<string>(context.supabase, "member_portal_owner_provision_teacher", {
    p_email: data.email, p_name: data.name, p_timezone: data.timezone,
  }));

export const getRecentCancellations = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(({ context }) => request<Array<{ id: string; startsAt: string; status: string; recordedAt: string; member: string; teacher: string | null }>>(
    context.supabase, "member_portal_recent_cancellations",
  ));

// The server reads only provider availability from GoTrue's public settings.
export const getPortalAuthOptions = createServerFn({ method: "GET" }).handler(async () => {
  noStore();
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return { google: false, email: true };
  try {
    const response = await fetch(new URL("/auth/v1/settings", url), { headers: { apikey: key }, signal: AbortSignal.timeout(3000) });
    if (!response.ok) return { google: false, email: true };
    const settings = await response.json() as { external?: { google?: boolean; email?: boolean } };
    return { google: settings.external?.google === true, email: settings.external?.email !== false };
  } catch {
    return { google: false, email: true };
  }
});
