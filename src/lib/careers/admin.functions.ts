// Recruitment admin server functions. Every call is authenticated (bearer) and
// runs as the signed-in user, so database row security enforces reviewer/manager
// permissions on rows, exports and deletion — not only the visible dashboard.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { SCORE_FIELDS, scorePatchSchema, statusSchema, toCsv, scoreTotal, VERIFICATION_CHECKS } from "./scorecard";

type Ctx = { supabase: any; userId: string };
type ApplicationSummary = {
  id: string; reference: string; full_name: string; status: string; eligibility_flags: string[];
  created_at: string; interview_at: string | null; score_total: number | null;
};
type StaffMember = { user_id: string; role: "reviewer" | "manager" };


async function roleOf(ctx: Ctx): Promise<"manager" | "reviewer" | null> {
  const [m, r] = await Promise.all([
    ctx.supabase.rpc("has_recruitment_role", { _user_id: ctx.userId, _role: "manager" }),
    ctx.supabase.rpc("has_recruitment_role", { _user_id: ctx.userId, _role: "reviewer" }),
  ]);
  if (m.data === true) return "manager";
  if (r.data === true) return "reviewer";
  return null;
}
function deny(): never { throw new Response("Forbidden", { status: 403 }); }
async function requireRole(ctx: Ctx, need: "reviewer" | "manager") {
  const role = await roleOf(ctx);
  if (!role || (need === "manager" && role !== "manager")) deny();
  return role;
}

export const getMyRecruitmentAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => ({ role: await roleOf(context as Ctx) }));

const listSchema = z.object({
  q: z.string().trim().max(100).optional().default(""),
  status: z.string().max(30).optional().default(""),
  flagged: z.boolean().optional().default(false),
  page: z.number().int().min(1).max(1000).optional().default(1),
});
const PAGE = 20;

export const listApplications = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => listSchema.parse(d))
  .handler(async ({ data, context }) => {
    const ctx = context as Ctx;
    const role = await requireRole(ctx, "reviewer");
    let q = ctx.supabase.from("teacher_applications")
      .select("id, reference, full_name, status, eligibility_flags, attribution, created_at, assigned_reviewer, interview_at, " + SCORE_FIELDS.map((f) => f.key).join(", "), { count: "exact" })
      .order("created_at", { ascending: false })
      .range((data.page - 1) * PAGE, data.page * PAGE - 1);
    if (data.status && statusSchema.safeParse(data.status).success) q = q.eq("status", data.status);
    if (data.flagged) q = q.neq("eligibility_flags", "{}");
    if (data.q) {
      const safe = data.q.replace(/[^\p{L}\p{M}\p{N} @.+-]/gu, " ").trim();
      if (safe) q = q.or(`full_name.ilike.%${safe}%,email.ilike.%${safe}%,reference.ilike.%${safe}%`);
    }
    const { data: rows, error, count } = await q;
    if (error) throw new Error("Could not load applications");
    const { data: settings } = await ctx.supabase.from("recruitment_settings").select("*").eq("id", 1).maybeSingle();
    const { data: jobRole } = await ctx.supabase.from("recruitment_job_roles").select("slug, status, openings, date_posted").eq("slug", "online-yoga-teacher").maybeSingle();
    return {
      role,
      rows: (rows ?? []).map((r: any) => ({ ...r, score_total: scoreTotal(r) })) as ApplicationSummary[],
      total: count ?? 0,
      pageSize: PAGE,
      settings,
      jobRole,
    };
  });

const idSchema = z.object({ id: z.string().uuid() });

export const getApplication = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => idSchema.parse(d))
  .handler(async ({ data, context }) => {
    const ctx = context as Ctx;
    const role = await requireRole(ctx, "reviewer");
    const { data: app } = await ctx.supabase.from("teacher_applications")
      .select("id, reference, role_slug, full_name, email, whatsapp, answers, eligibility_flags, attribution, notice_version, notice_acknowledged_at, future_vacancies_consent, status, assigned_reviewer, interview_at, verification, receipt_status, created_at, updated_at, " + SCORE_FIELDS.map((f) => f.key).join(", "))
      .eq("id", data.id).maybeSingle();
    if (!app) throw new Response("Not found", { status: 404 });
    const [{ data: notes }, { data: events }, { data: staff }] = await Promise.all([
      ctx.supabase.from("teacher_application_notes").select("id, author, body, created_at").eq("application_id", data.id).order("created_at"),
      ctx.supabase.from("teacher_application_events").select("id, actor, action, from_status, to_status, created_at").eq("application_id", data.id).order("created_at"),
      role === "manager" ? ctx.supabase.from("recruitment_staff_roles").select("user_id, role") : Promise.resolve({ data: [] }),
    ]);
    return { role, me: ctx.userId, app: { ...app, score_total: scoreTotal(app) }, notes: notes ?? [], events: events ?? [], staff: (staff ?? []) as StaffMember[] };
  });

const verificationSchema = z.object(Object.fromEntries(VERIFICATION_CHECKS.map((c) => [c.key, z.boolean().optional()]))).strict();
const updateSchema = z.object({
  id: z.string().uuid(),
  status: statusSchema.optional(),
  interview_at: z.string().datetime({ offset: true }).nullable().optional(),
  assigned_reviewer: z.string().uuid().nullable().optional(),
  verification: verificationSchema.optional(),
  scores: scorePatchSchema.optional(),
}).strict();

