import { normalizeSeed } from "../src/lib/data/normalize";
import { Archive } from "../src/lib/data/archive";
import { loadRawSeed } from "../scripts/lib/seed-files";

let cached: ReturnType<typeof normalizeSeed> | null = null;

export function loadSeed() {
  cached ??= normalizeSeed(loadRawSeed());
  return cached;
}

export function loadArchive() {
  return new Archive(loadSeed().snapshot);
}
