import type { BlogPost } from "./blog/types";
import { normalize } from "./site-search";

const index = new WeakMap<BlogPost, string>();

function searchableText(post: BlogPost) {
  const cached = index.get(post);
  if (cached) return cached;
  const sections = post.body.flatMap((block) => {
    if ("rows" in block) return [...block.headers, ...block.rows.flat()];
    if ("items" in block) return block.items;
    return [block.text];
  });
  const text = normalize(
    [
      post.title,
      post.seoTitle,
      post.slug,
      post.cat,
      post.primaryKeyword,
      post.excerpt,
      post.metaDescription,
      ...(post.keyTakeaways ?? []),
      ...sections,
      ...(post.faqs ?? []).flatMap(({ q, a }) => [q, a]),
    ]
      .join(" ")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"),
  );
  index.set(post, text);
  return text;
}

export function matchesJournal(post: BlogPost, query: string) {
  const words = normalize(query).split(/ +/).filter(Boolean);
  if (!words.length) return true;
  const article = searchableText(post);
  return words.every((word) => article.includes(word));
}
