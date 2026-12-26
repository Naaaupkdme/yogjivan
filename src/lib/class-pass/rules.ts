import { z } from "zod";
export const formats = ["private", "group", "couples", "family"] as const;
export const labels = {
  private: "Private yoga",
  group: "Group yoga",
  couples: "Couples yoga",
  family: "Family yoga",
};
export type Format = (typeof formats)[number];
export type CheckIn = {
  day: string;
  backbend_cm?: number | null;
  reach_cm?: number | null;
  meditation_min?: number | null;
  protocol?: string | null;
  balance: number;
  focus: number;
  mobility: number;
  note: string;
  next: string;
};
export type Report = {
  format: Format;
  name: string;
  sessions: number;
  attended: number;
  reviews: CheckIn[];
  lessons?: { lesson: number; day: string; note: string; next: string }[];
  clips?: { id: string; title: string; expires: string }[];
};
export function latestPair(reviews: CheckIn[]) {
  const rows = [...reviews].sort((a, b) => a.day.localeCompare(b.day));
  const current = rows.at(-1);
  const previous =
    current &&
    rows
      .slice(0, -1)
      .reverse()
      .find((r) => Date.parse(current.day) - Date.parse(r.day) >= 14 * 86400000);
  return { current, previous };
}
export function delta(a: number, b: number) {
  const d = b - a;
  return d > 0 ? "+" + d : d === 0 ? "No change" : String(d);
}
export const order = z
  .object({
    invoice: z.string().regex(/^INV2(?:-[A-Z0-9]{4}){4}$/),
    currency: z.enum(["USD", "SGD", "VND", "GBP", "EUR", "AUD", "CAD"]),
    minor: z.number().int().positive().max(1000000000),
    format: z.enum(formats),
    people: z.number().int(),
    sessions: z.number().int().min(1).max(192),
    expires: z.string().datetime({ offset: true }),
  })
  .refine((o) =>
    o.format === "family"
      ? [3, 4].includes(o.people)
      : o.people === (o.format === "couples" ? 2 : 1),
  );
export type Order = z.infer<typeof order>;
const money = z.object({ currency_code: z.string(), value: z.string() });
const invoice = z.object({
  id: z.string(),
  status: z.string(),
  amount: money,
  due_amount: money.optional(),
  payments: z
    .object({
      paid_amount: money,
      transactions: z.array(
        z.object({
          type: z.string(),
          payment_id: z.string().optional(),
          amount: money,
        }),
      ),
    })
    .optional(),
  refunds: z.unknown().optional(),
});
function units(m: z.infer<typeof money> | undefined, currency: string) {
  if (!m || m.currency_code !== currency || !/^\d{1,10}(\.\d{1,2})?$/.test(m.value)) return -1;
  const [whole, decimal = ""] = m.value.split(".");
  return currency === "VND"
    ? Number(decimal) === 0
      ? Number(whole)
      : -1
    : Number(whole) * 100 + Number(decimal.padEnd(2, "0"));
}
export function evaluateInvoice(o: Order, raw: unknown, now = Date.now()) {
  const r = invoice.safeParse(raw);
  if (!order.safeParse(o).success || !r.success) return "review";
  const i = r.data;
  if (i.id !== o.invoice || units(i.amount, o.currency) !== o.minor || i.refunds) return "review";
  if (
    ["SENT", "UNPAID"].includes(i.status) &&
    !i.payments &&
    units(i.due_amount, o.currency) === o.minor &&
    Date.parse(o.expires) > now
  )
    return "due";
  if (i.status === "PAYMENT_PENDING") return "wait";
  const tx = i.payments?.transactions;
  if (
    i.status !== "PAID" ||
    units(i.due_amount, o.currency) !== 0 ||
    !tx ||
    tx.length !== 1 ||
    tx[0].type !== "PAYPAL" ||
    !tx[0].payment_id ||
    units(tx[0].amount, o.currency) !== o.minor ||
    units(i.payments?.paid_amount, o.currency) !== o.minor
  )
    return "review";
  return "paid";
}
export function invoiceLink(raw: unknown) {
  const parsed = z.string().max(1024).safeParse(raw);
  if (
    !parsed.success ||
    !/^https:\/\/www\.sandbox\.paypal\.com\/invoice\/[A-Za-z0-9/?#=&_-]+$/.test(parsed.data)
  )
    return null;
  return parsed.data;
}
export function total(o: Order) {
  return (
    o.currency +
    " " +
    (o.minor / (o.currency === "VND" ? 1 : 100)).toFixed(o.currency === "VND" ? 0 : 2)
  );
}
export function intent(input: string) {
  const s = input
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("đ", "d");
  if (
    /\b(stop|unsubscribe|opt[ -]?out|no more|huy dang ky|khong nhan|ngung|dung gui|mat bhej|band karo|do not (send|message|contact)|don['’]?t (send|message|contact))\b|बंद करो|मत भेज/.test(
      s,
    ) ||
    /^dung[.! ]*$/.test(s)
  )
    return "stop";
  if (/^(pay|payment link|checkout|thanh toan|पेमेंट|payment karna hai)[!. ]*$/.test(s))
    return "pay";
  if (/^(portal|login|sign up|dang nhap|लॉगिन)[!. ]*$/.test(s)) return "portal";
  return "team";
}

// A range measure is comparable only under the same staff-defined setup.
export function comparePractice(rows: CheckIn[], from: "first" | "week" | "fortnight") {
  const ordered = [...rows].sort((a, b) => a.day.localeCompare(b.day));
  const last = ordered.at(-1);
  if (!last) return { last, base: undefined };
  const days = from === "week" ? 7 : from === "fortnight" ? 14 : 1;
  const candidates = ordered.filter(
    (v) => Date.parse(last.day) - Date.parse(v.day) >= days * 86400000,
  );
  return { last, base: from === "first" ? candidates[0] : candidates.at(-1) };
}
export function movementSeries(
  rows: CheckIn[],
  key: "backbend_cm" | "reach_cm",
  protocol?: string | null,
) {
  if (!protocol) return [];
  return rows
    .filter((v) => v.protocol === protocol && v[key] != null)
    .sort((a, b) => a.day.localeCompare(b.day));
}
export function reviewSchedule(rows: CheckIn[], today = new Date().toISOString().slice(0, 10)) {
  if (!rows.length) return "First check-in due";
  const ordered = [...rows].sort((a, b) => a.day.localeCompare(b.day));
  const first = Date.parse(ordered[0].day),
    last = Date.parse(ordered.at(-1)!.day);
  const week = 7 * 86400000;
  const next = first + (Math.floor((last - first) / week) + 1) * week;
  return Date.parse(today) >= next
    ? "Weekly check-in due"
    : "Next check-in · " + new Date(next).toISOString().slice(0, 10);
}
