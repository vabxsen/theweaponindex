/**
 * Builds Wikimedia thumbnail URLs for hotlinked Commons images.
 *
 * Wikimedia serves pre-rendered thumbnails at a set of standard widths; using
 * only those widths keeps requests cache-friendly and within Wikimedia's
 * hotlinking guidance. Images are never proxied through Vercel image optimisation.
 */
export const WIKIMEDIA_WIDTHS = [330, 500, 960, 1280, 1920] as const;

/** Commons API URLs may carry tracking parameters; thumbnails need the bare file path. */
export const cleanWikimediaUrl = (url: string) => url.replace(/[?#].*$/, "");

export function wikimediaThumb(rawUrl: string, width: number, originalWidth: number): string {
  const originalUrl = cleanWikimediaUrl(rawUrl);
  if (width >= originalWidth) return originalUrl;
  const m = originalUrl.match(/^(https:\/\/upload\.wikimedia\.org\/wikipedia\/[^/]+)\/([0-9a-f]\/[0-9a-f]{2})\/([^/]+)$/);
  if (!m) return originalUrl;
  const [, base, hash, file] = m;
  return `${base}/thumb/${hash}/${file}/${width}px-${file}`;
}

export function wikimediaSrcSet(rawUrl: string, originalWidth: number): { src: string; srcSet: string } {
  const originalUrl = cleanWikimediaUrl(rawUrl);
  const widths = WIKIMEDIA_WIDTHS.filter((w) => w < originalWidth);
  const entries = widths.map((w) => `${wikimediaThumb(originalUrl, w, originalWidth)} ${w}w`);
  // Include the original as the largest candidate only when it is not excessively large.
  if (originalWidth <= 2600 || widths.length === 0) entries.push(`${originalUrl} ${originalWidth}w`);
  const src = wikimediaThumb(originalUrl, widths.includes(960) ? 960 : (widths.at(-1) ?? originalWidth), originalWidth);
  return { src, srcSet: entries.join(", ") };
}
