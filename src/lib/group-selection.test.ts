import { describe, expect, it } from "vitest";
import { pageViewKey } from "./group-navigation";
import { cities, slots } from "./facts/group-schedule";
import { ONLINE_PLANS } from "./facts/pricing";
import { readSelection, scheduleHref } from "./group-selection";

describe("shared group schedule choices", () => {
  it("reopens London Bronze with the right schedule while preserving campaign tags and anchor", () => {
    const original =
      "?city=Toronto&batch=C&plan=complete16&utm_source=meta&fbclid=123&phone=123&time=12:00";
    const before = readSelection(original, "America/Toronto", slots);
    const target = readSelection("?city=London&plan=essential8", "America/Toronto", slots);
    const url = new URL(scheduleHref(target, original, "#pricing"), "https://www.yogjivan.com");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      city: "London",
      batch: "B",
      plan: "essential8",
      utm_source: "meta",
      fbclid: "123",
    });
    expect(url.hash).toBe("#pricing");
    expect(readSelection(url.search, "Asia/Dubai", slots)).toEqual(target);
    expect(before).toMatchObject({ city: "Toronto", slot: "C", plan: { id: "complete16" } });
  });

  it("preserves explicit choices across every city, plan and time link", () => {
    for (const city of Object.keys(cities))
      for (const plan of ONLINE_PLANS)
        for (const slot of [...slots, "custom"] as const) {
          const chosen = { city, plan, slot };
          const url = new URL(scheduleHref(chosen), "https://www.yogjivan.com");
          expect(url.hash).toBe("#schedule");
          expect(readSelection(url.search, "UTC", slots)).toEqual(chosen);
        }
  });

  it("keeps custom requests distinct from open classes", () => {
    expect(readSelection("?city=Dubai", "UTC", slots).slot).toBe("custom");
    expect(readSelection("?city=London&batch=B", "UTC", ["A", "C", "D"]).slot).toBe("custom");
    expect(readSelection("?city=London&batch=E", "UTC", slots).slot).toBe("D");
    expect(readSelection("?city=London", "UTC", []).slot).toBe("custom");
    expect(readSelection("?city=__proto__", "Europe/London", slots).city).toBe("London");
  });

  it("never puts free text or contact fields into the shared link", () => {
    const href = scheduleHref(
      { city: "Someone's address", plan: ONLINE_PLANS[0], slot: "custom" },
      "?email=test&name=Person&city=something",
    );
    expect(href).toBe("/online-yoga-classes?city=other&batch=custom&plan=essential8#schedule");
    expect(readSelection("?city=other&batch=custom", "Europe/London", slots).city).toBe("");
  });
});

describe("group page views", () => {
  it("does not recount a plan, city or time change and still distinguishes a new campaign", () => {
    const pathname = "/online-yoga-classes";
    const key = (search: string) => pageViewKey({ pathname, search });
    expect(key("")).toBe(key("?city=London&plan=essential8&batch=B"));
    expect(key("?utm_source=meta&utm_medium=paid")).toBe(
      key("?city=Dubai&batch=custom&utm_medium=paid&utm_source=meta"),
    );
    expect(key("?utm_source=meta")).not.toBe(key("?utm_source=google"));
    expect(pageViewKey({ pathname: "/blog", search: "?city=Dubai" })).toBe("/blog?city=Dubai");
  });
});
