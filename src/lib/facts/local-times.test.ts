import { describe, it, expect } from "vitest";
import { calendar, cities } from "./group-schedule";
import { ONLINE_PLANS } from "./pricing";
describe("January 2027 local class times", () => {
  it.each([
    ["Winnipeg", "19:00"],
    ["Edmonton", "18:00"],
    ["Calgary", "18:00"],
    ["Vancouver", "17:00"],
    ["Toronto", "19:00"],
    ["Chicago", "18:00"],
    ["Denver", "17:00"],
    ["Los Angeles", "16:00"],
  ])("keeps Batch A anchored in %s", (city, time) => {
    for (const plan of ONLINE_PLANS)
      expect(calendar("A", plan, cities[city]).list.every((lesson) => lesson.time === time)).toBe(
        true,
      );
  });
});