export const updateApplication = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => updateSchema.parse(d))
  .handler(async ({ data, context }) => {
    const ctx = context as Ctx;
    const role = await requireRole(ctx, "reviewer");
    if (data.assigned_reviewer !== undefined && role !== "manager") deny();
    const patch: Record<string, unknown> = {};
    if (data.status) patch["status"] = data.status;
    if (data.interview_at !== undefined) patch["interview_at"] = data.interview_at;
    if (data.assigned_reviewer !== undefined) patch["assigned_reviewer"] = data.assigned_reviewer;
    if (data.verification) patch["verification"] = data.verification;
    if (data.scores) Object.assign(patch, data.scores);
    if (Object.keys(patch).length === 0) return { ok: true };
    const { error } = await ctx.supabase.from("teacher_applications").update(patch).eq("id", data.id);
    if (error) throw new Error("Update failed");
    const action = data.scores ? "scores_updated" : data.verification ? "verification_updated" : data.interview_at !== undefined ? "interview_updated" : data.assigned_reviewer !== undefined ? "reviewer_assigned" : null;
    if (action) await ctx.supabase.from("teacher_application_events").insert({ application_id: data.id, actor: ctx.userId, action });
    return { ok: true };
  });

export const addNote = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid(), body: z.string().trim().min(1).max(2000) }).parse(d))
  .handler(async ({ data, context }) => {
    const ctx = context as Ctx;
    await requireRole(ctx, "reviewer");
    const { error } = await ctx.supabase.from("teacher_application_notes").insert({ application_id: data.id, author: ctx.userId, body: data.body });
    if (error) throw new Error("Could not save note");
    return { ok: true };
  });

export const deleteApplication = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid(), confirmReference: z.string().max(30) }).parse(d))
  .handler(async ({ data, context }) => {
    const ctx = context as Ctx;
    await requireRole(ctx, "manager");
    const { data: row } = await ctx.supabase.from("teacher_applications").select("reference").eq("id", data.id).maybeSingle();
    if (!row || row.reference !== data.confirmReference) throw new Error("Reference does not match");
    const { error } = await ctx.supabase.from("teacher_applications").delete().eq("id", data.id);
    if (error) throw new Error("Delete failed");
    return { ok: true };
  });

export const exportApplicationsCsv = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const ctx = context as Ctx;
    await requireRole(ctx, "manager");
    const { data: rows, error } = await ctx.supabase.from("teacher_applications")
      .select("reference, created_at, status, full_name, email, whatsapp, eligibility_flags, attribution, answers, " + SCORE_FIELDS.map((f) => f.key).join(", "))
      .order("created_at", { ascending: false }).limit(5000);
    if (error) throw new Error("Export failed");
    const header = ["Reference", "Submitted", "Status", "Name", "Email", "WhatsApp", "Flags", "Source", "Campaign", "Creative", "City", "State", "Qualification", "Experience", "English", "Formats", "Score total"];
    const body = (rows ?? []).map((r: any) => [
      r.reference, r.created_at, r.status, r.full_name, r.email, r.whatsapp, r.eligibility_flags,
      r.attribution?.utm_source ?? "", r.attribution?.utm_campaign ?? "", r.attribution?.utm_content ?? "",
      r.answers?.step1?.city ?? "", r.answers?.step1?.state ?? "", r.answers?.step1?.qualificationTitle || r.answers?.step1?.qualificationLevel || "",
      r.answers?.step1?.experience ?? "", r.answers?.step1?.english ?? "", r.answers?.step2?.formats ?? [], scoreTotal(r) ?? "incomplete",
    ]);
    return { csv: toCsv([header, ...body]), count: body.length };
  });

const settingsSchema = z.object({
  roleStatus: z.enum(["open", "paused", "closed"]),
  datePosted: z.string().date().nullable(),
  retentionPolicy: z.string().trim().min(1).max(1000).nullable(),
  retentionDays: z.number().int().min(30).max(3650).nullable(),
  reviewersNominated: z.boolean(),
}).strict();

export const updateRecruitmentSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => settingsSchema.parse(d))
  .handler(async ({ data, context }) => {
    const ctx = context as Ctx;
    await requireRole(ctx, "manager");
    const { error } = await ctx.supabase.rpc("configure_teacher_recruitment", {
      p_status: data.roleStatus, p_date: data.datePosted, p_policy: data.retentionPolicy,
      p_days: data.retentionDays, p_nominated: data.reviewersNominated,
    });
    if (error) throw new Error("Could not update recruitment settings");
    return { ok: true };
  });

/** Deletes applications older than the owner-set retention period. Disabled until set. */
export const purgeExpiredApplications = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const ctx = context as Ctx;
    await requireRole(ctx, "manager");
    const { data: s } = await ctx.supabase.from("recruitment_settings").select("retention_days").eq("id", 1).maybeSingle();
    if (!s?.retention_days) throw new Error("Set a retention period first");
    const cutoff = new Date(Date.now() - s.retention_days * 86_400_000).toISOString();
    const { data, error } = await ctx.supabase.from("teacher_applications").delete().lt("created_at", cutoff).select("id");
    if (error) throw new Error("Purge failed");
    return { deleted: (data ?? []).length };
  });
