import { normalizeSeed } from "../normalize";
import { rawSeed } from "../seed";
import type { ArchiveSnapshot } from "../types";

let cached: ArchiveSnapshot | null = null;

/** Loads, validates and normalises the bundled JSON seed data (memoised per process). */
export function loadJsonSnapshot(): ArchiveSnapshot {
  if (cached) return cached;
  const { snapshot, errors } = normalizeSeed(rawSeed);
  if (errors.length > 0) {
    throw new Error(
      `Seed data failed validation (${errors.length} problem(s)). Run \`npm run validate\` for details.\n` +
        errors.slice(0, 10).join("\n"),
    );
  }
  cached = snapshot;
  return snapshot;
}
