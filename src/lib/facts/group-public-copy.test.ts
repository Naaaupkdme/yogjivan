import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { ONLINE_CLASS } from "./online-class";
import { ONLINE_PLANS } from "./pricing";

it.each(["llms.txt", "pricing.md"])("keeps %s consistent with the live group offer", (file) => {
  const copy = readFileSync(`public/${file}`, "utf8");
  expect(copy).toContain(ONLINE_CLASS.makeup);
  expect(copy).not.toMatch(/48[- ]hours?.{0,50}recording|recording.{0,50}48[- ]hours?/i);
  for (const plan of ONLINE_PLANS) {
    const line = copy.split("\n").find((item) => item.startsWith(`- ${plan.label} —`));
    expect(line).toContain(`${plan.classes} classes`);
    expect(line).toContain(`US$${plan.priceUSD} `);
    expect(line).toContain(`${plan.weeks} ${plan.weeks === 4 ? "" : "teaching "}weeks`);
  }
});
