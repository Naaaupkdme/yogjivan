const FALLBACK_ORIGIN = "https://www.yogjivan.com";
const CONTROL_OR_BACKSLASH_RE = /[\u0000-\u001f\u007f\\]/;

/**
 * Restricts post-auth return destinations to clean same-origin relative
 * paths (`/path?query#hash`) and falls back to `"/"` for external,
 * scheme-based, backslash, or malformed inputs.
 */
export function sanitizeAuthRedirect(value: unknown, expectedOrigin = FALLBACK_ORIGIN): string {
  if (typeof value !== "string") return "/";
  if (CONTROL_OR_BACKSLASH_RE.test(value)) return "/";
  const candidate = value.trim();
  if (!candidate) return "/";
  if (!candidate.startsWith("/") || candidate.startsWith("//") || candidate.startsWith("/\\")) return "/";

  try {
    const base = new URL(expectedOrigin);
    const resolved = new URL(candidate, base);
    if (resolved.origin !== base.origin) return "/";

    let decodedPath: string;
    try {
      decodedPath = decodeURIComponent(resolved.pathname);
    } catch {
      return "/";
    }

    if (!decodedPath.startsWith("/") || decodedPath.startsWith("//") || decodedPath.includes("\\")) {
      return "/";
    }

    return `${resolved.pathname}${resolved.search}${resolved.hash}`;
  } catch {
    return "/";
  }
}
