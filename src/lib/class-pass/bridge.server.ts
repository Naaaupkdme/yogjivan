import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { intent, order, evaluateInvoice, invoiceLink, labels, total, type Order } from "./rules";

// No secrets in the client. This isolated pilot deliberately has no live PayPal endpoint.
const db = supabaseAdmin as any;
const env = process.env;
const json = (code: number, data: unknown = {}) =>
  Response.json(data, {
    status: code,
    headers: {
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
      "x-robots-tag": "noindex, nofollow",
    },
  });
async function call(name: string, args: Record<string, unknown>) {
  const res = await db.rpc("yj_pass_" + name, args);
  if (res.error) throw Error("db");
  return res.data;
}
export async function verify(raw: string, header: string, key: string, now: number) {
  const parts = /^t=(\d{10}),v1=([a-f0-9]{64})$/.exec(header);
  if (!parts || key.length < 24 || Math.abs(now - Number(parts[1])) > 300) return false;
  const enc = new TextEncoder();
  const k = await crypto.subtle.importKey(
    "raw",
    enc.encode(key),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  return crypto.subtle.verify(
    "HMAC",
    k,
    Uint8Array.from(parts[2].match(/../g)!, (h) => parseInt(h, 16)),
    enc.encode(parts[1] + "." + raw),
  );
}
const envelope = z.object({
  event: z.literal("message.received"),
  account_id: z.string().uuid(),
  occurred_at: z.string().datetime({ offset: true }),
  data: z.object({
    contact_id: z.string().uuid(),
    whatsapp_message_id: z.string().min(4).max(240),
    content_type: z.string(),
    text: z.string().max(8192).nullable().optional(),
  }),
});
const api = "https://api-m.sandbox.paypal.com";
async function getJson(url: string, opts: RequestInit) {
  const r = await fetch(url, {
    ...opts,
    redirect: "error",
    signal: AbortSignal.timeout(4500),
    cache: "no-store",
  });
  if (!r.ok) throw Error("provider");
  return r.json();
}
async function paypalToken() {
  if (!env.YJ_SANDBOX_ID || !env.YJ_SANDBOX_SECRET) throw Error("missing PayPal sandbox");
  const result = await getJson(api + "/v1/oauth2/token", {
    method: "POST",
    headers: {
      Authorization: "Basic " + btoa(env.YJ_SANDBOX_ID + ":" + env.YJ_SANDBOX_SECRET),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });
  return z.string().min(10).parse(result.access_token);
}
type Row = Order & {
  contact: string | null;
  phone: string | null;
  consent: boolean;
  state: string;
  reservation: string;
};
function portal() {
  const url = env.YJ_STAGING_ORIGIN;
  if (!url || !/^https:\/\/[a-z0-9.-]+$/.test(url) || /(^|[/.])yogjivan\.com$/.test(url))
    throw Error("staging origin");
  return url + "/class-pass";
}
const welcome =
  "Thank you. Your payment is confirmed. Sign in to view your booking. Each adult needs a separate assignment to see their own report. ";
async function respond(row: Row, kind: "pay" | "welcome", link?: string | null) {
  // Staging requires an exact owner test recipient. No arbitrary/API-provided target.
  if (
    env.YJ_WA_TEST_ONLY !== "enabled" ||
    !env.YJ_WACRM_URL ||
    !env.YJ_WACRM_KEY ||
    !row.contact ||
    !row.phone ||
    !row.consent ||
    row.phone !== env.YJ_TEST_PHONE
  )
    return;
  const base = new URL(env.YJ_WACRM_URL);
  if (base.protocol !== "https:" || base.origin !== env.YJ_WACRM_URL) throw Error("invalid origin");
  const headers = {
    Authorization: "Bearer " + env.YJ_WACRM_KEY,
    "Content-Type": "application/json",
  };
  const who = await getJson(base.origin + "/api/v1/contacts/" + encodeURIComponent(row.contact), {
    headers,
  });
  if (
    who.data?.id !== row.contact ||
    who.data?.phone !== row.phone ||
    !/^\+[1-9]\d{7,14}$/.test(row.phone)
  )
    return;
  if (kind === "pay" && !link) return;
  const text =
    "[Yog Jivan test] " +
    (kind === "pay"
      ? labels[row.format] +
        " · " +
        row.sessions +
        " session(s) · " +
        row.people +
        " participant(s). Total " +
        total(row) +
        ". Pay securely on PayPal without a Yog Jivan login. " +
        link
      : welcome + portal());
  if (
    !(await call("claim", {
      p_invoice: row.invoice,
      p_kind: kind,
      p_contact: row.contact,
      p_phone: row.phone,
    }))
  )
    return;
  let outcome = "unknown";
  try {
    const result = await getJson(base.origin + "/api/v1/messages", {
      method: "POST",
      headers,
      body: JSON.stringify({ type: "text", text, to: row.phone }),
    });
    if (result.data?.whatsapp_message_id && result.data?.contact_id === row.contact)
      outcome = "accepted";
  } finally {
    const updated = await db
      .from("yj_pass_actions")
      .update({ outcome })
      .eq("invoice", row.invoice)
      .eq("kind", kind);
    if (updated.error) throw Error("review delivery");
  }
}
async function check(row: Row, token: string, requested: boolean) {
  const o = order.parse(row);
  const at = new Date().toISOString();
  const result = await getJson(api + "/v2/invoicing/invoices/" + o.invoice, {
    headers: { Authorization: "Bearer " + token },
  });
  const link = invoiceLink(result.detail?.metadata?.recipient_view_url);
  const state = await call("record", {
    p_invoice: o.invoice,
    p_minor: o.minor,
    p_currency: o.currency,
    p_result: evaluateInvoice(o, result),
    p_checked: at,
    p_link: link,
  });
  if (state === "paid") {
    if (env.YJ_TEST_EMAIL && env.YJ_MAIL_TEST_ONLY === "enabled")
      await call("email", {
        p_invoice: o.invoice,
        p_test_email: env.YJ_TEST_EMAIL,
        p_portal: portal(),
      });
    await respond(row, "welcome");
  }
  if (state === "due" && requested) await respond(row, "pay", link);
  return state;
}
async function incoming(request: Request, raw: string) {
  if (
    !(await verify(
      raw,
      request.headers.get("x-wacrm-signature") || "",
      env.YJ_WACRM_SIGNING_SECRET || "",
      Math.floor(Date.now() / 1000),
    ))
  )
    return json(403);
  const event = envelope.safeParse(JSON.parse(raw));
  if (!event.success || event.data.account_id !== env.YJ_WACRM_ACCOUNT) return json(403);
  const { data, occurred_at } = event.data;
  const action = data.content_type === "text" ? intent(data.text || "") : "team";
  const allowed = await call("incoming", {
    p_message: data.whatsapp_message_id,
    p_contact: data.contact_id,
    p_at: occurred_at,
    p_kind: action,
  });
  if (!allowed || action !== "pay") return json(200, { processed: true });
  const rows = await db
    .from("yj_pass_orders")
    .select("*")
    .eq("contact", data.contact_id)
    .eq("state", "pending")
    .eq("consent", true)
    .gt("expires", new Date().toISOString())
    .limit(2);
  if (rows.error) throw Error("lookup");
  if (rows.data.length === 1) await check(rows.data[0], await paypalToken(), true);
  return json(200, { processed: true });
}
async function poll(request: Request) {
  if (
    !env.YJ_PASS_POLL_KEY ||
    env.YJ_PASS_POLL_KEY.length < 32 ||
    request.headers.get("Authorization") !== "Bearer " + env.YJ_PASS_POLL_KEY
  )
    return json(403);
  const rows = await db
    .from("yj_pass_orders")
    .select("*")
    .in("state", ["pending", "paid"])
    .order("checked_at", { ascending: true, nullsFirst: true })
    .limit(5);
  if (rows.error) throw Error("queue");
  if (!rows.data.length) return json(200, { checked: 0 });
  const token = await paypalToken();
  const results = await Promise.allSettled(rows.data.map((r: Row) => check(r, token, false)));
  const errors = results.filter((r) => r.status === "rejected").length;
  const review = results.filter((r) => r.status === "fulfilled" && r.value === "review").length;
  return json(errors ? 503 : 200, { checked: results.length - errors, review, errors });
}
async function bounded(request: Request, max: number) {
  if (Number(request.headers.get("content-length")) > max) return null;
  const reader = request.body?.getReader();
  if (!reader) return "";
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0,
    text = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.byteLength;
    if (size > max) {
      void reader.cancel().catch(() => {});
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
}
export async function classPass(request: Request) {
  if (env.YJ_PASS_MODE !== "sandbox") return json(404);
  try {
    const mode = new URL(request.url).searchParams.get("mode");
    if (request.method !== "POST") return json(405);
    const origin = request.headers.get("origin");
    if (origin && (origin !== env.YJ_STAGING_ORIGIN || origin !== new URL(request.url).origin))
      return json(403);
    if (request.headers.get("sec-fetch-site") === "cross-site") return json(403);
    if (mode === "poll") return poll(request).catch(() => json(503));
    if (
      mode &&
      ["clip", "lesson", "bookings", "checkin", "reports"].includes(mode) &&
      !request.headers.get("authorization")?.startsWith("Bearer ")
    )
      return json(401);
    const raw = await bounded(request, mode === "whatsapp" ? 32000 : 8192);
    if (raw === null) return json(413);
    let input: unknown;
    if (mode === "quote" || mode === "lesson" || mode === "checkin" || mode === "clip") {
      if (
        request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
        "application/json"
      )
        return json(415);
      try {
        input = JSON.parse(raw);
      } catch {
        return json(400);
      }
    }
    if (mode === "quote") {
      const body = z
        .object({
          code: z
            .string()
            .regex(/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i),
        })
        .safeParse(input);
      if (!body.success) return json(400);
      const { data, error } = await db
        .from("yj_pass_orders")
        .select("invoice,currency,minor,format,people,sessions,expires,checkout_url")
        .eq("reservation", body.data.code)
        .eq("state", "pending")
        .gt("expires", new Date().toISOString())
        .gt("checked_at", new Date(Date.now() - 120000).toISOString())
        .maybeSingle();
      if (error) return json(503);
      const link = invoiceLink(data?.checkout_url);
      if (!link) return json(404);
      const o = order.parse(data);
      return json(200, {
        label: labels[o.format],
        people: o.people,
        sessions: o.sessions,
        total: total(o),
        link,
      });
    }
    if (
      mode === "reports" ||
      mode === "lesson" ||
      mode === "checkin" ||
      mode === "clip" ||
      mode === "bookings"
    ) {
      const h = request.headers.get("authorization");
      if (!h?.startsWith("Bearer ")) return json(401);
      const { data, error } = await supabaseAdmin.auth.getUser(h.slice(7));
      if (error || !data.user?.email_confirmed_at) return json(401);
      const verified = await supabaseAdmin.auth.getClaims(h.slice(7));
      const claims = verified.data?.claims;
      const sid = z.string().uuid().safeParse(claims?.session_id);
      if (verified.error || !sid.success || claims?.sub !== data.user.id) return json(401);
      const guard = await call("session", { p_user: data.user.id, p_session: sid.data });
      if (guard === "limited") return json(429);
      if (guard !== "ok") return json(401);
      if (mode === "clip") {
        const row = z.object({ id: z.string().uuid() }).strict().safeParse(input);
        if (!row.success) return json(400);
        const path = await call("clip", { p_user: data.user.id, p_clip: row.data.id });
        if (path !== row.data.id + ".mp4") return json(404);
        const bucket = "yj-private-clips";
        const info = await supabaseAdmin.storage.getBucket(bucket);
        if (info.error || info.data?.public !== false) return json(503);
        const result = await supabaseAdmin.storage.from(bucket).createSignedUrl(path, 60);
        if (result.error || !result.data?.signedUrl) return json(503);
        return json(200, { url: result.data.signedUrl });
      }
      if (mode === "bookings") {
        const { data: orders, error: err } = await db
          .from("yj_pass_orders")
          .select(
            "invoice,currency,minor,format,people,sessions,expires,checkout_url,state,checked_at,receipt_email",
          )
          .eq("payer", data.user.id)
          .eq("receipt_email", data.user.email)
          .in("state", ["pending", "paid", "review"])
          .order("expires", { ascending: false })
          .limit(10);
        if (err || !data.user.email) return json(503);
        return json(200, {
          bookings: orders.map((r: Row & { checkout_url: string; checked_at: string }) => {
            const o = order.parse(r);
            const link =
              r.state === "pending" &&
              Date.parse(r.checked_at) > Date.now() - 120000 &&
              Date.parse(o.expires) > Date.now()
                ? invoiceLink(r.checkout_url)
                : null;
            return {
              label: labels[o.format],
              sessions: o.sessions,
              people: o.people,
              total: total(o),
              state: r.state,
              link,
            };
          }),
        });
      }
      if (mode === "lesson") {
        const row = z
          .object({
            seat: z.string().uuid(),
            day: z.string().date(),
            attended: z.number().int().min(1).max(192),
            note: z.string().trim().min(1).max(500),
            next: z.string().trim().min(1).max(220),
          })
          .strict()
          .safeParse(input);
        if (!row.success) return json(400);
        const ok = await call("lesson", {
          p_teacher: data.user.id,
          p_seat: row.data.seat,
          p_day: row.data.day,
          p_attended: row.data.attended,
          p_note: row.data.note,
          p_next: row.data.next,
        });
        return json(ok === true ? 201 : 409);
      }
      if (mode === "checkin") {
        const row = z
          .object({
            seat: z.string().uuid(),
            day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
            attended: z.number().int().min(1).max(192),
            balance: z.number().int().min(0).max(600),
            focus: z.number().int().min(1).max(5),
            mobility: z.number().int().min(1).max(5),
            backbend_cm: z.number().min(0).max(300).multipleOf(0.1).nullable().optional(),
            reach_cm: z.number().min(0).max(300).multipleOf(0.1).nullable().optional(),
            meditation_min: z.number().int().min(0).max(180).nullable().optional(),
            protocol: z.string().trim().min(1).max(64).nullable().optional(),
            note: z.string().trim().min(1).max(500),
            next: z.string().trim().min(1).max(220),
          })
          .strict()
          .safeParse(input);
        if (
          !row.success ||
          ((row.data.reach_cm != null || row.data.backbend_cm != null) && !row.data.protocol)
        )
          return json(400);
        const ok = await call("checkin", {
          p_teacher: data.user.id,
          ...Object.fromEntries(Object.entries(row.data).map(([k, v]) => ["p_" + k, v])),
        });
        return json(ok ? 201 : 409);
      }
      return json(200, {
        reports: await call("reports", { p_user: data.user.id }),
        roster: await call("roster", { p_teacher: data.user.id }),
      });
    }
    if (mode !== "whatsapp") return json(404);
    if (!request.headers.get("x-wacrm-signature")) return json(403);

    return await incoming(request, raw);
  } catch {
    return json(503, { error: "review_required" });
  }
}
