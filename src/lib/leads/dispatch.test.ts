import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dispatchLeads, type Settings } from "./dispatch.server";
import { acceptLead } from "./intake.server";

vi.mock("@/integrations/supabase/client.server", () => {
  const admin = {
    rpc: vi.fn(),
    from: vi.fn(),
  };
  return { supabaseAdmin: admin };
});

vi.mock("./ai-score.server", () => ({
  scoreLead: vi.fn().mockResolvedValue(null),
}));

const HEADER = [
  "CRM Lead ID", "Name", "Age", "WhatsApp", "WhatsApp Link", "Email", "Goals", "Preferred Experience",
  "Preferred Time", "Health Notes", "Health Tags", "Experience Level", "Status", "Source", "Market",
  "Timezone", "Funnel", "Landing First Touch", "Landing Page", "UTM Source", "First Touch At",
  "Created At (UTC)", "Updated At (UTC)", "Session ID", "Meta JSON", "Country/Region (inferred)",
  "Record Type", "Priority", "Funnel Stage", "Contact Status", "Last Contact", "Next Follow-up",
  "Owner", "Notes", "Duplicate Key", "Source UUID", "Lead Status", "Demo Status", "Next Action",
  "Response Status", "Contacted Via", "Country Code", "Mobile Number", "WhatsApp Full Number",
  "Phone Original Input", "Phone Validation", "AI Score", "AI Summary", "Worth a Call",
];

