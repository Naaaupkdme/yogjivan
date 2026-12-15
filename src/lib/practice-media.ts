import variants from "./practice-media.json";

interface Rendition {
  thumb: string;
  small: string | null;
  large: string | null;
  smallWidth: number;
  largeWidth: number;
}

// The same studio asset can have a different hostname in Lovable and on the public site.
function lookup(original: string): Rendition | undefined {
  const name = original.split(/[?#]/, 1)[0].split("/").pop() ?? "";
  return Object.hasOwn(variants, name) ? variants[name as keyof typeof variants] : undefined;
}

export function practiceThumb(original: string) {
  return lookup(original)?.thumb ?? original;
}

export function practicePhoto(original: string, sizes: string) {
  const variant = lookup(original);
  if (!variant) return { src: original };
  const src = variant.large ?? original;
  if (!variant.small) return { src };
  return {
    src,
    sizes,
    srcSet: `${variant.small} ${variant.smallWidth}w, ${src} ${variant.largeWidth}w`,
  };
}
