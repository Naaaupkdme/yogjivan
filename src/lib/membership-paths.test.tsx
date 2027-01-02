import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { FamilyChecklist } from "@/components/site/FamilyChecklist";
import { BLOG_POSTS, relatedPosts, getPostBySlug } from "./blog-posts";
import { matchingCities } from "./group-city-search";
import { readSelection } from "./group-selection";
import { calendar, cities, slots } from "./facts/group-schedule";

describe("membership discovery", () => {
  it("links the camera setup table to a relevant guide for each household", () => {
    const post = getPostBySlug("online-yoga-camera-setup")!;
    const table = post.body.find((block) => block.type === "table");
    if (table?.type !== "table") throw Error("Missing setup table");
    const guides = [
      "how-to-choose-a-private-online-yoga-teacher",
      "online-yoga-for-two-camera-setup",
      "first-family-yoga-class-checklist",
    ];
    guides.forEach((slug, index) => {
      expect(getPostBySlug(slug)?.slug).toBe(slug);
      expect(table.rows[index][2]).toContain("](/blog/" + slug + ")");
    });
  });
  it("keeps family recommendations on relevant reading paths", () => {
    const slug = "first-family-yoga-class-checklist";
    const suggestions = (id: string) => relatedPosts(getPostBySlug(id)!).map((p) => p.slug);
    expect(suggestions("beginners-guide-to-20-minutes-of-stillness")).not.toContain(slug);
    expect(suggestions("partner-yoga-poses-for-two-beginners")).toContain(slug);
    expect(suggestions("choose-family-yoga-booking")).not.toContain(slug);
  });
  it.each([
    ["Sài Gòn", "Ho Chi Minh City"],
    ["Đà Nẵng", "Da Nang"],
    ["Hải Dương", "Hai Duong"],
    ["Hà Nội", "Hanoi"],
    ["Gurgaon NCR", "Gurugram"],
    ["Texas US", "Austin"],
    ["SG", "Singapore"],
    ["Nova Scotia", "Halifax"],
    ["Washington USA", "Seattle"],
    ["South Australia", "Adelaide"],
  ])("finds %s", (term, city) => expect(matchingCities(term)).toContain(city));
  it("opens the advertised two-day schedule without defaulting to 16 classes", () => {
    const guide = BLOG_POSTS.find((g) => g.slug === "online-yoga-before-or-after-work")!;
    const table = guide.body.find(
      (b) => b.type === "table" && b.headers[1] === "Two days each week",
    );
    if (table?.type !== "table") throw Error("Missing weekly table");
    expect(table.rows.length).toBe(6);
    for (const [label, days, link] of table.rows) {
      const url = new URL(link.split("](")[1].slice(0, -1), "https://www.yogjivan.com");
      const { city, slot, plan } = readSelection(url.search, "UTC", slots);
      if (slot === "custom") throw Error("Unexpected slot");
      const row = calendar(slot, plan, cities[city]);
      expect(label).toBe(city);
      expect(link).toContain(row.time);
      expect(row.days).toBe(
        days
          .split(" and ")
          .map((d) => d.slice(0, 3))
          .join(" "),
      );
      expect(row.list).toHaveLength(8);
      expect(
        readSelection(
          url.search,
          "UTC",
          slots.filter((id) => id !== slot),
        ).slot,
      ).toBe("custom");
    }
  });
  it("provides five accessible local checks with no personal fields", () => {
    const html = renderToStaticMarkup(<FamilyChecklist />);
    expect(html.match(/type="checkbox"/g)).toHaveLength(5);
    expect(html).toContain("0 of 5 checked");
    expect(html).not.toMatch(/<form|name=|type="text"/);
  });
});
