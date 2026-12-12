/**
 * npm run research:links
 *
 * Checks every cited source URL and manufacturer website.
 *   ok        2xx / 3xx
 *   broken    404 / 410 — must be fixed or removed
 *   blocked   401 / 403 / 429 / 503 — the site refuses automated requests; unknown
 *   error     network failure / timeout
 * Wikipedia and Wikidata URLs are skipped: research:resolve already confirms them.
 * Writes data/reports/links.json; exits non-zero if any link is broken.
 */
import { join } from "node:path";
import { mkdirSync } from "node:fs";
import { normalizeSeed } from "../../src/lib/data/normalize";
import { REPORTS_DIR, USER_AGENT, loadRawSeed, writeJson } from "../lib/seed-files";

const { snapshot } = normalizeSeed(loadRawSeed());
const targets = new Map<string, string[]>();
const add = (url: string, usedBy: string) => {
  if (/^https:\/\/(en\.wikipedia\.org|www\.wikidata\.org)\//.test(url)) return;
  targets.set(url, [...(targets.get(url) ?? []), usedBy]);
};
for (const w of snapshot.weapons) for (const id of w.sourceIds) {
  const s = snapshot.sources.find((x) => x.id === id);
  if (s) add(s.url, w.slug);
}
for (const m of snapshot.manufacturers) if (m.website) add(m.website, `manufacturer:${m.id}`);

type Result = { url: string; status: number | null; result: "ok" | "broken" | "blocked" | "error"; finalUrl?: string; usedBy: string[]; note?: string };

async function check(url: string): Promise<Omit<Result, "usedBy">> {
  for (const method of ["HEAD", "GET"] as const) {
    try {
      const res = await fetch(url, {
        method,
        redirect: "follow",
        headers: { "User-Agent": USER_AGENT, Accept: "text/html,application/xhtml+xml,*/*;q=0.8" },
        signal: AbortSignal.timeout(20000),
      });
      if (method === "HEAD" && (res.status === 405 || res.status === 403 || res.status === 404 || res.status >= 500)) continue; // some servers mishandle HEAD
      const result = res.status < 400 ? "ok" : res.status === 404 || res.status === 410 ? "broken" : "blocked";
      return { url, status: res.status, result, finalUrl: res.url !== url ? res.url : undefined };
    } catch (e) {
      if (method === "GET") return { url, status: null, result: "error", note: (e as Error).message };
    }
  }
  return { url, status: null, result: "error" };
}

const urls = [...targets.keys()];
const results: Result[] = [];
const CONCURRENCY = 6;
let i = 0;
await Promise.all(
  Array.from({ length: CONCURRENCY }, async () => {
    while (i < urls.length) {
      const url = urls[i++];
      results.push({ ...(await check(url)), usedBy: targets.get(url)! });
    }
  }),
);

results.sort((a, b) => a.result.localeCompare(b.result) || a.url.localeCompare(b.url));
const count = (r: Result["result"]) => results.filter((x) => x.result === r).length;
mkdirSync(REPORTS_DIR, { recursive: true });
writeJson(join(REPORTS_DIR, "links.json"), {
  generatedAt: new Date().toISOString(),
  summary: { ok: count("ok"), broken: count("broken"), blocked: count("blocked"), error: count("error") },
  results,
});

console.log(`${results.length} links · ok ${count("ok")} · broken ${count("broken")} · blocked ${count("blocked")} · error ${count("error")}`);
for (const r of results.filter((x) => x.result !== "ok"))
  console.log(`  ${r.result.padEnd(7)} ${String(r.status ?? "-").padEnd(4)} ${r.url}  ← ${r.usedBy.join(", ")}${r.note ? `  (${r.note})` : ""}`);
if (count("broken")) process.exit(1);
