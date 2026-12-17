import { describe, expect, it } from "vitest";
import { WORKDAY_POSTS } from "./blog/workday";
import { MAKEUP_GUIDE } from "./blog/makeup";
import { ONLINE_CLASS } from "./facts/online-class";
import { ONLINE_PLANS } from "./facts/pricing";
import { readSelection } from "./group-selection";
import { calendar, cities, slots } from "./facts/group-schedule";
import { getPostBySlug } from "./blog-posts";
import { groupLanguageLinks, PAIR_ONLINE_GROUP } from "./locale-routes";

describe("group page language links", () => {
  it.each([{}, { utm_source: "newsletter" }])("keeps the canonical language set for %o", (search) => {
    const links = groupLanguageLinks(search);
    expect(links.map((link) => link.hrefLang)).toEqual(["en", "vi", "x-default"]);
    expect(links.map((link) => new URL(link.href).pathname)).toEqual([
      PAIR_ONLINE_GROUP.en, PAIR_ONLINE_GROUP.vi, PAIR_ONLINE_GROUP.en,
    ]);
  });
  it.each([{ city: "Toronto" }, { batch: "A" }, { plan: "complete16" }, { city: "Dubai", batch: "custom" }])(
    "avoids language annotations on saved selections %o",
    (search) => expect(groupLanguageLinks(search)).toEqual([]),
  );
});

describe("public booking guidance", () => {
  it("keeps local dates and slots consistent in every workday table link", () => {
    const tables = WORKDAY_POSTS[0].body.filter((x) => x.type === "table");
    let n = 0;
    for (const t of tables)
      for (const [city, ...cells] of t.rows)
        for (const cell of cells) {
          if (!cell.includes("?city=")) continue;
          const url = new URL(cell.split("](")[1].slice(0, -1), "https://www.yogjivan.com");
          const choice = readSelection(url.search, "UTC", slots);
          expect(choice.city).toBe(city);
          expect(choice.slot).toBe(url.searchParams.get("batch"));
          if (choice.slot === "custom") throw Error("Expected an open January group");
          const first = calendar(choice.slot, ONLINE_PLANS[1], cities[city]).list[0];
          expect(cell).toContain(first.time);
          expect(cell).toContain(first.date);
          n++;
        }
    expect(n).toBe(16);
  });
  it("keeps the four Gulf links and Los Angeles as requests instead of assigned seats", () => {
    const urls =
      JSON.stringify(WORKDAY_POSTS[0].body).match(
        /\/online-yoga-classes\?city=[^)]*batch=custom#schedule/g,
      ) ?? [];
    expect(urls.map((u) => new URL(u, "https://www.yogjivan.com").searchParams.get("city")).sort())
      .toEqual(["Abu Dhabi", "Doha", "Dubai", "Los Angeles", "Riyadh"]);
    for (const u of urls)
      expect(readSelection(new URL(u, "https://www.yogjivan.com").search, "UTC", slots).slot).toBe(
        "custom",
      );
  });
  it("ties the replacement examples to the approved policy and distinct plans", () => {
    expect(getPostBySlug(MAKEUP_GUIDE.slug)).toBe(MAKEUP_GUIDE);
    expect(MAKEUP_GUIDE.body[0]).toEqual({ type: "p", text: ONLINE_CLASS.makeup });
    const b = MAKEUP_GUIDE.body.find((b) => b.type === "table");
    expect(b?.rows).toHaveLength(2);
    for (const [i, row] of (b?.rows ?? []).entries())
      expect(row[2]).toContain("to " + ONLINE_PLANS[i].classes + ".");
  });
});
