import { randomUUID, createHmac } from "node:crypto";
import { expect, it, vi } from "vitest";
import { classPass } from "./bridge.server";
const db = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: db }));
it("uses one approved invoice across PAY and web, holds pending, welcomes once, and never sends a report", async () => {
  const row = {
    invoice: "INV2-1234-5678-ABCD-EFGH",
    format: "family",
    people: 3,
    minor: 2000,
    currency: "SGD",
    sessions: 1,
    expires: new Date(Date.now() + 3600000).toISOString(),
    contact: randomUUID(),
    phone: "+12025550101",
    consent: true,
    state: "pending",
    checkout_url: "https://www.sandbox.paypal.com/invoice/p/#TEST",
  };
  const auth = randomUUID(),
    account_id = randomUUID(),
    key = randomUUID();
  const env = {
    YJ_PASS_MODE: "sandbox",
    YJ_PASS_POLL_KEY: auth,
    YJ_SANDBOX_ID: "demo",
    YJ_SANDBOX_SECRET: randomUUID(),
    YJ_WACRM_SIGNING_SECRET: key,
    YJ_WACRM_ACCOUNT: account_id,
    YJ_WACRM_URL: "https://wa.example.invalid",
    YJ_WACRM_KEY: randomUUID(),
    YJ_TEST_PHONE: row.phone,
    YJ_TEST_EMAIL: "test@example.invalid",
    YJ_MAIL_TEST_ONLY: "enabled",
    YJ_WA_TEST_ONLY: "enabled",
    YJ_STAGING_ORIGIN: "https://test.example.invalid",
  };
  for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
  const queue = new Set(),
    sent: string[] = [];
  let status = "SENT";
  const amount = { currency_code: "SGD", value: "20.00" };
  const paypal = () => ({
    id: row.invoice,
    status,
    amount,
    due_amount: status === "PAID" ? { ...amount, value: "0.00" } : amount,
    detail: { metadata: { recipient_view_url: row.checkout_url } },
    ...(status === "PAID"
      ? {
          payments: {
            paid_amount: amount,
            transactions: [{ type: "PAYPAL", payment_id: "demo", amount }],
          },
        }
      : {}),
  });
  const post = (mode: string, headers: Record<string, string>, body = "") =>
    classPass(
      new Request("https://example.invalid/?mode=" + mode, { method: "POST", headers, body }),
    );
  const poll = () => post("poll", { authorization: "Bearer " + auth });
  const t = Math.floor(Date.now() / 1000);
  const body = JSON.stringify({
    event: "message.received",
    account_id,
    occurred_at: new Date().toISOString(),
    data: {
      contact_id: row.contact,
      whatsapp_message_id: "wamid.test",
      content_type: "text",
      text: "PAY",
    },
  });
  const pay = () =>
    post(
      "whatsapp",
      {
        "x-wacrm-signature":
          "t=" +
          t +
          ",v1=" +
          createHmac("sha256", key)
            .update(t + "." + body)
            .digest("hex"),
      },
      body,
    );
  const table = {
    select: () => table,
    update: () => table,
    eq: () => table,
    in: () => table,
    gt: () => table,
    order: () => table,
    limit: () => ({ data: [row] }),
    maybeSingle: () => ({ data: row }),
  };
  db.from.mockReturnValue(table);
  db.rpc.mockImplementation((name, p) => {
    if (name === "yj_pass_record") return { data: p.p_result };
    const id = p.p_kind && name === "yj_pass_claim" ? p.p_kind : name;
    if (queue.has(id)) return { data: false };
    queue.add(id);
    return { data: true };
  });
  vi.stubGlobal("fetch", async (url: string, opts: RequestInit) => {
    if (url === "https://api-m.sandbox.paypal.com/v1/oauth2/token")
      return Response.json({ access_token: randomUUID() });
    if (url === "https://api-m.sandbox.paypal.com/v2/invoicing/invoices/" + row.invoice)
      return Response.json(paypal());
    if (url === env.YJ_WACRM_URL + "/api/v1/contacts/" + row.contact)
      return Response.json({ data: { id: row.contact, phone: row.phone } });
    if (url === env.YJ_WACRM_URL + "/api/v1/messages") {
      const msg = JSON.parse(String(opts.body));
      expect(msg.to).toBe(row.phone);
      sent.push(msg.text);
      return Response.json({ data: { whatsapp_message_id: "test", contact_id: row.contact } });
    }
    throw Error("unexpected external request");
  });
  try {
    expect((await pay()).status).toBe(200);
    await pay();
    expect(sent).toHaveLength(1);
    const data = await (
      await post(
        "quote",
        { "content-type": "application/json" },
        JSON.stringify({ code: randomUUID() }),
      )
    ).json();
    expect(data).toEqual({
      label: "Family yoga",
      people: 3,
      sessions: 1,
      total: "SGD 20.00",
      link: row.checkout_url,
    });
    expect(sent[0]).toContain(data.link);
    status = "PAYMENT_PENDING";
    expect((await poll()).status).toBe(200);
    expect(sent).toHaveLength(1);
    expect(queue.has("yj_pass_email")).toBe(false);
    status = "PAID";
    await poll();
    await poll();
    expect(sent).toHaveLength(2);
    expect(sent[1]).toContain(env.YJ_STAGING_ORIGIN + "/class-pass");
    expect(sent[1]).not.toMatch(/balance|mobility|focus|@|INV2/);
    expect(queue.has("yj_pass_email")).toBe(true);
  } finally {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.resetAllMocks();
  }
});
