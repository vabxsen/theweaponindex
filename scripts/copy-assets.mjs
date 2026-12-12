// Runs on `npm install`. Copies runtime assets that ship inside npm packages into
// /public so the site never depends on a third-party CDN:
//   • the Draco glTF decoder from three.js  → public/draco/
//   • SVG flags (country-flag-icons, MIT) for the countries in the seed data → public/flags/
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();

const dracoSrc = join(root, "node_modules", "three", "examples", "jsm", "libs", "draco", "gltf");
if (existsSync(dracoSrc)) {
  mkdirSync(join(root, "public", "draco"), { recursive: true });
  cpSync(dracoSrc, join(root, "public", "draco"), { recursive: true });
  console.log("[copy-assets] Draco decoder → public/draco");
} else console.warn("[copy-assets] three.js Draco decoder not found; skipping.");

const flagSrc = join(root, "node_modules", "country-flag-icons", "3x2");
const countriesFile = join(root, "data", "seed", "countries.json");
if (existsSync(flagSrc) && existsSync(countriesFile)) {
  const dest = join(root, "public", "flags");
  mkdirSync(dest, { recursive: true });
  let n = 0;
  for (const c of JSON.parse(readFileSync(countriesFile, "utf8"))) {
    const file = join(flagSrc, `${c.iso2}.svg`);
    if (existsSync(file)) {
      copyFileSync(file, join(dest, `${c.id}.svg`));
      n++;
    }
  }
  console.log(`[copy-assets] ${n} flags → public/flags`);
} else console.warn("[copy-assets] flags or countries.json not found; skipping.");