describe("CRM intake & dispatch pipeline (Supabase -> Google Sheet -> Telegram)", () => {
  const origEnv = { ...process.env };
  const origFetch = globalThis.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.LOVABLE_API_KEY = "test-lovable-key";
    process.env.GOOGLE_SHEETS_API_KEY = "test-sheets-key";
    process.env.TELEGRAM_API_KEY = "test-telegram-key";
  });

  afterEach(() => {
    process.env = { ...origEnv };
    globalThis.fetch = origFetch;
  });

  it("accepts negative-consent synthetic intake without tracking params and suppresses duplicate replay", async () => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const admin = supabaseAdmin as any;
    const seenIdemKeys = new Set<string>();

    admin.from.mockImplementation((table: string) => {
      if (table === "automation_settings") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: { fingerprint_key: "secret-fp-key" } }),
            }),
          }),
        };
      }
      return { insert: async () => ({ error: null }) };
    });

    admin.rpc.mockImplementation(async (fn: string, params: Record<string, unknown>) => {
      if (fn !== "submit_lead_guarded") return { data: null, error: null };
      const k = String(params.p_idem_key ?? "");
      if (k && seenIdemKeys.has(k)) {
        return { data: { outcome: "duplicate" }, error: null };
      }
      if (k) seenIdemKeys.add(k);
      const lead = params.p_lead as Record<string, any>;
      expect(lead.meta.utm_source).toBeNull();
      expect(lead.meta.fbclid).toBeNull();
      return { data: { outcome: "accepted" }, error: null };
    });

    const input = {
      name: "Test Synthetic Negative Consent",
      whatsapp: "+447700900123",
      source: "website" as const,
      idempotency_key: "11111111-2222-4333-8444-555555555555",
      meta: {
        funnel: "private_yoga_demo",
        landing_page: "/vi/yoga-1-kem-1-online",
        utm_source: null,
        fbclid: null,
      },
    };

    const first = await acceptLead(input, { ip: "127.0.0.1", source: "website" }, { requireTurnstile: false });
    expect(first.status).toBe(200);
    expect(first.body).toEqual({ ok: true, outcome: "accepted" });

    const replay = await acceptLead(input, { ip: "127.0.0.1", source: "website" }, { requireTurnstile: false });
    expect(replay.status).toBe(200);
    expect(replay.body).toEqual({ ok: true, outcome: "duplicate" });
  });

  it("dispatches Sheet before Telegram preserving Source UUID & CRM Lead ID, excludes health notes, and avoids duplicate Sheet rows on retry", async () => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const admin = supabaseAdmin as any;

    const leadId = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";
    const leadRow = {
      id: leadId,
      crm_lead_id: "YJ-WEB-TEST",
      name: "Test Synthetic",
      whatsapp: "+447700900123",
      email: null,
      goals: ["Foundations & Alignment"],
      preferred_experience: "Free 60-minute private online yoga demo request",
      preferred_time: "Evening",
      experience_level: "Complete Beginner",
      status: "submitted",
      source: "website",
      session_id: "sess-1",
      meta: { funnel: "private_yoga_demo", landing_page: "/vi/yoga-1-kem-1-online", utm_source: null, fbclid: null },
      created_at: "2026-12-06T05:00:00Z",
      updated_at: "2026-12-06T05:00:00Z",
      health_present: true,
    };

    const outbox: Record<string, any> = {
      lead_id: leadId,
      prepared_at: null,
      reply_text: null,
      payload: null,
      sheet_status: "pending",
      sheet_retry_count: 0,
      sheet_row: null,
      sheet_lease_owner: null,
      telegram_status: "pending",
      telegram_retry_count: 0,
      telegram_message_id: null,
      telegram_lease_owner: null,
    };

    const sheetValues: string[][] = [HEADER];
    let telegramMode: "429" | "502" | "ok" = "429";
    const telegramPayloads: any[] = [];
    let armRetryCalls = 0;

    admin.rpc.mockImplementation(async (fn: string, params?: Record<string, any>) => {
      if (fn === "try_automation_lock") return { data: true };
      if (fn === "release_automation_lock") return { data: true };
      if (fn === "recover_lead_outbox_leases") return { data: 0 };
      if (fn === "lead_outbox_arm_retry") {
        armRetryCalls++;
        return { data: true };
      }
      if (fn === "claim_lead_outbox") {
        if (params?.p_channel === "sheet" && outbox.prepared_at && (outbox.sheet_status === "pending" || outbox.sheet_status === "retry")) {
          outbox.sheet_lease_owner = params.p_owner;
          return { data: [{ ...outbox }] };
        }
        if (params?.p_channel === "telegram" && outbox.prepared_at && (outbox.telegram_status === "pending" || outbox.telegram_status === "retry")) {
          outbox.telegram_lease_owner = params.p_owner;
          return { data: [{ ...outbox }] };
        }
        return { data: [] };
      }
      return { data: null };
    });

    admin.from.mockImplementation((table: string) => {
      if (table === "leads") {
        return {
          select: (cols: string) => {
            expect(cols).not.toContain("health_notes");
            expect(cols).not.toContain("health_tags");
            return {
              eq: () => ({
                maybeSingle: async () => ({ data: leadRow }),
              }),
            };
          },
          update: () => ({
            eq: async () => ({ error: null }),
          }),
        };
      }
      if (table === "lead_outbox") {
        return {
          select: (_cols?: string, opts?: any) => {
            if (opts?.head) {
              const dirty = outbox.sheet_status !== "sent" || outbox.telegram_status !== "sent";
              return { or: async () => ({ count: dirty ? 1 : 0 }) };
            }
            return {
              is: () => ({
                limit: async () => ({ data: outbox.prepared_at ? [] : [{ lead_id: leadId }] }),
              }),
            };
          },
          update: (patch: Record<string, unknown>) => ({
            eq: () => ({
              is: async () => {
                Object.assign(outbox, patch);
                return { error: null };
              },
              eq: async () => {
                Object.assign(outbox, patch);
                return { error: null };
              },
            }),
          }),
        };
      }
      return {};
    });

    globalThis.fetch = vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
      const u = String(url);
      if (u.includes("/values/") && (!init?.method || init.method === "GET")) {
        return new Response(JSON.stringify({ values: sheetValues }), { status: 200 });
      }
      if (u.includes(":batchUpdate")) {
        const body = JSON.parse(String(init?.body ?? "{}")) as { data: Array<{ range: string; values: string[][] }> };
        for (const w of body.data) {
          const m = w.range.match(/!([A-Z]+)(\d+)$/);
          if (!m) continue;
          const colLetters = m[1];
          const rowNum = parseInt(m[2], 10);
          let colIdx = 0;
          for (let i = 0; i < colLetters.length; i++) colIdx = colIdx * 26 + (colLetters.charCodeAt(i) - 64);
          colIdx -= 1;
          while (sheetValues.length < rowNum) sheetValues.push([]);
          sheetValues[rowNum - 1][colIdx] = w.values[0][0];
        }
        return new Response(JSON.stringify({}), { status: 200 });
      }
      if (u.includes("/telegram/sendMessage")) {
        const parsed = JSON.parse(String(init?.body ?? "{}"));
        telegramPayloads.push(parsed);
        if (telegramMode === "429") {
          return new Response(JSON.stringify({ ok: false, description: "Too Many Requests", parameters: { retry_after: 5 } }), { status: 429 });
        }
        if (telegramMode === "502") {
          return new Response(JSON.stringify({ ok: false, description: "Bad Gateway" }), { status: 502 });
        }
        return new Response(JSON.stringify({ ok: true, result: { message_id: 9876 } }), { status: 200 });
      }
      return new Response("Not Found", { status: 404 });
    }) as any;

    const settings: Settings = {
      telegram_enabled: true,
      telegram_chat_id: "-100123456",
      sheet_enabled: true,
      spreadsheet_id: "sheet-id-1",
      sheet_tab: "Leads",
      sheet_gid: 0,
      dispatch_token: "tok",
    };

    // Pass 1: Sheet writes row 2, Telegram gets 429 pre-delivery -> armed for retry
    const pass1 = await dispatchLeads(admin, settings);
    expect(pass1.prepared).toBe(1);
    expect(pass1.sheets).toBe(1);
    expect(pass1.telegram).toBe(0);
    expect(outbox.sheet_status).toBe("sent");
    expect(outbox.sheet_row).toBe(2);
    expect(outbox.telegram_status).toBe("retry");
    expect(armRetryCalls).toBe(1);
    expect(sheetValues).toHaveLength(2); // Header + 1 row

    const uuidCol = HEADER.indexOf("Source UUID");
    const crmCol = HEADER.indexOf("CRM Lead ID");
    expect(sheetValues[1][uuidCol]).toBe(leadId);
    expect(sheetValues[1][crmCol]).toBe("YJ-WEB-TEST");

    // Pass 2: Retry succeeds for Telegram, Sheet is NOT duplicated
    telegramMode = "ok";
    const pass2 = await dispatchLeads(admin, settings);
    expect(pass2.prepared).toBe(0);
    expect(pass2.sheets).toBe(0);
    expect(pass2.telegram).toBe(1);
    expect(outbox.telegram_status).toBe("sent");
    expect(outbox.telegram_message_id).toBe(9876);
    expect(sheetValues).toHaveLength(2); // Still 1 lead row

    const sentMsg = telegramPayloads.at(-1)!;
    expect(sentMsg.text).toContain("YJ-WEB-TEST");
    expect(sentMsg.text).toContain("Health information provided:</b> Yes");
    expect(sentMsg.text).toContain("Free 60-minute private online yoga demo request");
    expect(JSON.stringify(sentMsg.reply_markup)).toContain("range=A2");

    // Ambiguous 5xx Telegram response marks uncertain rather than re-sending unconfirmed alerts
    outbox.telegram_status = "pending";
    outbox.telegram_retry_count = 0;
    telegramMode = "502";
    await dispatchLeads(admin, settings);
    expect(outbox.telegram_status).toBe("uncertain");
  });
});
