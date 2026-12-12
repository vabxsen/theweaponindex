/**
 * npm run validate — validates every seed file against the zod schemas and
 * checks referential integrity, licences and local model files. Runs as
 * `prebuild`, so a broken dataset can never be deployed.
 */
import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { normalizeSeed } from "../src/lib/data/normalize";
import { ROOT, loadRawSeed, weaponFiles, readJson } from "./lib/seed-files";

const raw = loadRawSeed();
const { snapshot, errors, warnings } = normalizeSeed(raw);

// Each weapon file must only contain records whose primary category matches its file name.
for (const file of weaponFiles()) {
  const expected = file.replace(/\\/g, "/").split("/").pop()!.replace(/\.json$/, "");
  for (const rec of readJson<{ slug: string; category: string }[]>(file)) {
    if (rec.category !== expected) errors.push(`weapon ${rec.slug}: stored in ${expected}.json but category is "${rec.category}"`);
  }
}

// Self-hosted model files must exist and match the declared size.
for (const m of snapshot.models) {
  if (m.url.startsWith("/models/")) {
    const path = join(ROOT, "public", m.url);
    if (!existsSync(path)) errors.push(`model ${m.id}: file missing at public${m.url}`);
    else if (statSync(path).size !== m.fileSizeBytes)
      warnings.push(`model ${m.id}: fileSizeBytes ${m.fileSizeBytes} differs from actual ${statSync(path).size}`);
  }
}

// Featured records should exist in both domains for the home page.
const featured = snapshot.weapons.filter((w) => w.featured);
if (!featured.some((w) => w.domain === "firearms")) warnings.push("no featured firearms");
if (!featured.some((w) => w.domain === "missiles")) warnings.push("no featured missiles");

// Every category should have at least one record; every country/manufacturer should be used.
for (const c of snapshot.categories) {
  const n = snapshot.weapons.filter((w) => w.categoryId === c.id || w.secondaryCategoryIds.includes(c.id)).length;
  if (n === 0) warnings.push(`category ${c.id} has no records`);
}
for (const c of snapshot.countries) {
  if (!snapshot.weapons.some((w) => w.countryIds.includes(c.id)) && !snapshot.manufacturers.some((m) => m.countryId === c.id))
    warnings.push(`country ${c.id} is not referenced`);
}
for (const m of snapshot.manufacturers) {
  if (!snapshot.weapons.some((w) => w.manufacturers.some((l) => l.manufacturerId === m.id)))
    warnings.push(`manufacturer ${m.id} is not linked to any record`);
}

const count = (s: string) => snapshot.weapons.filter((w) => w.verification.status === s).length;
const firearms = snapshot.weapons.filter((w) => w.domain === "firearms").length;

console.log(`\nTHE WEAPON INDEX — data validation`);
console.log(`  records        ${snapshot.weapons.length} (${firearms} firearms, ${snapshot.weapons.length - firearms} missiles)`);
console.log(`  categories     ${snapshot.categories.length}`);
console.log(`  countries      ${snapshot.countries.length}`);
console.log(`  manufacturers  ${snapshot.manufacturers.length}`);
console.log(`  sources        ${snapshot.sources.length}`);
console.log(`  images         ${snapshot.images.length}`);
console.log(`  3D models      ${snapshot.models.filter((m) => m.verified).length} verified / ${snapshot.models.length}`);
console.log(`  verification   ${count("verified")} verified · ${count("partial")} partial · ${count("needs-verification")} needs verification`);

if (warnings.length) {
  console.log(`\n${warnings.length} warning(s):`);
  for (const w of warnings) console.log(`  ⚠ ${w}`);
}
if (snapshot.weapons.length < 100) errors.push(`only ${snapshot.weapons.length} records — at least 100 are required`);

if (errors.length) {
  console.error(`\n${errors.length} error(s):`);
  for (const e of errors) console.error(`  ✖ ${e}`);
  process.exit(1);
}
console.log(`\n✔ data is valid\n`);
