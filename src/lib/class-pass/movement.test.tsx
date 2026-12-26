import { it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Movement, standardSetup } from "./movement";
import type { CheckIn } from "./progress";
const first: CheckIn = {
  day: "2026-12-01",
  protocol: standardSetup,
  backbend_cm: 24,
  balance: 8,
  focus: 3,
  mobility: 3,
  note: "",
  next: "",
};
const last = { ...first, day: "2026-12-15", backbend_cm: 19 };
function show(row: CheckIn, base?: CheckIn) {
  return renderToStaticMarkup(
    <Movement reviews={base ? [base, row] : [row]} last={row} base={base} />,
  );
}
it("shows one baseline without inventing an improvement", () => {
  expect(show(first)).not.toMatch(/closer|Before|farther/);
});
it("does not compare changed protocols or draw an assumed block", () => {
  expect(show({ ...last, protocol: "new setup" }, first)).not.toMatch(/closer|block|Before/);
});
it("does not compare a missing reading with zero", () => {
  expect(show(last, { ...first, backbend_cm: null })).not.toContain("farther");
});
it("shows a valid zero and rounds decimal changes", () => {
  expect(show({ ...last, backbend_cm: 0 }, first)).toContain("24 cm closer");
  expect(show({ ...last, backbend_cm: 24.1 }, first)).toContain("0.1 cm farther away");
});
it("labels forward reach alone correctly", () => {
  expect(show({ ...last, backbend_cm: null, reach_cm: 11 })).toContain("fingertips to the floor");
});
