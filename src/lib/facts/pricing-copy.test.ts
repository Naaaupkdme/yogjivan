import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  PRIVATE_ONLINE_PRICING_SUMMARY,
  PRIVATE_ONLINE_PRICING_SUMMARY_VI,
  PRIVATE_PRICING,
} from "./pricing";

describe("public private-rate copy", () => {
  it("states the approved standalone and fixed package amounts in English", () => {
    expect(PRIVATE_ONLINE_PRICING_SUMMARY).not.toContain("US$25");
    expect(PRIVATE_ONLINE_PRICING_SUMMARY).toContain("60 minutes");
    // Package totals are time-aware, so this static summary must not carry any.
    for (const plan of PRIVATE_PRICING.packages) {
      expect(PRIVATE_ONLINE_PRICING_SUMMARY).not.toContain(`US$${plan.totalUSD}`);
    }
    expect(PRIVATE_ONLINE_PRICING_SUMMARY).not.toMatch(/US\$(99|159|185|249|399|459)\b/);
    expect(PRIVATE_ONLINE_PRICING_SUMMARY).toContain("Custom plans remain available by enquiry");
  });

  it("states the equivalent approved standalone and fixed package amounts in Vietnamese", () => {
    expect(PRIVATE_ONLINE_PRICING_SUMMARY_VI).not.toContain("25 USD");
    expect(PRIVATE_ONLINE_PRICING_SUMMARY_VI).toContain("60 phút");
    expect(PRIVATE_ONLINE_PRICING_SUMMARY_VI).not.toMatch(/\b(99|159|185|149|239|279|249|399|459) USD/);
    expect(PRIVATE_ONLINE_PRICING_SUMMARY_VI).toContain("Gói theo nhu cầu");
  });

  it("uses the shared rates where the old quote-only conflict appeared", () => {
    const online = readFileSync("src/routes/online-yoga-classes.tsx", "utf8");
    const about = readFileSync("src/routes/about.tsx", "utf8");
    const viOnline = readFileSync("src/routes/vi.lop-yoga-online.tsx", "utf8");

    expect(online).toContain("PRIVATE_ONLINE_PRICING_SUMMARY");
    expect(about).toContain("PRIVATE_ONLINE_PRICING_SUMMARY");
    expect(viOnline).toContain("PRIVATE_ONLINE_PRICING_SUMMARY_VI");
    expect(online).not.toContain("Private 1-on-1 online sessions are quoted individually");
    expect(online).not.toContain("Private 1-on-1 online sessions are arranged individually and quoted by enquiry");
    expect(about).not.toContain("Private\n              pricing and scheduling are arranged by enquiry");
  });

  it("keeps institutional custom quotations separate from consumer fixed rates", () => {
    const online = readFileSync("src/routes/online-yoga-classes.tsx", "utf8");
    const corporate = readFileSync("src/routes/corporate.tsx", "utf8");
    expect(online).toMatch(/Corporate groups remain quoted\s+individually/);
    expect(corporate).toContain("custom VND quotation");
  });
});
