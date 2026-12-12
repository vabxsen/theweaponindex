/**
 * npm run research:resolve
 *
 * For every record with a `wikipedia` title:
 *   1. resolves redirects to the canonical article title,
 *   2. stores the article's Wikidata QID (`wikidata`),
 *   3. takes the article's *free* lead image (pageprops.page_image_free — never a
 *      fair-use file) and fetches its licence metadata from Wikimedia Commons,
 *      writing data/seed/images.json.
 *
 * Images are hotlinked from upload.wikimedia.org (see src/lib/wikimedia-loader.ts);
 * nothing is downloaded into the repository. Problems are written to
 * data/reports/resolve.json for manual review.
 */
import { join } from "node:path";
import { mkdirSync } from "node:fs";
import { REPORTS_DIR, SEED_DIR, readJson, weaponFiles, writeJson } from "../lib/seed-files";
import { COMMONS_API, WIKIPEDIA_API, apiGet, chunk, stripHtml } from "../lib/wiki";

type Rec = Record<string, unknown> & { slug: string; name: string; wikipedia?: string | null; wikidata?: string | null };

interface WpPage {
  title: string;
  missing?: boolean;
  pageprops?: { wikibase_item?: string; page_image_free?: string; disambiguation?: string };
}
interface WpResponse {
  query: { normalized?: { from: string; to: string }[]; redirects?: { from: string; to: string }[]; pages: WpPage[] };
}
interface CommonsPage {
  title: string;
  missing?: boolean;
  imageinfo?: {
    url: string;
    descriptionurl: string;
    width: number;
    height: number;
    mime: string;
    extmetadata?: Record<string, { value: string }>;
  }[];
}

// GODL-India (Government Open Data Licence – India) and Licence Ouverte (French government open licence)
// both permit commercial use and derivatives with attribution.
const ACCEPTED_LICENSE = /^(public domain|pd\b|cc0|cc[ -]by|gfdl|attribution|copyrighted free use|no restrictions|ogl|godl-india|licence ouverte)/i;
const MIN_WIDTH = 400;
const ACCEPTED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

const files = weaponFiles().map((path) => ({ path, records: readJson<Rec[]>(path) }));
const records = files.flatMap((f) => f.records).filter((r) => r.wikipedia);
/**
 * data/seed/image-overrides.json — manual curation after review:
 *   "slug": "File_name.jpg"  use this Commons file instead of the article's lead image
 *   "slug": null             show no image (lead image depicts the wrong subject/variant)
 */
const overrides = readJson<Record<string, string | null>>(join(SEED_DIR, "image-overrides.json"));
/**
 * data/seed/image-alt.json — alt text written after reviewing each image's Commons
 * title and description; an entry marks the image as reviewed.
 */
/** data/seed/wikidata-overrides.json — a more specific Wikidata item than the article's (e.g. a model within a family article). */
const qidOverrides = readJson<Record<string, string>>(join(SEED_DIR, "wikidata-overrides.json"));
const altText = readJson<Record<string, string>>(join(SEED_DIR, "image-alt.json"));

const report = { missing: [] as string[], disambiguation: [] as string[], redirected: [] as string[], noFreeImage: [] as string[], rejected: [] as string[], qidChanged: [] as string[] };

// --- 1. Wikipedia: canonical titles, QIDs and free lead images -----------------
const resolved = new Map<string, { title: string; qid?: string; image?: string }>();
for (const batch of chunk(records, 50)) {
  const titles = batch.map((r) => r.wikipedia!) as string[];
  const res = await apiGet<WpResponse>(WIKIPEDIA_API, {
    action: "query",
    titles: titles.join("|"),
    redirects: "1",
    prop: "pageprops",
    ppprop: "wikibase_item|page_image_free|disambiguation",
  });
  const norm = new Map((res.query.normalized ?? []).map((n) => [n.from, n.to]));
  const redir = new Map((res.query.redirects ?? []).map((n) => [n.from, n.to]));
  const pages = new Map(res.query.pages.map((p) => [p.title, p]));
  for (const t of titles) {
    let final = norm.get(t) ?? t;
    final = redir.get(final) ?? final;
    const page = pages.get(final);
    if (!page || page.missing) {
      report.missing.push(t);
      continue;
    }
    if (page.pageprops?.disambiguation !== undefined) report.disambiguation.push(t);
    resolved.set(t, { title: page.title, qid: page.pageprops?.wikibase_item, image: page.pageprops?.page_image_free });
  }
}

