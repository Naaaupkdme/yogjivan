import { FAMILY_CHECKLIST } from "./blog/family-checklist";
import { INDIA_TIMETABLE } from "./blog/india-timetable";
import { PARTNER_GUIDE } from "./blog/partner-guide";
import { MAKEUP_GUIDE } from "./blog/makeup";
import { SHIFT_GUIDE } from "./blog/shift-guide";
import { VI_BLOG_SLUGS } from "./locale-routes";
import { WORKDAY_POSTS } from "./blog/workday";
// Blog posts data. Add entries to the cluster files below and they appear
// automatically on /blog, /blog/$slug, sitewide search and sitemap.xml.

import { BOOKING_GUIDES } from "@/lib/blog/booking-guides";
import { LEGACY_POSTS } from "@/lib/blog/legacy-posts";
import { GROWTH_POSTS } from "@/lib/blog/growth-posts";
import { PRIVATE_POSTS } from "@/lib/blog/private-posts";
import { BUYER_POSTS } from "@/lib/blog/buyer-posts";
import type { BlogPost } from "@/lib/blog/types";

export type { BlogPost, BlogFaq, BlogBlock, BlogCluster, BlogCta } from "@/lib/blog/types";

export const BLOG_POSTS: BlogPost[] = [
  FAMILY_CHECKLIST,
  INDIA_TIMETABLE,
  PARTNER_GUIDE,
  SHIFT_GUIDE,
  MAKEUP_GUIDE,
  ...WORKDAY_POSTS,
  ...BOOKING_GUIDES,
  ...BUYER_POSTS,
  ...PRIVATE_POSTS,
  ...GROWTH_POSTS,
  ...LEGACY_POSTS,
];

// Article dates are editorial calendar dates, independent of the reader's clock.
const journalDates = (["en-US", "vi-VN"] as const).map(
  (locale) =>
    new Intl.DateTimeFormat(locale, {
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    }),
);

export function formatJournalDate(date: string, vietnamese = false) {
  return journalDates[vietnamese ? 1 : 0].format(new Date(date));
}

export function getPostBySlug(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((p) => p.slug === slug);
}

export function isVietnamesePost(post: BlogPost) {
  return VI_BLOG_SLUGS.some((slug) => slug === post.slug);
}

export function readingTime(post: BlogPost) {
  return isVietnamesePost(post) ? post.read.replace(/ min$/, " phút đọc") : post.read + " read";
}

const newest = (a: BlogPost, b: BlogPost) =>
  (b.updated ?? b.date).localeCompare(a.updated ?? a.date) || b.date.localeCompare(a.date);

export function postsByDate(): BlogPost[] {
  return [...BLOG_POSTS].sort(newest);
}

export function relatedPosts(post: BlogPost, limit = 3): BlogPost[] {
  // Reserve recommendation cards for guides the reader hasn't already seen.
  const pathOf = (url: string) =>
    url.replace(/^https?:\/\/(?:www\.)?yogjivan\.com\//, "/").split(/[?#]/)[0];
  const linked = new Set(post.related.map((link) => pathOf(link.to)));
  for (const block of post.body) {
    if (block.type !== "p") continue;
    for (const match of block.text.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
      linked.add(pathOf(match[1]));
    }
  }
  // An edit date alone is not a reason to send a reader to a specific market or household.
  const familyReader = linked.has("/online-family-yoga") || post.cat === "Family yoga";
  const scheduleReader = post.cat === INDIA_TIMETABLE.cat || linked.has("/online-yoga-classes");
  const others = BLOG_POSTS.filter(
    (p) =>
      p.slug !== post.slug &&
      (p !== FAMILY_CHECKLIST || familyReader) &&
      (p !== INDIA_TIMETABLE || scheduleReader) &&
      isVietnamesePost(p) === isVietnamesePost(post) &&
      !linked.has("/blog/" + p.slug),
  );
  const score = (p: BlogPost) =>
    (p.cluster && p.cluster === post.cluster ? 2 : 0) + (p.cat === post.cat ? 1 : 0);
  return others.sort((a, b) => score(b) - score(a) || newest(a, b)).slice(0, limit);
}
