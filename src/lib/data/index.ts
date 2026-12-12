import "server-only";
import { cache } from "react";
import { Archive } from "./archive";
import { loadJsonSnapshot } from "./adapters/json";
import type { ArchiveSnapshot } from "./types";

export type DataSource = "json" | "postgres";

export function dataSource(): DataSource {
  return process.env.DATA_SOURCE === "postgres" ? "postgres" : "json";
}

let archivePromise: Promise<Archive> | null = null;

async function loadSnapshot(): Promise<ArchiveSnapshot> {
  if (dataSource() === "postgres") {
    const { loadPostgresSnapshot } = await import("./adapters/postgres");
    return loadPostgresSnapshot();
  }
  return loadJsonSnapshot();
}

/**
 * The single entry point server components use to read the archive.
 * Memoised per request (React cache) and per process (module promise).
 */
export const getArchive = cache(async (): Promise<Archive> => {
  if (!archivePromise) {
    archivePromise = loadSnapshot()
      .then((s) => new Archive(s))
      .catch((err) => {
        archivePromise = null;
        throw err;
      });
  }
  return archivePromise;
});

export type { Archive } from "./archive";
export * from "./types";
