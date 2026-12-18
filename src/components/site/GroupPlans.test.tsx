import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { GroupPlans } from "./GroupPlans";

function copy(vi = false) {
  return renderToStaticMarkup(<GroupPlans vi={vi} />)
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ");
}

it("distinguishes weekly frequency from the class count and calendar validity", () => {
  const en = copy();
  expect(en).toContain("2 classes a week 8 classes in 4 weeks");
  expect(en).toContain("4 classes a week 16 classes in 4 weeks");
  expect(en).toContain("4 classes a week 48 classes in 12 weeks");
  expect(en).toContain("4 classes a week 96 classes in 6 months 24 teaching weeks");
});

it("shows the same plan durations in Vietnamese", () => {
  const vi = copy(true);
  expect(vi).toContain("2 buổi mỗi tuần 8 buổi trong 4 tuần");
  expect(vi).toContain("4 buổi mỗi tuần 96 buổi trong 6 tháng 24 tuần học");
});
