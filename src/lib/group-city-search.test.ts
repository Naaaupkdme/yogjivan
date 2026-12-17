import { describe, expect, it } from "vitest";
import { matchingCities, cityLocation } from "./group-city-search";
import { cities, countries, calendar, validChoice, slots } from "./facts/group-schedule";
import { ONLINE_PLANS } from "./facts/pricing";
import { readSelection } from "./group-selection";

describe("local timetable discovery", () => {
  it.each([
    ["Texas USA", "Dallas"],
    ["Houston, TX", "Houston"],
    ["Ontario Canada", "Toronto"],
    ["Québec", "Montréal"],
    ["British Columbia", "Vancouver"],
    ["NSW", "Sydney"],
    ["Victoria", "Melbourne"],
    ["Queensland", "Brisbane"],
    ["Bangalore", "Bengaluru"],
    ["Maharashtra", "Pune"],
    ["New Delhi", "Delhi"],
    ["California", "San Francisco"],
    ["Karnataka", "Bengaluru"],
    ["NYC", "New York"],
  ])("finds %s", (term, city) => expect(matchingCities(term)).toContain(city));
  it("leaves an unknown place for the manual time zone picker", () => {
    expect(matchingCities("Atlantis")).toEqual([]);
    expect(matchingCities("Texas Canada")).toEqual([]);
  });
  it("keeps known city links bookable in the selected zone", () => {
    for (const [city, zone] of Object.entries(cities)) {
      expect(cityLocation(city)).toContain(countries[zone]);
      expect(matchingCities(city)).toContain(city);
      const { slot } = readSelection("?city=" + encodeURIComponent(city), "UTC", slots);
      if (slot === "custom") continue;
      const plan = ONLINE_PLANS[1];
      const row = calendar(slot, plan, zone);
      expect(
        validChoice({
          group_city: city,
          group_zone: zone,
          group_plan: plan.id,
          group_cycle: "2027-01",
          group_slot: slot,
          group_days: row.days,
          group_time: row.time,
        }),
      ).toBe(true);
    }
  });
});
