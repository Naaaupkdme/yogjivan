import { expect, it } from "vitest";
import { existsSync, statSync } from "node:fs";
import table from "./practice-media.json";
import { practicePhoto, practiceThumb } from "./practice-media";

it("keeps unrelated sources and returns a high resolution photo for the viewer", () => {
  expect(practicePhoto("/other.webp", "94vw")).toEqual({ src: "/other.webp" });
  expect(practiceThumb("/unmapped.png")).toBe("/unmapped.png");
  const src = "/media/yog_jivan_acro_stack.png?v=1";
  const image = practicePhoto(src, "94vw");
  expect(image.src).toMatch(/-large.webp$/);
  expect(image.srcSet).toContain("-small.webp");
  expect(practiceThumb(src)).toMatch(/-thumb.webp$/);
});

it("ships every referenced rendition with smaller thumbnails", () => {
  for (const variant of Object.values(table)) {
    const bytes = statSync("public" + variant.thumb).size;
    for (const path of [variant.small, variant.large]) {
      if (!path) continue;
      expect(existsSync("public" + path)).toBe(true);
      expect(bytes).toBeLessThan(statSync("public" + path).size);
    }
  }
});
