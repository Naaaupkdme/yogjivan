import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CameraViews, PracticeChoice } from "@/components/site/GuideAids";
import { getPostBySlug } from "@/lib/blog-posts";

describe("journal to class navigation", () => {
  it("connects each partner choice to a distinct, existing heading", () => {
    const post = getPostBySlug("partner-yoga-poses-for-two-beginners")!;
    const ids = post.body.flatMap((b) => b.type === "h2" && b.id ? [b.id] : []);
    expect(ids).toContain("choose-a-pose");
    const html = renderToStaticMarkup(createElement(PracticeChoice));
    const links = [...html.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(links).size).toBe(3);
    for (const target of links) expect(ids.filter((id) => id === target)).toHaveLength(1);
    expect(post.cta?.primary).toMatchObject({ to: "/online-couples-yoga", hash: "couples-plans" });
  });

  it("retains the phone check and adds accessible framing instructions", () => {
    const post = getPostBySlug("online-yoga-camera-setup")!;
    const headings = post.body.flatMap((b) => b.type === "h2" && b.id ? [b.id] : []);
    expect(headings).toEqual(expect.arrayContaining(["zoom-equipment", "frame-check", "student-camera-check"]));
    const html = renderToStaticMarkup(createElement(CameraViews));
    expect(html).toContain("fingertips");
    expect(html).toContain("both ends of the mat");
    expect(html).not.toContain("<img");
  });
});
