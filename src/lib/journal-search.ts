import type { BlogPost } from "./blog/types";
import { normalize } from "./site-search";

export function matchesJournal(post: BlogPost, query: string) {
  const words = normalize(query).split(/ +/).filter(Boolean);
  if (!words.length) return true;
  const article = normalize(
    [
      post.title,
      post.seoTitle,
      post.slug.replaceAll("-", " "),
      post.cat,
      post.primaryKeyword,
      post.excerpt,
      post.metaDescription,
    ].join(" "),
  );
  return words.every((word) => article.includes(word));
}
