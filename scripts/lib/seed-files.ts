/**
 * Filesystem helpers shared by the data scripts. Scripts read the seed files
 * directly (rather than through the bundler imports in src/lib/data/seed.ts)
 * so they can also rewrite them.
 */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { RawSeed } from "../../src/lib/data/normalize";

export const ROOT = resolve(import.meta.dirname, "..", "..");
export const SEED_DIR = join(ROOT, "data", "seed");
export const WEAPONS_DIR = join(SEED_DIR, "weapons");
export const REPORTS_DIR = join(ROOT, "data", "reports");

export function readJson<T = unknown>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

export function writeJson(path: string, value: unknown): void {
  writeFileSync(path, JSON.stringify(value, null, 2) + "\n", "utf8");
}

export function weaponFiles(): string[] {
  return readdirSync(WEAPONS_DIR)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => join(WEAPONS_DIR, f));
}

export function loadRawSeed(): RawSeed {
  return {
    categories: readJson<unknown[]>(join(SEED_DIR, "categories.json")),
    countries: readJson<unknown[]>(join(SEED_DIR, "countries.json")),
    manufacturers: readJson<unknown[]>(join(SEED_DIR, "manufacturers.json")),
    weapons: weaponFiles().flatMap((f) => readJson<unknown[]>(f)),
    images: readJson<unknown[]>(join(SEED_DIR, "images.json")),
    models: readJson<unknown[]>(join(SEED_DIR, "models.json")),
  };
}

/** Generic, non-identifying User-Agent for Wikimedia / Sketchfab API etiquette. */
export const USER_AGENT = "TheWeaponIndex-DataScripts/1.0 (open-source research script)";

export async function sleep(ms: number) {
  await new Promise((r) => setTimeout(r, ms));
}
