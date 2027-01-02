import { describe, expect, it } from "vitest";
import { BLOG_POSTS, isVietnamesePost, readingTime, relatedPosts, postsByDate } from "./blog-posts";
import { matchesJournal } from "./journal-search";
import { SHIFT_GUIDE } from "./blog/shift-guide";
import { readSelection } from "./group-selection";
import { calendar, cities, slots } from "./facts/group-schedule";
import { ONLINE_PLANS } from "./facts/pricing";

describe("Journal navigation", () => {
  it("looks inside guides, including their city tables, without indexing query syntax", () => {
    expect(matchesJournal(SHIFT_GUIDE, "Brisbane shifts")).toBe(true);
    expect(matchesJournal(SHIFT_GUIDE, "batch=d")).toBe(false);
    expect(matchesJournal(SHIFT_GUIDE, "Brisbane preview")).toBe(false);
    const winter = BLOG_POSTS.find((p) => p.slug === "live-online-yoga-canadian-winter")!;
    expect(matchesJournal(winter, "montreal winter")).toBe(true);
  });
  it("does not switch language or repeat a related article", () => {
    expect(new Set(BLOG_POSTS.map((p) => p.slug)).size).toBe(BLOG_POSTS.length);
    expect(postsByDate()).toContain(SHIFT_GUIDE);
    for (const p of BLOG_POSTS) {
      const vi = isVietnamesePost(p);
      if (vi) expect(readingTime(p)).toMatch(/^\d+ phút đọc$/);
      const recommended = relatedPosts(p);
      for (const item of recommended) {
        expect(isVietnamesePost(item)).toBe(vi);
        expect(item.slug).not.toBe(p.slug);
        for (const block of p.body) {
          if (block.type === "p") expect(block.text).not.toContain("](/blog/" + item.slug + ")");
        }
        expect(p.related.some((l) => l.to === "/blog/" + item.slug)).toBe(false);
      }
    }
  });
  it("matches dates to the live timetable, including the next day in Australia", () => {
    const links =
      JSON.stringify(SHIFT_GUIDE.body).match(/\/online-yoga-classes\?city=[^)]+#schedule/g) ?? [];
    expect(links).toHaveLength(7);
    for (const href of links) {
      const { search } = new URL(href, "https://www.yogjivan.com");
      const selection = readSelection(search, "Asia/Tokyo", slots);
      expect(selection.city).toBe(new URLSearchParams(search).get("city"));
      expect(selection.slot).toBe(new URLSearchParams(search).get("batch"));
      expect(selection.slot).not.toBe("custom");
    }
    for (const block of SHIFT_GUIDE.body) {
      if (block.type !== "table") continue;
      for (const [city, when, link] of block.rows) {
        if (!link?.includes("batch=D")) continue;
        const first = calendar("D", ONLINE_PLANS[1], cities[city]).list[0];
        expect(when).toBe(first.day + " " + first.date + " · " + first.time);
      }
    }
  });
});
