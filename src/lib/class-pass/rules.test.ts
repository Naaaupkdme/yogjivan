import { it, describe, expect, vi } from "vitest";
import { createHmac } from "node:crypto";
import {
  evaluateInvoice,
  invoiceLink,
  intent,
  latestPair,
  delta,
  order,
  total,
  type CheckIn,
} from "./rules";
import { classPass, verify } from "./bridge.server";
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {} }));
const o = order.parse({
  invoice: "INV2-TEST-TEST-TEST-0001",
  minor: 2000,
  currency: "SGD",
  format: "family",
  people: 3,
  sessions: 1,
  expires: "2035-01-02T00:00:00Z",
});
const amount = { currency_code: "SGD", value: "20.00" };
const tx = { payment_id: "demo", type: "PAYPAL", amount };
const paid = {
  id: o.invoice,
  status: "PAID",
  amount,
  due_amount: { ...amount, value: "0.00" },
  payments: { transactions: [tx], paid_amount: amount },
};
describe("invoice safety", () => {
  it("requires full PayPal tender", () => {
    expect(evaluateInvoice(o, paid)).toBe("paid");
    expect(total(o)).toBe("SGD 20.00");
  });
  it.each(["PARTIALLY_PAID", "MARKED_AS_PAID", "CANCELLED", "REFUNDED", "UNPAID"])(
    "holds %s",
    (status) => expect(evaluateInvoice(o, { ...paid, status })).toBe("review"),
  );
  it.each([
    { id: "wrong" },
    { amount: { ...amount, value: "19.99" } },
    { due_amount: amount },
    { amount: { ...amount, currency_code: "USD" } },
    { refunds: { transactions: [{}] } },
    { payments: { ...paid.payments, transactions: [tx, tx] } },
    { payments: { ...paid.payments, transactions: [{ ...tx, type: "CASH" }] } },
  ])("reviews mismatches %#", (patch) =>
    expect(evaluateInvoice(o, { ...paid, ...patch })).toBe("review"),
  );
  it("polls pending payments again without a new link", () =>
    expect(evaluateInvoice(o, { ...paid, status: "PAYMENT_PENDING" })).toBe("wait"));
  it("expires unpaid orders", () => {
    const due = { id: o.invoice, status: "SENT", amount, due_amount: amount };
    expect(evaluateInvoice(o, due, 1)).toBe("due");
    expect(evaluateInvoice(o, due, Date.parse(o.expires))).toBe("review");
  });
  it("only allows sandbox invoice URLs", () => {
    const a = "https://www.sandbox.paypal.com/invoice/p/#DEMO";
    expect(invoiceLink(a)).toBe(a);
    for (const url of [
      a.replace(".com/", ".com.example/"),
      a.replace("sandbox.", ""),
      a + "/../other",
      "javascript:alert(1)",
    ])
      expect(invoiceLink(url)).toBeNull();
  });
  it("enforces one seat for group and private, two for couples, 3–4 for families", () => {
    for (const [format, n] of Object.entries({
      private: [1],
      group: [1],
      couples: [2],
      family: [3, 4],
    }))
      for (let people = 0; people <= 5; people++)
        expect(order.safeParse({ ...o, format, people }).success).toBe(n.includes(people));
  });
});
it.each(["STOP pay", "band karo", "मत भेजना", "không nhận", "unsubscribe", "dừng gửi"])(
  "honours %s",
  (t) => expect(intent(t)).toBe("stop"),
);
it("never marks a chat screenshot or a claim paid", () => {
  expect(intent("I paid")).toBe("team");
  expect(intent("PAY")).toBe("pay");
  expect(intent("thanh toán")).toBe("pay");
});
it("checks raw event signatures and age", async () => {
  const t = 1800000000,
    key = "sample-only-not-a-real-credential",
    raw = '{"test":true}',
    header =
      "t=" +
      t +
      ",v1=" +
      createHmac("sha256", key)
        .update(t + "." + raw)
        .digest("hex");
  expect(await verify(raw, header, key, t)).toBe(true);
  expect(await verify(raw + " ", header, key, t)).toBe(false);
  expect(await verify(raw, header, key, t + 301)).toBe(false);
});
it("defaults closed and requires auth", async () => {
  try {
    const post = (mode: string) =>
      classPass(new Request("https://example.invalid/?mode=" + mode, { method: "POST" })).then(
        (r) => r.status,
      );
    vi.stubEnv("YJ_PASS_MODE", "off");
    expect(await post("poll")).toBe(404);
    vi.stubEnv("YJ_PASS_MODE", "sandbox");
    expect(await post("poll")).toBe(403);
    expect(await post("whatsapp")).toBe(403);
    expect(await post("reports")).toBe(401);
    expect(await post("checkin")).toBe(401);
  } finally {
    vi.unstubAllEnvs();
  }
});
it("reports setbacks without invented improvements", () => {
  const r = (d: string) => ({ day: "2026-12-" + d }) as CheckIn;
  expect(latestPair([r("01"), r("14")]).previous).toBeUndefined();
  expect(latestPair([r("15"), r("01")]).previous?.day).toBe("2026-12-01");
  expect([delta(3, 2), delta(2, 2), delta(2, 4)]).toEqual(["-1", "No change", "+2"]);
});

import { comparePractice, reviewSchedule, movementSeries } from "./rules";
describe("personal trend windows", () => {
  const rows = ["01", "07", "08", "15"].map(
    (d, i) =>
      ({
        day: "2026-12-" + d,
        protocol: i === 1 ? "different" : "A",
        reach_cm: [0, 24, 11, 4][i],
      }) as CheckIn,
  );
  it("keeps zero and rejects a changed measurement setup", () =>
    expect(movementSeries(rows, "reach_cm", "A").map((r) => r.reach_cm)).toEqual([0, 11, 4]));
  it("compares actual dates, never estimates a missing week", () => {
    expect(comparePractice(rows, "week").base?.day).toBe("2026-12-08");
    expect(comparePractice(rows.slice(1), "fortnight").base).toBeUndefined();
    expect(comparePractice([...rows].reverse(), "first").base?.day).toBe("2026-12-01");
  });
  it("flags an overdue check-in and advances the next observation", () => {
    expect(reviewSchedule([], "2026-12-05")).toBe("First check-in due");
    expect(reviewSchedule(rows.slice(0, 2), "2026-12-08")).toBe("Weekly check-in due");
    expect(reviewSchedule(rows, "2026-12-16")).toContain("2026-12-22");
  });
  it.each(["clip", "bookings"])("requires sign-in for %s", async (mode) => {
    vi.stubEnv("YJ_PASS_MODE", "sandbox");
    try {
      expect(
        (await classPass(new Request("https://example.invalid/?mode=" + mode, { method: "POST" })))
          .status,
      ).toBe(401);
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
