// SOURCE OF TRUTH — EN <-> VI route mapping and hreflang emission.
//
// Google guidance applied:
//  - different languages live on DIFFERENT URLs (not client-state toggles)
//  - hreflang sets are reciprocal and include self + x-default
//  - a genuine VI page self-canonicals; it never canonicals to EN
//  - no automatic redirect based on browser / IP / Accept-Language
//
// Only TRUE equivalents are paired. /vi/yoga-hai-duong has no English
// equivalent and is deliberately absent from this table.

export const SITE_ORIGIN = "https://www.yogjivan.com";

export type LocalePair = { en: string; vi: string };

export const PAIR_HOME: LocalePair = { en: "/", vi: "/vi" };
export const PAIR_ABOUT: LocalePair = { en: "/about", vi: "/vi/gioi-thieu" };
export const PAIR_ONLINE: LocalePair = {
  en: "/online-yoga-classes",
  vi: "/vi/lop-yoga-online",
};
export const PAIR_PRIVATE: LocalePair = {
  en: "/private-online-yoga",
  vi: "/vi/yoga-1-kem-1-online",
};
export const PAIR_CORPORATE: LocalePair = {
  en: "/corporate",
  vi: "/vi/yoga-doanh-nghiep",
};
export const PAIR_SCHOOL: LocalePair = {
  en: "/school-yoga",
  vi: "/vi/yoga-hoc-duong",
};
/** Backwards-compatibility alias for tests and prior imports */
export const PAIR_KIDS: LocalePair = PAIR_SCHOOL;

export const LOCALE_PAIRS: readonly LocalePair[] = [
  PAIR_HOME,
  PAIR_ABOUT,
  PAIR_ONLINE,
  PAIR_PRIVATE,
  PAIR_CORPORATE,
  PAIR_SCHOOL,
] as const;

/** All indexable Vietnamese routes (used by the sitemap). */
export const VI_ROUTES = [
  "/vi",
  "/vi/gioi-thieu",
  "/vi/yoga-hai-duong",
  "/vi/lop-yoga-online",
  "/vi/yoga-1-kem-1-online",
  "/vi/yoga-doanh-nghiep",
  "/vi/yoga-hoc-duong",
] as const;

const normalise = (path: string) => {
  const clean = path.split("?")[0]!.split("#")[0]!;
  if (clean === "" || clean === "/") return "/";
  return clean.replace(/\/+$/, "");
};

const matches = (a: string, b: string) => normalise(a) === normalise(b);

export function viCounterpart(path: string): string | null {
  const pair = LOCALE_PAIRS.find((p) => matches(p.en, path));
  return pair ? pair.vi : null;
}

export function enCounterpart(path: string): string | null {
  const pair = LOCALE_PAIRS.find((p) => matches(p.vi, path));
  return pair ? pair.en : null;
}

export const VI_BLOG_SLUGS = [
  "checklist-to-chuc-buoi-yoga-tai-van-phong",
  "chuan-bi-buoi-yoga-hoc-duong-dau-tien",
] as const;

export function isViPath(path: string): boolean {
  const clean = normalise(path);
  // Boundary-safe: "/video" or "/vietnam" must NOT classify as Vietnamese.
  if (clean === "/vi" || clean.startsWith("/vi/")) return true;
  for (const slug of VI_BLOG_SLUGS) {
    if (clean === `/blog/${slug}` || clean === `/blog/${slug}/`) return true;
  }
  return false;
}

/**
 * Where the language control should send the visitor.
 * Unmapped EN routes fall back to the Vietnamese hub, never to a
 * same-URL partial translation. Unmapped VI routes fall back to `/`.
 */
export function languageSwitchTarget(path: string, search = "", hash = ""): LocalePair {
  const en = isViPath(path) ? enCounterpart(path) : path;
  const vi = isViPath(path) ? path : viCounterpart(path);
  return {
    en: en ? localeLink(en, search, hash) : "/",
    vi: vi ? localeLink(vi, search, hash) : "/vi",
  };
}

function localeLink(path: string, search: string, hash: string): string {
  let anchor = hash.replace(/^#/, "");
  if (path === PAIR_PRIVATE.en && (anchor === "tu-van" || anchor === "tu-van-form")) anchor = "private-enquiry";
  if (path === PAIR_PRIVATE.vi && (anchor === "private-enquiry" || anchor === "private-enquiry-form" || anchor === "enquiry-form")) anchor = "tu-van";
  return `${path}${search}${anchor ? `#${anchor}` : ""}`;
}

type HeadLink = { rel: string; href: string; hrefLang?: string };

/**
 * Reciprocal hreflang set for a TRUE equivalent pair.
 * `xDefault` is the English URL of the pair (the homepage pair uses `/`).
 */
export function hreflangLinks(pair: LocalePair): HeadLink[] {
  const en = `${SITE_ORIGIN}${pair.en}`;
  const vi = `${SITE_ORIGIN}${pair.vi}`;
  return [
    { rel: "alternate", hrefLang: "en", href: en },
    { rel: "alternate", hrefLang: "vi", href: vi },
    { rel: "alternate", hrefLang: "x-default", href: en },
  ];
}

export const PAIR_ONLINE_GROUP = PAIR_ONLINE;

// A saved timetable choice is a view of the English group page. The translated
// page does not represent the same choice. Keep the alternate set on the main pair.
export function groupLanguageLinks(search: object): HeadLink[] {
  return ["city", "batch", "plan"].some((key) => Object.prototype.hasOwnProperty.call(search, key))
    ? []
    : hreflangLinks(PAIR_ONLINE_GROUP);
}

export const LANG_STORAGE_KEY = "yj_lang";

/** URL owns the rendered language: /vi/* is Vietnamese, everything else English. */
export function langForPath(path: string): "EN" | "VI" {
  return isViPath(path) ? "VI" : "EN";
}

/**
 * Initial-mount-only preference redirect. Returns the Vietnamese counterpart
 * (preserving search + hash) when a visitor saved "VI" and lands on an English
 * route that has a TRUE Vietnamese equivalent; otherwise null. Never redirects
 * VI routes, unmapped routes, or when the preference is absent/EN.
 */
export function preferredLocaleRedirect(
  pathname: string,
  stored: string | null,
  search = "",
  hash = "",
): string | null {
  if (stored !== "VI" || isViPath(pathname)) return null;
  const vi = viCounterpart(pathname);
  if (!vi || normalise(vi) === normalise(pathname)) return null;
  return localeLink(vi, search, hash);
}
