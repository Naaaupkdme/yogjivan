import { describe, expect, it } from "vitest";
import { getPostBySlug } from "./blog-posts";
import { ONLINE_PLANS, groupDescription, formatUSD } from "./facts/pricing";

function guide(slug: string) {
  const article = getPostBySlug(slug);
  expect(article?.updated).toBe(slug === "how-much-do-online-yoga-classes-cost" || slug === "first-live-online-yoga-class" ? "2026-12-22" : "2026-12-16");
  return JSON.stringify(article?.body);
}

describe("search entry points for live classes", () => {
  it("compares actual attendance using current four-week prices", () => {
    const page = guide("how-much-do-online-yoga-classes-cost");
    const [twice, four] = ONLINE_PLANS;
    for (const plan of [twice, four]) {
      expect(page).toContain(groupDescription(plan));
      expect(page).toContain(formatUSD(plan.priceUSD / plan.classes));
    }
    expect(page).toContain(formatUSD(four.priceUSD / twice.classes));
    expect(page).not.toMatch(/12-month membership|one-month membership/i);
  });

  it("provides distinct choices for a first class without skipping setup", () => {
    const page = guide("first-live-online-yoga-class");
    for (const url of ["/online-yoga-classes#schedule", "/private-online-yoga", "/blog/online-yoga-camera-setup"]) {
      expect(page).toContain(url);
    }
  });

  it("gives desk workers both fixed and changing schedule options", () => {
    const page = guide("desk-worker-yoga-back-neck-shoulders");
    expect(page).toContain("/online-yoga-classes#schedule");
    expect(page).toContain("/blog/online-yoga-for-shift-workers");
  });
});
