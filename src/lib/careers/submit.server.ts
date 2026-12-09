// Server-only teacher application intake. Dependencies are injectable for tests.
import { createHash, createHmac, randomBytes } from "crypto";
import { applicationSchema, canonicalJson, eligibilityFlags, normalizeWhatsApp, type Application } from "./schema";
import { NOTICE_VERSION, ROLE_TITLE, SITE } from "./content";
import { sendReceipt, type ReceiptProvider } from "./receipt";
import { isWhatsAppPilotActive, sendWhatsAppReceipt } from "./whatsapp-receipt.server";

export type RpcResult = { outcome: "accepted" | "replay" | "conflict" | "closed" | "unknown_role" | "rate_limited"; reference?: string; id?: string };
export type IntakeDeps = {
  rpc: (args: Record<string, unknown>) => Promise<RpcResult>;
  ipKey: () => Promise<string | null>;
  whatsappReceipt?: (application: { id: string; reference: string; firstName: string; whatsapp: string }) => Promise<void>;
  notifyStaff?: (application: { id: string; reference: string }) => Promise<void>;
  receipt?: { enabled: () => Promise<boolean>; provider: ReceiptProvider | null; record: (id: string, status: string) => Promise<void> };
};
export type IntakeResponse = { status: number; body: { ok: boolean; reference?: string; error?: string; fields?: Record<string, string> } };

const REF_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function newReference(): string {
  const b = randomBytes(10);
  let s = "";
  for (let i = 0; i < 10; i++) s += REF_ALPHABET[b[i]! % REF_ALPHABET.length];
  return `YJT-${s.slice(0, 5)}-${s.slice(5)}`;
}

export function payloadHash(a: Application): string {
  const { idempotencyKey: _k, hp: _h, ...rest } = a;
  return createHash("sha256").update(canonicalJson(rest)).digest("hex");
}

function fieldErrors(issues: { path: (string | number)[]; message: string }[]) {
  const out: Record<string, string> = {};
  for (const i of issues) {
    const key = i.path.filter((p) => typeof p === "string" && !/^step\d$/.test(p)).join(".") || "form";
    if (!out[key]) out[key] = i.message;
  }
  return out;
}

export async function handleApplication(json: unknown, ip: string | null, deps: IntakeDeps): Promise<IntakeResponse> {
  const parsed = applicationSchema.safeParse(json);
  if (!parsed.success) return { status: 400, body: { ok: false, error: "Please check the highlighted fields.", fields: fieldErrors(parsed.error.issues) } };
  const a = parsed.data;
  if (a.hp.trim()) return { status: 400, body: { ok: false, error: "We could not accept this submission." } };

  const whatsapp = normalizeWhatsApp(a.step1.whatsappCountry, a.step1.whatsappLocal)!;
  const utm = Object.fromEntries(Object.entries(a.utm).filter(([k, v]) => /^utm_(source|medium|campaign|content)$/.test(k) && /^[a-z0-9_.-]{1,40}$/i.test(v)));
  const { fullName, email, whatsappCountry: _c, whatsappLocal: _l, ...step1Rest } = a.step1;
  const answers = {
    step1: step1Rest, step2: a.step2, step3: a.step3,
    ...(a.step4.whatsappConsent ? { contact: { whatsapp_application_updates: true } } : {}),
  };

  let r: RpcResult;
  try {
    const key = await deps.ipKey();
    if (!key) throw new Error("rate_limit_key_missing");
    const ipHash = createHmac("sha256", key).update(`careers-ip:${ip ?? "unknown"}`).digest("hex");
    r = await deps.rpc({
      p_role_slug: a.role, p_idempotency_key: a.idempotencyKey, p_payload_hash: payloadHash(a), p_ip_hash: ipHash,
      p_full_name: fullName, p_email: email, p_whatsapp: whatsapp, p_answers: answers, p_flags: eligibilityFlags(a),
      p_attribution: utm, p_notice_version: NOTICE_VERSION, p_future_consent: a.step4.futureConsent, p_reference: newReference(),
    });
  } catch {
    console.warn("Careers intake unavailable while saving an application");
    return { status: 503, body: { ok: false, error: "We could not save your application right now. Your answers are still here — please try again in a moment." } };
  }
  switch (r.outcome) {
    case "accepted":
    case "replay": {
      if (r.outcome === "accepted" && r.id && r.reference && a.step4.whatsappConsent && deps.whatsappReceipt) {
        try {
          await deps.whatsappReceipt({ id: r.id, reference: r.reference, firstName: fullName.split(/\s+/)[0]!, whatsapp });
        } catch {
          console.warn("recruitment WhatsApp receipt outcome could not be recorded");
        }
      }
      if (r.outcome === "accepted" && r.id && r.reference && deps.notifyStaff) {
        try {
          await deps.notifyStaff({ id: r.id, reference: r.reference });
        } catch {
          console.warn("recruitment notification could not be recorded");
        }
      }
      if (r.outcome === "accepted" && deps.receipt && r.id) {
        try {
          const status = await sendReceipt(deps.receipt.provider, await deps.receipt.enabled(), email, r.reference!);
          await deps.receipt.record(r.id, status);
        } catch { /* receipt never invalidates a saved application */ }
      }
      return { status: 200, body: { ok: true, reference: r.reference! } };
    }
    case "conflict":
      return { status: 409, body: { ok: false, error: "This submission changed after it was sent. Please reload the form and submit again." } };
    case "closed":
      return { status: 409, body: { ok: false, error: "Applications for this role are not open at the moment." } };
    case "rate_limited":
      return { status: 429, body: { ok: false, error: "Please wait before submitting again. For help with an application, contact Yog Jivan." } };
    default:
      return { status: 404, body: { ok: false, error: "This role is not available." } };
  }
}

