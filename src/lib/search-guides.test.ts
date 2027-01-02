import { describe, expect, it } from "vitest";
import { getPostBySlug } from "./blog-posts";
import { ONLINE_PLANS, groupDescription, formatUSD } from "./facts/pricing";

function guide(slug: string) {
  const article = getPostBySlug(slug);
  expect(article?.updated).toBe(
    slug === "how-much-do-online-yoga-classes-cost" || slug === "first-live-online-yoga-class"
      ? "2027-01-01"
      : "2026-12-16",
  );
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
    for (const url of [
      "/online-yoga-classes#schedule",
      "/private-online-yoga",
      "/blog/online-yoga-camera-setup",
    ]) {
      expect(page).toContain(url);
    }
  });

  it("gives desk workers both fixed and changing schedule options", () => {
    const page = guide("desk-worker-yoga-back-neck-shoulders");
    expect(page).toContain("/online-yoga-classes#schedule");
    expect(page).toContain("/blog/online-yoga-for-shift-workers");
  });
});

describe("journal links to the next booking decision", () => {
  it.each([
    ["online-yoga-camera-setup", "can-an-online-yoga-teacher-correct-your-posture"],
    ["private-online-yoga-vs-group-classes", "how-much-do-online-yoga-classes-cost"],
    ["partner-yoga-poses-for-two-beginners", "choose-family-yoga-booking"],
    ["what-happens-in-a-private-online-yoga-session", "planning-online-yoga-together"],
    [
      "how-yog-jivan-matches-your-private-yoga-teacher",
      "private-yoga-for-intermediate-and-advanced-students",
    ],
    ["first-live-online-yoga-class", "online-yoga-with-posture-correction"],
    ["choose-family-yoga-booking", "online-yoga-for-two-camera-setup"],
    ["planning-online-yoga-together", "partner-yoga-poses-for-two-beginners"],
  ])("links %s to the published guide %s in the article body", (source, target) => {
    const paragraphs = getPostBySlug(source)?.body.filter((block) => block.type === "p");
    expect(paragraphs?.some((p) => p.text.includes(`](/blog/${target})`))).toBe(true);
    expect(getPostBySlug(target)?.slug).toBe(target);
  });
});
