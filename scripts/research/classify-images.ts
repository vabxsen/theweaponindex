/**
 * npm run research:backdrops
 *
 * Classifies each hotlinked Commons image by its background so the UI can
 * present it well:
 *   - "plain": a white / near-white studio backdrop. The UI blends these onto
 *     light stage panels (mix-blend-mode: multiply) so the weapon appears to float.
 *   - "scene": anything else (outdoor, museum, launcher). Shown full-bleed.
 *
 * Only the 330px Wikimedia thumbnail is fetched, analysed in memory and
 * discarded; nothing is written to disk except the `backdrop` field in
 * data/seed/images.json.
 */
import { join } from "node:path";
import sharp from "sharp";
import { SEED_DIR, USER_AGENT, readJson, sleep, writeJson } from "../lib/seed-files";
import { wikimediaThumb } from "../../src/lib/wikimedia";

type Img = Record<string, unknown> & { weaponId: string; url: string; width: number; backdrop?: "plain" | "scene" };

const BORDER = 0.12; // outer 12% band on every side (catches gradient backdrops)
const PLAIN_SHARE = 0.85; // share of border pixels that must be near-white

async function classify(img: Img): Promise<{ backdrop: "plain" | "scene"; share: number }> {
  const url = wikimediaThumb(img.url, 330, img.width);
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
    if (res.status === 429 || res.status >= 500) {
      await sleep(2000 * (attempt + 1));
      continue;
    }
    if (!res.ok) throw new Error(`${res.status} for ${url}`);
    const { data, info } = await sharp(Buffer.from(await res.arrayBuffer()))
      .flatten({ background: "#ffffff" }) // transparent PNGs count as plain
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const { width: w, height: h, channels: c } = info;
    const bx = Math.max(2, Math.round(w * BORDER));
    const by = Math.max(2, Math.round(h * BORDER));
    let total = 0;
    let white = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (x >= bx && x < w - bx && y >= by && y < h - by) continue;
        const i = (y * w + x) * c;
        const r = data[i], g = data[i + 1], b = data[i + 2];
        const min = Math.min(r, g, b), max = Math.max(r, g, b);
        total++;
        if (min >= 222 && max - min <= 22) white++;
      }
    }
    const share = white / total;
    return { backdrop: share >= PLAIN_SHARE ? "plain" : "scene", share };
  }
  throw new Error(`gave up on ${url}`);
}

async function main() {
  const file = join(SEED_DIR, "images.json");
  const images = readJson<Img[]>(file);
  const counts = { plain: 0, scene: 0 };
  for (const [n, img] of images.entries()) {
    const { backdrop, share } = await classify(img);
    img.backdrop = backdrop;
    counts[backdrop]++;
    console.log(`${String(n + 1).padStart(3)}/${images.length} ${backdrop.padEnd(5)} ${(share * 100).toFixed(0).padStart(3)}%  ${img.weaponId}`);
    await sleep(150);
  }
  writeJson(file, images);
  console.log(`\n${counts.plain} plain, ${counts.scene} scene. Wrote ${file}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
