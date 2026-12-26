import { it, expect, vi, afterEach } from "vitest";
import { classPass } from "./bridge.server";
const db = vi.hoisted(() => ({
  auth: { getUser: vi.fn() },
  rpc: vi.fn(),
  from: vi.fn(),
  storage: { getBucket: vi.fn(), from: vi.fn() },
}));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: db }));
const user = { email: "demo@example.invalid", id: "server-user", email_confirmed_at: "2026-12-01" };
const id = "0a1460a3-38da-465b-b753-9302fa941511";
const post = (mode: string, body: object = {}) => {
  vi.stubEnv("YJ_PASS_MODE", "sandbox");
  return classPass(
    new Request("https://example.invalid/?mode=" + mode, {
      method: "POST",
      headers: { Authorization: "Bearer example" },
      body: JSON.stringify(body),
    }),
  );
};
afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});
it("requires a confirmed account", async () => {
  db.auth.getUser.mockResolvedValue({ data: { user: { ...user, email_confirmed_at: null } } });
  expect((await post("bookings")).status).toBe(401);
  expect(db.from).not.toHaveBeenCalled();
});
it("only uses the authenticated payer and email, hides stale links and internal identifiers", async () => {
  db.auth.getUser.mockResolvedValue({ data: { user } });
  const row = {
    invoice: "INV2-TEST-TEST-TEST-0001",
    minor: 2000,
    currency: "SGD",
    format: "family",
    people: 3,
    sessions: 1,
    expires: new Date(Date.now() + 3600000).toISOString(),
    checkout_url: "https://www.sandbox.paypal.com/invoice/p/#DEMO",
    checked_at: new Date().toISOString(),
    state: "pending",
  };
  const eq = vi.fn();
  const t = {
    select: () => t,
    eq,
    in: () => t,
    order: () => t,
    limit: () => ({ data: [row, { ...row, checked_at: null }, { ...row, state: "paid" }] }),
  };
  eq.mockReturnValue(t);
  db.from.mockReturnValue(t);
  const res = await post("bookings", { payer: "stranger" });
  expect(eq.mock.calls).toEqual([
    ["payer", user.id],
    ["receipt_email", user.email],
  ]);
  const { bookings } = await res.json();
  expect(bookings.map((r: { link: string }) => r.link)).toEqual([row.checkout_url, null, null]);
  expect(JSON.stringify(bookings)).not.toContain("INV2-");
});
it("fails closed on withdrawn clips and on public buckets", async () => {
  db.auth.getUser.mockResolvedValue({ data: { user } });
  db.rpc.mockResolvedValue({ data: null });
  expect((await post("clip", { id })).status).toBe(404);
  expect(db.rpc).toHaveBeenCalledWith("yj_pass_clip", { p_user: user.id, p_clip: id });
  db.rpc.mockResolvedValue({ data: id + ".mp4" });
  db.storage.getBucket.mockResolvedValue({ data: { public: true } });
  expect((await post("clip", { id })).status).toBe(503);
  expect(db.storage.from).not.toHaveBeenCalled();
  const sign = vi
    .fn()
    .mockResolvedValue({ data: { signedUrl: "https://storage.example.invalid/test" } });
  db.storage.getBucket.mockResolvedValue({ data: { public: false } });
  db.storage.from.mockReturnValue({ createSignedUrl: sign });
  expect((await post("clip", { id })).status).toBe(200);
  expect(sign).toHaveBeenCalledWith(id + ".mp4", 60);
});
it("rejects an invented teacher or a gap without a setup", async () => {
  db.auth.getUser.mockResolvedValue({ data: { user } });
  const body = {
    seat: id,
    day: "2026-12-01",
    attended: 1,
    balance: 1,
    focus: 3,
    mobility: 2,
    note: "Observation",
    next: "Follow-up",
    reach_cm: 0,
  };
  expect((await post("checkin", body)).status).toBe(400);
  expect((await post("checkin", { ...body, protocol: "A", teacher: "another" })).status).toBe(400);
  db.rpc.mockResolvedValue({ data: true });
  expect((await post("checkin", { ...body, protocol: "A" })).status).toBe(201);
  expect(db.rpc).toHaveBeenCalledWith(
    "yj_pass_checkin",
    expect.objectContaining({ p_teacher: user.id, p_reach_cm: 0 }),
  );
});
