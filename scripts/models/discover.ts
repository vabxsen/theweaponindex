/**
 * npm run models:discover [-- --slug ak-47 --slug m16]
 *
 * Searches Sketchfab for downloadable models of each archived weapon and keeps
 * only candidates that (a) carry a CC0, CC BY or CC BY-SA licence, (b) are not
 * flagged as game rips / stylised / toys, and (c) name the weapon or one of its
 * aliases in the title. The search endpoint is public, so no token is needed.
 *
 * Output: data/reports/model-candidates.json and .md — a shortlist for HUMAN
 * identity review. Nothing is downloaded and nothing is added to the archive.
 */
import { join } from "node:path";
import { REPORTS_DIR, loadRawSeed, sleep, writeJson } from "../lib/seed-files";
import { normalizeSeed } from "../../src/lib/data/normalize";
import { writeFileSync } from "node:fs";
import { LICENSES, compact, looksLikeRip, sketchfab, type SketchfabModel } from "./common";

const args = process.argv.slice(2);
const only = args.flatMap((a, i) => (a === "--slug" ? [args[i + 1]] : []));

interface Candidate {
  uid: string;
  title: string;
  creator: string;
  creatorUrl: string;
  license: string;
  viewerUrl: string;
  thumbnail: string | null;
  faces: number | null;
  glbBytes: number | null;
  matchedOn: string;
}

const raw = normalizeSeed(loadRawSeed()).snapshot;
const weapons = raw.weapons.filter((w) => !only.length || only.includes(w.slug));
const report: Record<string, { name: string; candidates: Candidate[]; rejected: number }> = {};

let i = 0;
for (const w of weapons) {
  i++;
  const terms = [w.name, ...(w.aliases ?? [])].map(compact).filter((t) => t.length >= 3);
  const queries = [...new Set([w.name, (w.aliases ?? [])[0]].filter(Boolean))] as string[];
  const seen = new Map<string, Candidate>();
  let rejected = 0;

  for (const q of queries) {
    let data: { results: SketchfabModel[] };
    try {
      data = await sketchfab<{ results: SketchfabModel[] }>(`/search?type=models&downloadable=true&count=24&q=${encodeURIComponent(q)}`);
    } catch (e) {
      console.warn(`  ${w.slug}: search failed (${(e as Error).message})`);
      continue;
    }
    for (const m of data.results) {
      if (seen.has(m.uid)) continue;
      const lic = m.license?.label ? LICENSES[m.license.label] : undefined;
      const titleC = compact(m.name);
      const matched = terms.find((t) => titleC.includes(t));
      const rip = looksLikeRip(m.name, m.description, (m.tags ?? []).map((t) => t.name).join(" "));
      if (!lic || !m.isDownloadable || m.isAgeRestricted || !matched || rip || !m.archives?.glb) {
        rejected++;
        continue;
      }
      seen.set(m.uid, {
        uid: m.uid,
        title: m.name,
        creator: m.user.displayName || m.user.username,
        creatorUrl: m.user.profileUrl,
        license: lic.label,
        viewerUrl: m.viewerUrl,
        thumbnail: m.thumbnails?.images.sort((a, b) => b.width - a.width)[0]?.url ?? null,
        faces: m.faceCount ?? null,
        glbBytes: m.archives.glb.size ?? null,
        matchedOn: matched,
      });
    }
    await sleep(700);
  }
  report[w.slug] = { name: w.name, candidates: [...seen.values()], rejected };
  console.log(`[${String(i).padStart(3)}/${weapons.length}] ${w.slug.padEnd(28)} ${seen.size} candidate(s), ${rejected} rejected`);
}

writeJson(join(REPORTS_DIR, "model-candidates.json"), { generatedAt: new Date().toISOString(), report });

const md = [
  "# 3D model candidates (for human review)",
  "",
  "Each candidate must be checked against reference photos before fetching: it has to depict *this specific weapon*, not a related variant, a generic stand-in or a fictional design.",
  "Fetch an accepted model with: `npm run models:fetch -- <uid> <slug> --identity \"what you checked\"`",
  "",
  ...Object.entries(report)
    .filter(([, r]) => r.candidates.length)
    .flatMap(([slug, r]) => [
      `## ${r.name} (\`${slug}\`)`,
      "",
      ...r.candidates.map(
        (c) => `- [${c.title}](${c.viewerUrl}) by ${c.creator} · ${c.license} · ${c.faces?.toLocaleString() ?? "?"} faces · ${c.glbBytes ? (c.glbBytes / 1048576).toFixed(1) + " MB" : "?"} — uid \`${c.uid}\``,
      ),
      "",
    ]),
].join("\n");
writeFileSync(join(REPORTS_DIR, "model-candidates.md"), md);

const withCandidates = Object.values(report).filter((r) => r.candidates.length).length;
console.log(`\n${withCandidates}/${weapons.length} weapons have at least one candidate. Review data/reports/model-candidates.md before fetching anything.`);