/** Production wiring: service-role client loaded lazily, server only. */
export async function liveDeps(): Promise<IntakeDeps> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const admin = supabaseAdmin as any;
  return {
    rpc: async (args) => {
      const { data, error } = await admin.rpc("submit_teacher_application", args);
      if (error || !data) throw new Error("persist_failed");
      return data as RpcResult;
    },
    ipKey: async () => {
      const { data } = await admin.from("automation_settings").select("fingerprint_key").eq("id", 1).maybeSingle();
      return (data?.fingerprint_key as string | undefined) ?? process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? null;
    },
    whatsappReceipt: async ({ id, ...recipient }) => {
      const record = async (action: string) => {
        const { error } = await admin.from("teacher_application_events").insert({ application_id: id, action });
        if (error) throw new Error("recruitment WhatsApp event unavailable");
      };
      if (process.env.WATI_CAREERS_ENABLED !== "true" || !process.env.WATI_CAREERS_API_TOKEN?.trim()) {
        await record("whatsapp_receipt_unconfigured");
        return;
      }
      if (!isWhatsAppPilotActive(process.env.WATI_CAREERS_PILOT_START_UTC, Date.now())) {
        await record("whatsapp_receipt_pilot_inactive");
        return;
      }
      // Only the request which inserted the application can reach this point.
      // Log before transmission so an interrupted attempt remains distinguishable.
      await record("whatsapp_receipt_attempting");
      const outcome = await sendWhatsAppReceipt(recipient, process.env.WATI_CAREERS_API_TOKEN);
      await record(outcome);
    },
    notifyStaff: async ({ id, reference }) => {
      const { data: settings } = await admin.from("automation_settings")
        .select("telegram_enabled,telegram_chat_id").eq("id", 1).maybeSingle();
      const lovableKey = process.env.LOVABLE_API_KEY;
      const telegramKey = process.env.TELEGRAM_API_KEY;
      let action = "telegram_alert_unavailable";

      if (settings?.telegram_enabled && settings.telegram_chat_id && lovableKey && telegramKey) {
        action = "telegram_alert_failed";
        try {
          const response = await fetch("https://connector-gateway.lovable.dev/telegram/sendMessage", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${lovableKey}`,
              "X-Connection-Api-Key": telegramKey,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              chat_id: settings.telegram_chat_id,
              text: `New ${ROLE_TITLE} application: ${reference}\nReview in the private dashboard: ${SITE}/admin/recruitment`,
              disable_web_page_preview: true,
            }),
            signal: AbortSignal.timeout(4000),
          });
          const result = response.ok ? await response.json() as { ok?: boolean } : null;
          if (result?.ok === true) action = "telegram_alert_sent";
        } catch { /* The saved application remains available to staff. */ }
      }

      const { error } = await admin.from("teacher_application_events").insert({ application_id: id, action });
      if (error) console.warn("recruitment notification outcome could not be saved");
    },
    receipt: {
      enabled: async () => {
        const { data } = await admin.from("recruitment_settings").select("receipt_email_enabled").eq("id", 1).maybeSingle();
        return Boolean(data?.receipt_email_enabled);
      },
      // No recruitment email provider is configured yet; receipts stay off.
      provider: null,
      record: async (id, status) => { await admin.from("teacher_applications").update({ receipt_status: status }).eq("id", id); },
    },
  };
}
