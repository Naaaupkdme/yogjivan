import { SITE } from "./content";

export const CAREERS_SOCIAL_IMAGE = `${SITE}/assets/careers/teacher-careers-social.jpg`;

export function careersMeta(opts: { title: string; description: string; path: string; noindex?: boolean; image?: boolean }) {
  const url = `${SITE}${opts.path}`;
  const meta: Record<string, string>[] = [
    { title: opts.title },
    { name: "description", content: opts.description },
    { property: "og:title", content: opts.title },
    { property: "og:description", content: opts.description },
    { property: "og:type", content: "website" },
    { property: "og:url", content: url },
    { name: "twitter:card", content: opts.image === false ? "summary" : "summary_large_image" },
  ];
  if (opts.image !== false) {
    meta.push(
      { property: "og:image", content: CAREERS_SOCIAL_IMAGE },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:image", content: CAREERS_SOCIAL_IMAGE },
    );
  }
  if (opts.noindex) meta.push({ name: "robots", content: "noindex, nofollow" });
  return { meta, links: opts.noindex ? [] : [{ rel: "canonical", href: url }] };
}
