import { matchesJournal } from "./journal-search";
import { afterEach, describe, expect, it, vi } from "vitest";
import { trackCta, planDestination, bookingDestination, trackFormStart, trackGenerateLead } from "./analytics";
import { BLOG_POSTS, formatJournalDate } from "./blog-posts";
import { WORKDAY_POSTS } from "./blog/workday";
import { cities, slots } from "./facts/group-schedule";
import { readSelection } from "./group-selection";

describe("journal links and dates", () => {
  it("finds the camera setup guide by the example search in the journal", () => {
    const guide = BLOG_POSTS.find((p) => p.slug === "online-yoga-camera-setup")!;
    expect(matchesJournal(guide, "Camera setup")).toBe(true);
    expect(matchesJournal(guide, "PHONE   camera")).toBe(true);
    expect(matchesJournal(guide, "camera prenatal")).toBe(false);
  });

  it("renders calendar dates in the same day even west of UTC", () => {
    for (const post of BLOG_POSTS) {
      for (const date of [post.date, post.updated].filter(Boolean) as string[]) {
        expect(formatJournalDate(date)).toBe(
          new Date(date).toLocaleDateString("en-US", { timeZone: "UTC", dateStyle: "long" }),
        );
      }
    }
    expect(formatJournalDate("2026-12-15")).toBe("December 15, 2026");
  });

  it("opens supported cities and batches from office-worker guides", () => {
    const links =
      JSON.stringify(WORKDAY_POSTS).match(/\/online-yoga-classes\?city=[^)]+#schedule/g) || [];
    expect(links.length).toBeGreaterThanOrEqual(14);
    for (const link of links) {
      const u = new URL(link, "https://www.yogjivan.com");
      const selected = readSelection(u.search, "Asia/Tokyo", slots);
      expect(Object.hasOwn(cities, selected.city)).toBe(true);
      expect(selected.city).toBe(u.searchParams.get("city"));
      expect(selected.slot).toBe(u.searchParams.get("batch"));
    }
  });
});

describe("enquiry measurement", () => {
  afterEach(() => vi.unstubAllGlobals());
  const origin = "https://www.yogjivan.com";
  it("keeps plan visits distinct from bookings without sending URL fields", () => {
    for (const [path, format] of [
      ["/online-couples-yoga#couples-plans", "couples"], ["/online-family-yoga#family-plans", "family"],
      ["/private-online-yoga?name=test#private-plans", "private"], ["/online-yoga-classes#pricing", "group"],
    ] as const) {
      const url = new URL(path, origin);
      expect(planDestination(url, origin)).toBe(format);
      expect(bookingDestination(url, origin)).toBeUndefined();
      expect(planDestination(new URL(path, "https://example.org"), origin)).toBeUndefined();
    }
    expect(planDestination(new URL("/careers#pricing", origin), origin)).toBeUndefined();
  });
  it("only counts first-party enquiry targets", () => {
    const read = (path: string) => bookingDestination(new URL(path, origin), origin);
    expect(read("/private-online-yoga#private-enquiry")?.service_category).toBe("private_online");
    expect(read("/online-yoga-classes?city=London#schedule")?.service_category).toBe(
      "online_group",
    );
    expect(read("/online-yoga-classes#group-request")?.destination_type).toBe("form_anchor");
    expect(read("/online-couples-yoga#book-session")?.form_id).toBe("shared_yoga_couples");
    expect(read("/online-family-yoga#plan-session")?.form_id).toBe("shared_yoga_family");
    expect(read("/online-family-yoga#family-plans")).toBeUndefined();
    expect(read("https://example.org/online-couples-yoga#book-session")).toBeUndefined();
    expect(read("/private-online-yoga#private-plans")).toBeUndefined();
    expect(read("https://example.org/online-yoga-classes#schedule")).toBeUndefined();
  });
  it("only queues comparison clicks during analytics opt-in", () => {
    let analytics = false;
    const gtag = vi.fn();
    vi.stubGlobal("window", {
      location: new URL(origin + "/programs"),
      localStorage: { getItem: () => JSON.stringify({ analytics, marketing: false }) },
      gtag,
    });
    const compare = () => trackCta("class_plan_click", "body", { class_format: "couples" });
    compare();
    expect(gtag).not.toHaveBeenCalled();
    analytics = true;
    compare();
    analytics = false;
    compare();
    expect(gtag).toHaveBeenCalledTimes(1);
    expect(gtag).toHaveBeenCalledWith("event", "class_plan_click", expect.objectContaining({ class_format: "couples" }));
  });
  it("gates starts, keeps accepted flows distinct and drops untrusted values", () => {
    let analytics = false;
    const gtag = vi.fn();
    vi.stubGlobal("window", {
      location: new URL(origin + "/online-yoga-classes?email=test@example.org#private"),
      localStorage: { getItem: () => JSON.stringify({ analytics, marketing: false }) },
      gtag,
    });
    vi.stubGlobal("document", { referrer: "https://example.org/private?phone=123" });
    const start = () => trackFormStart("online_group_quick_enquiry");
    start();
    expect(gtag).not.toHaveBeenCalled();
    analytics = true;
    start();
    start();
    expect(gtag).toHaveBeenCalledTimes(1);
    expect(gtag.mock.calls[0]).toEqual([
      "event",
      "booking_form_start",
      expect.objectContaining({
        service_category: "online_group",
        form_id: "online_group_quick_enquiry",
      }),
    ]);
    trackGenerateLead("private_online", "private_yoga_enquiry", "id1", "private_yoga_demo");
    trackGenerateLead("online_group", "online_group_quick_enquiry", "id2", "test@example.org");
    expect(gtag.mock.calls[1][2].funnel).toBe("private_yoga_demo");
    expect(gtag.mock.calls[2][2]).not.toHaveProperty("funnel");
    trackFormStart("private_yoga_enquiry");
    trackFormStart("private_yoga_enquiry");
    trackFormStart("smart_consultation");
    trackFormStart("book_online_yoga");
    trackFormStart("test@example.org");
    expect(gtag.mock.calls.map((call) => call[1])).toEqual([
      "booking_form_start",
      "generate_lead",
      "generate_lead",
      "booking_form_start",
      "enquiry_form_focus",
      "booking_form_start",
    ]);
    expect(gtag.mock.calls[5][2].service_category).toBe("online_group");
    expect(gtag.mock.calls[3][2].service_category).toBe("private_online");
    expect(JSON.stringify(gtag.mock.calls)).not.toMatch(/test@|phone=|#private|email=/);
    gtag.mockClear();
    for (const id of ["shared_yoga_couples", "shared_yoga_family", "shared_yoga_parent_child"]) {
      trackFormStart(id);
      trackFormStart(id);
    }
    trackFormStart("shared_yoga_test@example.org");
    expect(gtag.mock.calls.map((call) => call[2].form_id)).toEqual([
      "shared_yoga_couples", "shared_yoga_family", "shared_yoga_parent_child",
    ]);
    expect(JSON.stringify(gtag.mock.calls)).not.toMatch(/test@|phone=|#private|email=/);
  });
});
