/**
 * npm run models:fetch -- <sketchfab-uid> <weapon-slug> --identity "what was checked" [--rotation x,y,z]
 *
 * Downloads a reviewed Sketchfab model through the official download API
 * (needs SKETCHFAB_API_TOKEN in .env.local), re-checks its licence, optimises it
 * with glTF-Transform (dedup, prune, weld, Draco, WebP textures ≤ 2048 px) and
 * writes public/models/<slug>.glb plus a fully attributed entry in
 * data/seed/models.json. Refuses to run without an identity note, so no model is
 * ever added without a human confirming it depicts that specific weapon.
 */
import { mkdirSync, statSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, draco, prune, textureCompress, weld } from "@gltf-transform/functions";
import draco3d from "draco3dgltf";
import sharp from "sharp";
import { ROOT, SEED_DIR, USER_AGENT, loadRawSeed, readJson, writeJson } from "../lib/seed-files";
import { normalizeSeed } from "../../src/lib/data/normalize";
import { LICENSES, loadToken, looksLikeRip, sketchfab, type SketchfabModel } from "./common";

const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const [uid, slug] = args.filter((a, i) => !a.startsWith("--") && !args[i - 1]?.startsWith("--"));
const identity = flag("identity");
const rotation = flag("rotation")?.split(",").map(Number) as [number, number, number] | undefined;

function fail(msg: string): never {
  console.error(`✖ ${msg}`);
  process.exit(1);
}

if (!uid || !slug) fail('Usage: npm run models:fetch -- <uid> <slug> --identity "what you checked" [--rotation x,y,z]');
if (!identity || identity.trim().length < 10) fail("An --identity note (≥ 10 characters) describing how the model was confirmed to depict this weapon is required.");
if (rotation && (rotation.length !== 3 || rotation.some((n) => !Number.isFinite(n)))) fail("--rotation must be three numbers in radians, e.g. 0,1.5708,0");

const token = loadToken();
if (!token) fail("SKETCHFAB_API_TOKEN is not set. Add it to .env.local (see .env.example). It is only used locally and must never be deployed.");

const raw = normalizeSeed(loadRawSeed()).snapshot;
const weapon = raw.weapons.find((w) => w.slug === slug);
if (!weapon) fail(`No weapon with slug "${slug}".`);

// 1. Re-check metadata and licence directly from the model endpoint.
const model = await sketchfab<SketchfabModel>(`/models/${uid}`, token);
const lic = model.license?.label ? LICENSES[model.license.label] : undefined;
if (!lic) fail(`Licence "${model.license?.label ?? "unknown"}" is not allowed. Only CC0, CC BY and CC BY-SA models can be self-hosted.`);
if (!model.isDownloadable) fail("Model is not downloadable.");
const rip = looksLikeRip(model.name, model.description, (model.tags ?? []).map((t) => t.name).join(" "));
if (rip) fail(`Model text matches an excluded pattern (${rip}); game rips, stylised and toy models are not accepted.`);

// 2. Request a download URL (official API; requires the token).
const dl = await sketchfab<{ glb?: { url: string; size: number } }>(`/models/${uid}/download`, token);
if (!dl.glb?.url) fail("Sketchfab did not offer a GLB download for this model.");

const cacheDir = join(ROOT, ".model-cache", uid);
mkdirSync(cacheDir, { recursive: true });
const srcPath = join(cacheDir, "source.glb");
if (!existsSync(srcPath)) {
  console.log(`↓ downloading ${(dl.glb.size / 1048576).toFixed(1)} MB…`);
  const res = await fetch(dl.glb.url, { headers: { "User-Agent": USER_AGENT } });
  if (!res.ok) fail(`Download failed: HTTP ${res.status}`);
  writeFileSync(srcPath, Buffer.from(await res.arrayBuffer()));
}
const srcSize = statSync(srcPath).size;

// 3. Optimise.
console.log("⚙ optimising (dedup, prune, weld, Draco, WebP ≤2048px)…");
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "draco3d.decoder": await draco3d.createDecoderModule(),
  "draco3d.encoder": await draco3d.createEncoderModule(),
});
const doc = await io.read(srcPath);
await doc.transform(dedup(), prune(), weld(), textureCompress({ encoder: sharp, targetFormat: "webp", resize: [2048, 2048] }), draco());
mkdirSync(join(ROOT, "public", "models"), { recursive: true });
const outRel = `/models/${slug}.glb`;
const outPath = join(ROOT, "public", outRel);
await io.write(outPath, doc);
const outSize = statSync(outPath).size;

// 4. Record attribution.
const creator = model.user.displayName || model.user.username;
const entry = {
  id: `${slug}-model`,
  weaponId: slug,
  url: outRel,
  format: "glb" as const,
  title: model.name,
  source: "Sketchfab",
  sourceUrl: model.viewerUrl,
  sourceUid: uid,
  creator,
  creatorUrl: model.user.profileUrl,
  license: lic.id,
  licenseUrl: lic.url,
  attribution: `“${model.name}” (${model.viewerUrl}) by ${creator} (${model.user.profileUrl}), licensed under ${lic.label} (${lic.url}).`,
  modifications:
    "Optimised for the web with glTF-Transform: removed duplicate and unused data, welded vertices, applied Draco mesh compression, and resized textures to at most 2048 px as WebP. No changes to geometry, materials or appearance.",
  fileSizeBytes: outSize,
  verified: true,
  verificationNotes: identity.trim(),
  addedAt: new Date().toISOString().slice(0, 10),
  presets: rotation ? { rotation } : {},
};
const modelsPath = join(SEED_DIR, "models.json");
const models = readJson<(typeof entry)[]>(modelsPath).filter((m) => m.weaponId !== slug);
models.push(entry);
models.sort((a, b) => a.weaponId.localeCompare(b.weaponId));
writeJson(modelsPath, models);

console.log(`✔ ${weapon.name}: ${(srcSize / 1048576).toFixed(1)} MB → ${(outSize / 1048576).toFixed(2)} MB at public${outRel}`);
if (outSize > 5 * 1048576) console.warn("⚠ Larger than 5 MB after optimisation — consider a lighter model or Vercel Blob storage.");
console.log("Run `npm run validate` next.");