// --- 2. Commons: licence metadata for the free lead images ---------------------
for (const rec of records) {
  const r = resolved.get(rec.wikipedia!);
  if (r && rec.slug in overrides) r.image = overrides[rec.slug] ?? undefined;
}
const fileNames = [...new Set([...resolved.values()].map((r) => r.image).filter(Boolean))] as string[];
const commons = new Map<string, NonNullable<CommonsPage["imageinfo"]>[number]>();
for (const batch of chunk(fileNames, 50)) {
  const res = await apiGet<{ query: { normalized?: { from: string; to: string }[]; pages: CommonsPage[] } }>(COMMONS_API, {
    action: "query",
    titles: batch.map((f) => `File:${f.replace(/_/g, " ")}`).join("|"),
    prop: "imageinfo",
    iiprop: "url|size|mime|extmetadata",
    iiextmetadatafilter: "LicenseShortName|LicenseUrl|Artist|Credit|AttributionRequired|ImageDescription",
  });
  for (const p of res.query.pages) {
    if (p.missing || !p.imageinfo?.[0]) continue;
    commons.set(p.title.replace(/^File:/, "").replace(/ /g, "_"), p.imageinfo[0]);
  }
}

// --- 3. Write back --------------------------------------------------------------
const images: unknown[] = [];
for (const rec of records) {
  const r = resolved.get(rec.wikipedia!);
  if (!r) continue;
  if (r.title !== rec.wikipedia) {
    report.redirected.push(`${rec.slug}: "${rec.wikipedia}" → "${r.title}"`);
    rec.wikipedia = r.title;
  }
  const qid = qidOverrides[rec.slug] ?? r.qid;
  if (qid && rec.wikidata && rec.wikidata !== qid) report.qidChanged.push(`${rec.slug}: ${rec.wikidata} → ${qid}`);
  if (qid) rec.wikidata = qid;

  if (!r.image) {
    report.noFreeImage.push(rec.slug);
    continue;
  }
  const info = commons.get(r.image);
  if (!info) {
    report.rejected.push(`${rec.slug}: ${r.image} is not hosted on Commons`);
    continue;
  }
  const meta = info.extmetadata ?? {};
  const license = stripHtml(meta.LicenseShortName?.value) || "Unknown";
  if (!ACCEPTED_LICENSE.test(license)) {
    report.rejected.push(`${rec.slug}: ${r.image} has licence "${license}"`);
    continue;
  }
  if (!ACCEPTED_MIME.has(info.mime) || info.width < MIN_WIDTH) {
    report.rejected.push(`${rec.slug}: ${r.image} is ${info.mime} ${info.width}px`);
    continue;
  }
  const description = stripHtml(meta.ImageDescription?.value).slice(0, 400) || null;
  images.push({
    weaponId: rec.slug,
    url: info.url.replace(/[?#].*$/, ""),
    width: info.width,
    height: info.height,
    filePage: info.descriptionurl,
    fileName: r.image,
    creator: stripHtml(meta.Artist?.value).slice(0, 200) || "Unknown",
    license,
    licenseUrl: meta.LicenseUrl?.value || null,
    attributionRequired: meta.AttributionRequired?.value === "true",
    credit: stripHtml(meta.Credit?.value).slice(0, 300) || null,
    description,
    alt: altText[rec.slug] ?? rec.name,
    reviewed: rec.slug in altText,
  });
}

// Keep a stable key order: insert `wikidata` straight after `wikipedia`.
function ordered(rec: Rec): Rec {
  const out: Rec = { slug: rec.slug, name: rec.name };
  for (const [k, v] of Object.entries(rec)) {
    if (k === "wikidata") continue;
    out[k] = v;
    if (k === "wikipedia" && rec.wikidata) out.wikidata = rec.wikidata;
  }
  return out;
}
for (const f of files) writeJson(f.path, f.records.map(ordered));
writeJson(join(SEED_DIR, "images.json"), images);

mkdirSync(REPORTS_DIR, { recursive: true });
writeJson(join(REPORTS_DIR, "resolve.json"), { generatedAt: new Date().toISOString(), ...report });

console.log(`resolved ${resolved.size}/${records.length} articles · ${images.length} free images`);
for (const [k, v] of Object.entries(report)) if (v.length) console.log(`\n${k} (${v.length}):\n  ${v.join("\n  ")}`);
